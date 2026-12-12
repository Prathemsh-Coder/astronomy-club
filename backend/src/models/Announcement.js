import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  type: { type: String, enum: ['event', 'registration', 'schedule', 'venue', 'cancellation', 'general'], default: 'event' },
  linkedEvent: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null },
  priority: { type: String, enum: ['normal', 'important'], default: 'normal' },
  status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
  publishAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: null },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true }
}, { timestamps: true });

announcementSchema.index({ status: 1, publishAt: -1, expiresAt: 1 });
announcementSchema.index({ linkedEvent: 1 });

export default mongoose.model('Announcement', announcementSchema);
