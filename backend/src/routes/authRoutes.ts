import { Router } from 'express';
import { getMe, mockLogin, googleCallback, logout } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// OAuth & authentication endpoints
router.post('/mock-login', mockLogin);
router.get('/google/callback', googleCallback);
router.post('/logout', logout);
router.get('/me', authenticateToken as any, getMe as any);

export default router;
