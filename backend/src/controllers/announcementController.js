import mongoose from 'mongoose';
import Announcement from '../models/Announcement.js';
import Event from '../models/Event.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const editableFields = ['title', 'message', 'type', 'linkedEvent', 'priority', 'publishAt', 'expiresAt'];
const allowedTypes = ['event', 'registration', 'schedule', 'venue', 'cancellation', 'general'];
const eventPopulate = { path: 'linkedEvent', select: 'title startDate endDate venue status' };

function validateAnnouncement(body, { partial = false } = {}) {
  const data = {};
  for (const field of editableFields) if (body[field] !== undefined) data[field] = body[field];
  if (!partial) {
    for (const field of ['title', 'message']) {
      if (typeof data[field] !== 'string' || !data[field].trim()) return `\`${field}\` is required.`;
    }
  }
  if (data.title !== undefined && (typeof data.title !== 'string' || !data.title.trim())) return '`title` cannot be empty.';
  if (data.message !== undefined && (typeof data.message !== 'string' || !data.message.trim())) return '`message` cannot be empty.';
  if (data.type !== undefined && !allowedTypes.includes(data.type)) return `\`type\` must be one of: ${allowedTypes.join(', ')}.`;
  if (data.priority !== undefined && !['normal', 'important'].includes(data.priority)) return '`priority` must be normal or important.';
  for (const field of ['publishAt', 'expiresAt']) {
    if (data[field] !== undefined && data[field] !== null) {
      const date = new Date(data[field]);
      if (Number.isNaN(date.getTime())) return `\`${field}\` must be a valid date.`;
      data[field] = date;
    }
  }
  const effectivePublishAt = data.publishAt ?? new Date();
  if (data.expiresAt && data.expiresAt <= effectivePublishAt) return '`expiresAt` must be later than `publishAt`.';
  if (data.linkedEvent !== undefined && data.linkedEvent !== null && data.linkedEvent !== '') {
    if (!mongoose.isValidObjectId(data.linkedEvent)) return '`linkedEvent` must be a valid event ID.';
  } else if (data.linkedEvent === null || data.linkedEvent === '') data.linkedEvent = null;
  return data;
}

async function validateLinkedEvent(id) {
  if (!id) return null;
  return Event.findById(id);
}

export const createAnnouncement = asyncHandler(async (req, res) => {
  const input = validateAnnouncement(req.body);
  if (typeof input === 'string') return res.status(400).json({ success: false, message: input });
  if (input.linkedEvent && !await validateLinkedEvent(input.linkedEvent)) {
    return res.status(404).json({ success: false, message: 'Linked event not found.' });
  }
  const announcement = await Announcement.create({ ...input, createdBy: req.admin._id, status: 'draft' });
  res.status(201).json({ success: true, message: 'Announcement created as a draft.', announcement });
});

export const listAdminAnnouncements = asyncHandler(async (_req, res) => {
  const announcements = await Announcement.find().populate(eventPopulate).sort({ createdAt: -1 });
  res.json({ success: true, count: announcements.length, announcements });
});

export const listPublicAnnouncements = asyncHandler(async (req, res) => {
  const now = new Date();
  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Math.min(Math.max(Number.isNaN(parsedLimit) ? 20 : parsedLimit, 1), 50);
  const announcements = await Announcement.find({
    status: 'published', publishAt: { $lte: now },
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
  }).populate({ ...eventPopulate, match: { status: 'published' } })
    .sort({ priority: 1, publishAt: -1 }).limit(limit);
  res.json({ success: true, count: announcements.length, announcements });
});

export const getPublicAnnouncement = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid announcement ID.' });
  const now = new Date();
  const announcement = await Announcement.findOne({
    _id: req.params.id, status: 'published', publishAt: { $lte: now },
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
  }).populate({ ...eventPopulate, match: { status: 'published' } });
  if (!announcement) return res.status(404).json({ success: false, message: 'Announcement not found.' });
  res.json({ success: true, announcement });
});

export const updateAnnouncement = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid announcement ID.' });
  const input = validateAnnouncement(req.body, { partial: true });
  if (typeof input === 'string') return res.status(400).json({ success: false, message: input });
  if (!Object.keys(input).length) return res.status(400).json({ success: false, message: 'Provide at least one editable announcement field.' });
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) return res.status(404).json({ success: false, message: 'Announcement not found.' });
  if (input.linkedEvent && !await validateLinkedEvent(input.linkedEvent)) return res.status(404).json({ success: false, message: 'Linked event not found.' });
  const nextPublishAt = input.publishAt ?? announcement.publishAt;
  const nextExpiresAt = input.expiresAt === undefined ? announcement.expiresAt : input.expiresAt;
  if (nextExpiresAt && nextExpiresAt <= nextPublishAt) return res.status(400).json({ success: false, message: '`expiresAt` must be later than `publishAt`.' });
  Object.assign(announcement, input);
  await announcement.save();
  await announcement.populate(eventPopulate);
  res.json({ success: true, message: 'Announcement updated.', announcement });
});

export const setAnnouncementStatus = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid announcement ID.' });
  const { status } = req.body;
  if (!['draft', 'published', 'archived'].includes(status)) return res.status(400).json({ success: false, message: 'Status must be draft, published or archived.' });
  const announcement = await Announcement.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true }).populate(eventPopulate);
  if (!announcement) return res.status(404).json({ success: false, message: 'Announcement not found.' });
  res.json({ success: true, message: `Announcement ${status}.`, announcement });
});

export const deleteAnnouncement = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid announcement ID.' });
  const announcement = await Announcement.findByIdAndDelete(req.params.id);
  if (!announcement) return res.status(404).json({ success: false, message: 'Announcement not found.' });
  res.json({ success: true, message: 'Announcement deleted.' });
});
