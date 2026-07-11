import { Router } from 'express';
import { getAvailability, updateAvailability } from '../controllers/availabilityController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

// Only Teachers configure/view availability slots
router.use(authenticateToken as any);
router.use(requireRole('Teacher') as any);

router.get('/', getAvailability as any);
router.put('/', updateAvailability as any);

export default router;
