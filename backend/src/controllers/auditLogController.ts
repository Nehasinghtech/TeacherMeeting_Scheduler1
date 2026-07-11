import { Response } from 'express';
import AuditLog from '../models/AuditLog.js';
import { AuthRequest } from '../middleware/auth.js';

/**
 * Fetch system audit logs (Teacher role required)
 */
export const getAuditLogs = async (req: AuthRequest, res: Response) => {
  try {
    const logs = await AuditLog.find()
      .populate('user', 'name email role')
      .sort({ timestamp: -1 })
      .limit(200); // Limit to latest 200 logs

    return res.json(logs);
  } catch (error) {
    console.error('Fetch audit logs error:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
};
