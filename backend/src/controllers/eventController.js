import mongoose from 'mongoose';
import Event from '../models/Event.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const allowedFields = ['title', 'description', 'startDate', 'endDate', 'venue', 'category', 'badge', 'imageUrl', 'capacity'];

function validateEventInput(body, { partial = false } = {}) {
  const data = {};
  for (const field of allowedFields) {
    if (body[field] !== undefined) data[field] = body[field];
  }

  if (!partial) {
    for (const field of ['title', 'description', 'startDate', 'endDate', 'venue']) {
      if (data[field] === undefined || data[field] === '') return `\`${field}\` is required.`;
    }
  }

  for (const field of ['startDate', 'endDate']) {
    if (data[field] !== undefined) {
      const date = new Date(data[field]);
      if (Number.isNaN(date.getTime())) return `\`${field}\` must be a valid date.`;
      data[field] = date;
    }
  }

  if (data.startDate && data.endDate && data.endDate < data.startDate) {
    return '`endDate` must be the same as or later than `startDate`.';
  }

  if (data.capacity !== undefined && data.capacity !== null) {
    const capacity = Number(data.capacity);
    if (!Number.isInteger(capacity) || capacity < 1) return '`capacity` must be a positive whole number.';
    data.capacity = capacity;
  }

  if (data.imageUrl) {
    try {
      const url = new URL(data.imageUrl);
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error();
    } catch {
      return '`imageUrl` must be a valid HTTP or HTTPS URL.';
    }
  }

  return data;
}

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

export const createEvent = asyncHandler(async (req, res) => {
  const input = validateEventInput(req.body);
  if (typeof input === 'string') return res.status(400).json({ success: false, message: input });

  const event = await Event.create({ ...input, createdBy: req.admin._id, status: 'draft' });
  res.status(201).json({ success: true, message: 'Event created as a draft.', event });
});

export const listAdminEvents = asyncHandler(async (req, res) => {
  const events = await Event.find().sort({ startDate: 1 });
  res.json({ success: true, count: events.length, events });
});

export const getPublicUpcomingEvents = asyncHandler(async (req, res) => {
  const now = new Date();
  const events = await Event.find({ status: 'published', endDate: { $gte: now } })
    .sort({ startDate: 1 });
  res.json({ success: true, count: events.length, events });
});

export const getPublicCompletedEvents = asyncHandler(async (req, res) => {
  const now = new Date();
  const events = await Event.find({ status: 'published', endDate: { $lt: now } })
    .sort({ endDate: -1 });
  res.json({ success: true, count: events.length, events });
});

export const getPublicEvent = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid event ID.' });
  const event = await Event.findOne({ _id: req.params.id, status: 'published' });
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
  res.json({ success: true, event });
});

export const updateEvent = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid event ID.' });
  const input = validateEventInput(req.body, { partial: true });
  if (typeof input === 'string') return res.status(400).json({ success: false, message: input });
  if (Object.keys(input).length === 0) return res.status(400).json({ success: false, message: 'Provide at least one editable event field.' });

  const existing = await Event.findById(req.params.id);
  if (!existing) return res.status(404).json({ success: false, message: 'Event not found.' });
  const nextStart = input.startDate ?? existing.startDate;
  const nextEnd = input.endDate ?? existing.endDate;
  if (nextEnd < nextStart) return res.status(400).json({ success: false, message: '`endDate` must be the same as or later than `startDate`.' });

  Object.assign(existing, input);
  await existing.save();
  res.json({ success: true, message: 'Event updated.', event: existing });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid event ID.' });
  const event = await Event.findByIdAndDelete(req.params.id);
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
  res.json({ success: true, message: 'Event deleted.' });
});

export const setEventStatus = asyncHandler(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid event ID.' });
  const { status } = req.body;
  if (!['draft', 'published', 'cancelled'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Status must be draft, published or cancelled.' });
  }
  const event = await Event.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
  if (!event) return res.status(404).json({ success: false, message: 'Event not found.' });
  res.json({ success: true, message: `Event ${status}.`, event });
});
