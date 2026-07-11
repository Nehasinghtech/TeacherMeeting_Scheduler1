import { Response } from 'express';
import Meeting, { IMeeting } from '../models/Meeting.js';
import User from '../models/User.js';
import Availability from '../models/Availability.js';
import Attendance from '../models/Attendance.js';
import AuditLog from '../models/AuditLog.js';
import { AuthRequest } from '../middleware/auth.js';
import {
  createGoogleCalendarEvent,
  updateGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
} from '../services/googleCalendar.js';
import {
  sendMeetingInvitation,
  sendMeetingUpdate,
  sendMeetingCancellation,
} from '../services/email.js';
import {
  scheduleMeetingReminders,
  cancelMeetingReminders,
} from '../services/scheduler.js';

/**
 * Checks for teacher availability and existing meeting conflicts.
 */
const checkSchedulingConflict = async (
  teacherId: any,
  startTime: Date,
  endTime: Date,
  meetingIdToIgnore?: string
) => {
  const start = new Date(startTime);
  const end = new Date(endTime);

  // 1. Check if start time is before end time
  if (start >= end) {
    return 'Start time must be before end time.';
  }

  // 2. Fetch Teacher Availability Config
  const availability = await Availability.findOne({ teacher: teacherId });
  if (availability) {
    // Check working days (0 = Sunday, 6 = Saturday)
    const dayOfWeek = start.getDay();
    if (!availability.workingDays.includes(dayOfWeek)) {
      return `Teacher does not work on ${start.toLocaleDateString('en-US', { weekday: 'long' })}s.`;
    }

    // Check working hours (convert HH:MM to minutes-from-midnight)
    const getMinutes = (timeStr: string) => {
      const [h, m] = timeStr.split(':').map(Number);
      return h * 60 + m;
    };

    const workStartMin = getMinutes(availability.workingHours.start);
    const workEndMin = getMinutes(availability.workingHours.end);

    const mStartMin = start.getHours() * 60 + start.getMinutes();
    const mEndMin = end.getHours() * 60 + end.getMinutes();

    if (mStartMin < workStartMin || mEndMin > workEndMin) {
      return `Meeting time (${start.toTimeString().substring(0, 5)} - ${end.toTimeString().substring(0, 5)}) is outside working hours (${availability.workingHours.start} - ${availability.workingHours.end}).`;
    }

    // Check holidays (exact date check)
    const startString = start.toDateString();
    const isHoliday = availability.holidays.some((holiday) => new Date(holiday).toDateString() === startString);
    if (isHoliday) {
      return 'The scheduled date is marked as a teacher holiday.';
    }

    // Check blocked slots
    for (const slot of availability.blockedSlots) {
      const slotStart = new Date(slot.start);
      const slotEnd = new Date(slot.end);

      if (start < slotEnd && end > slotStart) {
        return `Requested slot overlaps with a blocked time slot: "${slot.title || 'Blocked'}".`;
      }
    }
  }

  // 3. Check existing scheduled meetings (excluding cancelled ones and the current meeting itself if updating)
  const query: any = {
    organizer: teacherId,
    status: { $ne: 'Cancelled' },
    $or: [
      { startTime: { $lt: end }, endTime: { $gt: start } }, // Overlaps
    ],
  };

  if (meetingIdToIgnore) {
    query._id = { $ne: meetingIdToIgnore };
  }

  const conflictingMeeting = await Meeting.findOne(query);
  if (conflictingMeeting) {
    return `Time slot overlaps with another scheduled meeting: "${conflictingMeeting.title}".`;
  }

  return null; // No conflict
};

/**
 * Create a new meeting
 */
export const createMeeting = async (req: AuthRequest, res: Response) => {
  const { title, description, type, participantEmails, startTime, endTime, notes, recurrence } = req.body;
  const teacherId = req.user!._id;

  if (!title || !type || !startTime || !endTime || !participantEmails || !Array.isArray(participantEmails)) {
    return res.status(400).json({ message: 'Missing required meeting details' });
  }

  try {
    const sTime = new Date(startTime);
    const eTime = new Date(endTime);

    // 1. Conflict checking
    const conflictMessage = await checkSchedulingConflict(teacherId, sTime, eTime);
    if (conflictMessage) {
      return res.status(409).json({ message: conflictMessage });
    }

    // 2. Fetch/create candidates in user database
    const participants: any[] = [];
    const participantEmailList: string[] = [];

    for (const email of participantEmails) {
      let candidate = await User.findOne({ email });
      if (!candidate) {
        candidate = new User({
          googleId: `candidate_google_${Math.random().toString(36).substring(2, 11)}`,
          name: email.split('@')[0],
          email,
          role: 'Candidate',
          lastLoginTimestamp: new Date(),
        });
        await candidate.save();
      }
      participants.push(candidate._id);
      participantEmailList.push(candidate.email);
    }

    // Create the meeting instance
    const meeting = new Meeting({
      title,
      description,
      type,
      organizer: teacherId,
      participants,
      startTime: sTime,
      endTime: eTime,
      notes,
      recurrence,
      status: 'Upcoming',
    });

    // 3. Create Google Calendar event (Meet link generated inside)
    const mockGoogleTokens = { access_token: 'mock_token' }; // Passed to trigger mock generator
    const googleEvent = await createGoogleCalendarEvent(meeting, participantEmailList, mockGoogleTokens);

    meeting.googleCalendarEventId = googleEvent.googleCalendarEventId;
    meeting.googleMeetLink = googleEvent.googleMeetLink;

    await meeting.save();

    // 4. Initialize Attendance document for each candidate
    for (const participantId of participants) {
      await Attendance.create({
        meeting: meeting._id,
        user: participantId,
        status: 'Absent', // Default status is Absent until they check in
      });
    }

    // 5. Send Email Invitation
    const organizerName = req.user!.name;
    for (const email of participantEmailList) {
      await sendMeetingInvitation(meeting, organizerName, email);
    }

    // 6. Schedule background reminders (BullMQ/Local fallback)
    await scheduleMeetingReminders(meeting, participantEmailList);

    // 7. Write Audit Log
    await AuditLog.create({
      user: teacherId,
      action: 'MEETING_CREATE',
      details: { meetingId: meeting._id, title: meeting.title },
      ipAddress: req.ip,
    });

    return res.status(201).json({
      message: 'Meeting created successfully',
      meeting,
    });
  } catch (error: any) {
    console.error('Meeting creation error:', error);
    return res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

/**
 * Get all meetings (Teacher sees all organized, Candidate sees assigned)
 */
export const getMeetings = async (req: AuthRequest, res: Response) => {
  const userId = req.user!._id;
  const userRole = req.user!.role;

  try {
    let meetings;
    if (userRole === 'Teacher') {
      meetings = await Meeting.find({ organizer: userId })
        .populate('participants', 'name email profileImage')
        .sort({ startTime: 1 });
    } else {
      meetings = await Meeting.find({ participants: userId })
        .populate('organizer', 'name email profileImage')
        .sort({ startTime: 1 });
    }
    return res.json(meetings);
  } catch (error) {
    console.error('Fetch meetings error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Reschedule/Update a meeting
 */
export const updateMeeting = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { title, description, type, startTime, endTime, notes } = req.body;
  const teacherId = req.user!._id;

  try {
    const meeting = await Meeting.findOne({ _id: id, organizer: teacherId });
    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found or unauthorized' });
    }

    if (meeting.status === 'Cancelled') {
      return res.status(400).json({ message: 'Cannot update a cancelled meeting' });
    }

    const sTime = startTime ? new Date(startTime) : meeting.startTime;
    const eTime = endTime ? new Date(endTime) : meeting.endTime;

    // Run conflict checker if times are changed
    if (startTime || endTime) {
      const conflictMessage = await checkSchedulingConflict(teacherId, sTime, eTime, id);
      if (conflictMessage) {
        return res.status(409).json({ message: conflictMessage });
      }
    }

    // Update meeting details
    if (title) meeting.title = title;
    if (description !== undefined) meeting.description = description;
    if (type) meeting.type = type;
    meeting.startTime = sTime;
    meeting.endTime = eTime;
    if (notes !== undefined) meeting.notes = notes;

    // Retrieve participant emails to update Google Calendar & send updates
    const participants = await User.find({ _id: { $in: meeting.participants } });
    const participantEmails = participants.map((p) => p.email);

    // Update Google Calendar Event
    const mockGoogleTokens = { access_token: 'mock_token' };
    await updateGoogleCalendarEvent(meeting, participantEmails, mockGoogleTokens);

    await meeting.save();

    // Cancel old reminders and schedule new ones
    await cancelMeetingReminders(meeting._id.toString());
    await scheduleMeetingReminders(meeting, participantEmails);

    // Send update email notification
    for (const email of participantEmails) {
      await sendMeetingUpdate(meeting, req.user!.name, email);
    }

    // Write Audit Log
    await AuditLog.create({
      user: teacherId,
      action: 'MEETING_UPDATE',
      details: { meetingId: meeting._id, title: meeting.title, updatedFields: req.body },
      ipAddress: req.ip,
    });

    return res.json({ message: 'Meeting updated successfully', meeting });
  } catch (error) {
    console.error('Update meeting error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Cancel a meeting
 */
export const cancelMeeting = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const teacherId = req.user!._id;

  try {
    const meeting = await Meeting.findOne({ _id: id, organizer: teacherId });
    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found or unauthorized' });
    }

    if (meeting.status === 'Cancelled') {
      return res.status(400).json({ message: 'Meeting is already cancelled' });
    }

    meeting.status = 'Cancelled';
    await meeting.save();

    // Delete Calendar Event
    if (meeting.googleCalendarEventId) {
      const mockGoogleTokens = { access_token: 'mock_token' };
      await deleteGoogleCalendarEvent(meeting.googleCalendarEventId, mockGoogleTokens);
    }

    // Cancel background reminders
    await cancelMeetingReminders(meeting._id.toString());

    // Send immediate email cancellation to participants
    const participants = await User.find({ _id: { $in: meeting.participants } });
    for (const participant of participants) {
      await sendMeetingCancellation(
        meeting.title,
        req.user!.name,
        participant.email,
        meeting.startTime
      );
    }

    // Update attendance logs to reflects cancellation
    await Attendance.updateMany({ meeting: meeting._id }, { $set: { status: 'Absent' } });

    // Write Audit Log
    await AuditLog.create({
      user: teacherId,
      action: 'MEETING_CANCEL',
      details: { meetingId: meeting._id, title: meeting.title },
      ipAddress: req.ip,
    });

    return res.json({ message: 'Meeting cancelled successfully', meeting });
  } catch (error) {
    console.error('Cancel meeting error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
