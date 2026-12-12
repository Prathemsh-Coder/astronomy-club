import { Router } from 'express';
import {
  createEvent, deleteEvent, getPublicCompletedEvents, getPublicEvent,
  getPublicUpcomingEvents, listAdminEvents, setEventStatus, updateEvent
} from '../controllers/eventController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

// Public, read-only event endpoints.
router.get('/upcoming', getPublicUpcomingEvents);
router.get('/completed', getPublicCompletedEvents);
router.get('/:id', getPublicEvent);

// Admin-only event management endpoints.
router.get('/admin/all', requireAdmin, listAdminEvents);
router.post('/', requireAdmin, createEvent);
router.put('/:id', requireAdmin, updateEvent);
router.patch('/:id/status', requireAdmin, setEventStatus);
router.delete('/:id', requireAdmin, deleteEvent);

export default router;
