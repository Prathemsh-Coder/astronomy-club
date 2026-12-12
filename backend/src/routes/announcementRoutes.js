import { Router } from 'express';
import {
  createAnnouncement, deleteAnnouncement, getPublicAnnouncement,
  listAdminAnnouncements, listPublicAnnouncements, setAnnouncementStatus, updateAnnouncement
} from '../controllers/announcementController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

// Public read-only feed.
router.get('/', listPublicAnnouncements);
router.get('/admin/all', requireAdmin, listAdminAnnouncements);
router.get('/:id', getPublicAnnouncement);

// Protected management APIs only; no dashboard UI is included.
router.post('/', requireAdmin, createAnnouncement);
router.put('/:id', requireAdmin, updateAnnouncement);
router.patch('/:id/status', requireAdmin, setAnnouncementStatus);
router.delete('/:id', requireAdmin, deleteAnnouncement);

export default router;
