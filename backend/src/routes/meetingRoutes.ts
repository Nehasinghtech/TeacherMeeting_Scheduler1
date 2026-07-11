import { Router } from 'express';
import { createMeeting, getMeetings, updateMeeting, cancelMeeting } from '../controllers/meetingController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

// Apply auth middleware to all routes
router.use(authenticateToken as any);

// Teacher and Candidate can view meetings
router.get('/', getMeetings as any);

// Only Teachers can create, reschedule, or cancel meetings
router.post('/', requireRole('Teacher') as any, createMeeting as any);
router.put('/:id', requireRole('Teacher') as any, updateMeeting as any);
router.delete('/:id', requireRole('Teacher') as any, cancelMeeting as any);

export default router;
