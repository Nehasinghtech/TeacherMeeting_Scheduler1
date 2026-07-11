import { Response } from 'express';
import Attendance, { AttendanceStatus } from '../models/Attendance.js';
import Meeting from '../models/Meeting.js';
import AuditLog from '../models/AuditLog.js';
import { AuthRequest } from '../middleware/auth.js';

/**
 * Capture Join Meeting Gateway Check-in (for Candidates)
 */
export const checkIn = async (req: AuthRequest, res: Response) => {
  const { meetingId } = req.body;
  const candidateId = req.user!._id;

  if (!meetingId) {
    return res.status(400).json({ message: 'Meeting ID is required' });
  }

  try {
    const meeting = await Meeting.findById(meetingId);
    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    if (meeting.status === 'Cancelled') {
      return res.status(400).json({ message: 'Cannot join a cancelled meeting' });
    }

    let attendance = await Attendance.findOne({ meeting: meetingId, user: candidateId });
    if (!attendance) {
      attendance = new Attendance({
        meeting: meetingId,
        user: candidateId,
      });
    }

    const now = new Date();
    attendance.joinTime = now;

    // Check-in status calculation:
    // If joined more than 5 minutes after meeting start time: marked LATE
    const diffFromStart = (now.getTime() - new Date(meeting.startTime).getTime()) / 60000;
    if (diffFromStart > 5) {
      attendance.status = 'Late';
    } else {
      attendance.status = 'Present';
    }

    await attendance.save();

    return res.json({
      message: 'Checked in successfully',
      attendance,
    });
  } catch (error) {
    console.error('Check-in error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Capture Check-out (for Candidates)
 */
export const checkOut = async (req: AuthRequest, res: Response) => {
  const { meetingId } = req.body;
  const candidateId = req.user!._id;

  if (!meetingId) {
    return res.status(400).json({ message: 'Meeting ID is required' });
  }

  try {
    const meeting = await Meeting.findById(meetingId);
    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    const attendance = await Attendance.findOne({ meeting: meetingId, user: candidateId });
    if (!attendance || !attendance.joinTime) {
      return res.status(400).json({ message: 'Candidate must check in first before checking out' });
    }

    const now = new Date();
    attendance.leaveTime = now;

    // Calculate duration in minutes
    const durationMs = now.getTime() - attendance.joinTime.getTime();
    const durationMin = Math.round(durationMs / 60000);
    attendance.duration = durationMin;

    // Status calculation:
    // If candidate left more than 5 minutes before scheduled end time: LEFT EARLY
    const diffFromEnd = (new Date(meeting.endTime).getTime() - now.getTime()) / 60000;

    if (diffFromEnd > 5) {
      attendance.status = 'Left Early';
    } else if (attendance.status !== 'Late') {
      attendance.status = 'Present';
    }

    // If total duration spent is less than 10% of scheduled meeting, set to Absent
    const scheduledDuration = (new Date(meeting.endTime).getTime() - new Date(meeting.startTime).getTime()) / 60000;
    if (durationMin < scheduledDuration * 0.1) {
      attendance.status = 'Absent';
    }

    await attendance.save();

    return res.json({
      message: 'Checked out successfully',
      attendance,
    });
  } catch (error) {
    console.error('Check-out error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Get Attendance Records (Teacher gets all for meeting, Candidate gets their own)
 */
export const getAttendanceRecords = async (req: AuthRequest, res: Response) => {
  const { meetingId } = req.query;
  const userId = req.user!._id;
  const role = req.user!.role;

  try {
    if (role === 'Teacher') {
      if (!meetingId) {
        return res.status(400).json({ message: 'Meeting ID is required for Teacher' });
      }
      const records = await Attendance.find({ meeting: meetingId })
        .populate('user', 'name email profileImage')
        .sort({ status: 1 });
      return res.json(records);
    } else {
      // Candidate sees their own history across all meetings
      const query: any = { user: userId };
      if (meetingId) {
        query.meeting = meetingId;
      }
      const records = await Attendance.find(query)
        .populate('meeting', 'title startTime endTime type organizer')
        .sort({ createdAt: -1 });
      return res.json(records);
    }
  } catch (error) {
    console.error('Get attendance records error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Manual Attendance update (for Teachers to override attendance logs)
 */
export const updateAttendanceManual = async (req: AuthRequest, res: Response) => {
  const { id } = req.params; // Attendance document ID
  const { joinTime, leaveTime, duration, status } = req.body;
  const teacherId = req.user!._id;

  try {
    const attendance = await Attendance.findById(id).populate('meeting');
    if (!attendance) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }

    // Verify authorized organizer
    const meeting: any = attendance.meeting;
    if (meeting.organizer.toString() !== teacherId.toString()) {
      return res.status(403).json({ message: 'Unauthorized override of attendance logs' });
    }

    if (joinTime !== undefined) attendance.joinTime = joinTime ? new Date(joinTime) : undefined;
    if (leaveTime !== undefined) attendance.leaveTime = leaveTime ? new Date(leaveTime) : undefined;
    if (duration !== undefined) attendance.duration = Number(duration);
    if (status !== undefined) attendance.status = status as AttendanceStatus;

    await attendance.save();

    // Log the override
    await AuditLog.create({
      user: teacherId,
      action: 'ATTENDANCE_UPDATE',
      details: {
        attendanceId: id,
        meetingId: meeting._id,
        candidateId: attendance.user,
        updatedFields: req.body,
      },
      ipAddress: req.ip,
    });

    return res.json({
      message: 'Attendance record manually updated by teacher',
      attendance,
    });
  } catch (error) {
    console.error('Update attendance manual error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
