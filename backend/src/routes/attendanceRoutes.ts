import { Router } from 'express';
import { checkIn, checkOut, getAttendanceRecords, updateAttendanceManual } from '../controllers/attendanceController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken as any);

// Candidates checking in/out
router.post('/check-in', checkIn as any);
router.post('/check-out', checkOut as any);

// View records (custom logic based on role inside controller)
router.get('/records', getAttendanceRecords as any);

// Teacher manually updates record
router.put('/:id/manual', requireRole('Teacher') as any, updateAttendanceManual as any);

export default router;
