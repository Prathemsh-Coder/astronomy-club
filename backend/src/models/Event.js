import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  venue: { type: String, required: true, trim: true, maxlength: 240 },
  category: { type: String, trim: true, maxlength: 60, default: 'Astronomy' },
  badge: { type: String, trim: true, maxlength: 40, default: 'CLUB EVENT' },
  imageUrl: { type: String, trim: true, default: '' },
  capacity: { type: Number, min: 1, default: null },
  status: { type: String, enum: ['draft', 'published', 'cancelled'], default: 'draft' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: true }
}, { timestamps: true });

eventSchema.index({ status: 1, startDate: 1, endDate: 1 });

// An event is completed only after its end date/time has passed.
eventSchema.virtual('lifecycle').get(function lifecycle() {
  if (this.status === 'cancelled') return 'cancelled';
  if (this.endDate < new Date()) return 'completed';
  if (this.startDate > new Date()) return 'upcoming';
  return 'ongoing';
});

eventSchema.set('toJSON', { virtuals: true });
eventSchema.set('toObject', { virtuals: true });

export default mongoose.model('Event', eventSchema);
