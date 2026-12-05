import mongoose from 'mongoose';
const { Schema } = mongoose;

const NotificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['message', 'group', 'status', 'system'], default: 'system' },
    title: { type: String, required: true },
    body: { type: String, default: '' },
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);
