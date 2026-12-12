import { Router } from 'express';
import { getAdminProfile, loginAdmin } from '../controllers/authController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();
router.post('/login', loginAdmin);
router.get('/me', requireAdmin, getAdminProfile);
export default router;
