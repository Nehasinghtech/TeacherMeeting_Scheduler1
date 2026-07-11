import { Response } from 'express';
import Availability from '../models/Availability.js';
import { AuthRequest } from '../middleware/auth.js';

/**
 * Get current Teacher availability config
 */
export const getAvailability = async (req: AuthRequest, res: Response) => {
  const teacherId = req.user!._id;

  try {
    let availability = await Availability.findOne({ teacher: teacherId });
    if (!availability) {
      // Return default configuration without saving immediately, or initialize one
      availability = new Availability({
        teacher: teacherId,
        workingHours: { start: '09:00', end: '18:00' },
        workingDays: [1, 2, 3, 4, 5],
        holidays: [],
        blockedSlots: [],
      });
      await availability.save();
    }
    return res.json(availability);
  } catch (error) {
    console.error('Get availability error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

/**
 * Update Teacher availability settings (hours, working days, holidays, blocked slots)
 */
export const updateAvailability = async (req: AuthRequest, res: Response) => {
  const teacherId = req.user!._id;
  const { workingHours, workingDays, holidays, blockedSlots } = req.body;

  try {
    let availability = await Availability.findOne({ teacher: teacherId });
    if (!availability) {
      availability = new Availability({ teacher: teacherId });
    }

    if (workingHours) {
      if (workingHours.start) availability.workingHours.start = workingHours.start;
      if (workingHours.end) availability.workingHours.end = workingHours.end;
    }
    if (workingDays) availability.workingDays = workingDays;
    if (holidays) availability.holidays = holidays.map((d: string) => new Date(d));
    if (blockedSlots) {
      availability.blockedSlots = blockedSlots.map((slot: any) => ({
        title: slot.title || 'Blocked',
        start: new Date(slot.start),
        end: new Date(slot.end),
      }));
    }

    await availability.save();

    return res.json({
      message: 'Availability configurations updated successfully',
      availability,
    });
  } catch (error) {
    console.error('Update availability error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
