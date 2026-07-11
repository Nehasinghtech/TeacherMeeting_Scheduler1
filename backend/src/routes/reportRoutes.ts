import { Router } from 'express';
import { getAnalyticsOverview, getDetailedReport, exportReport } from '../controllers/reportController.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

// Only Teachers access analytics and download reports
router.use(authenticateToken as any);
router.use(requireRole('Teacher') as any);

router.get('/analytics', getAnalyticsOverview as any);
router.get('/detailed', getDetailedReport as any);
router.get('/export', exportReport as any);

export default router;
