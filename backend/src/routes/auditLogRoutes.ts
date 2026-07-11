import { Router } from 'express';
import { getAuditLogs } from '../controllers/auditLogController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

// Only Teachers can access system audit logs
router.use(authenticateToken as any);
router.use(requireRole('Teacher') as any);

router.get('/', getAuditLogs as any);

export default router;
