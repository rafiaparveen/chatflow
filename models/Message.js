import mongoose from 'mongoose';
const { Schema } = mongoose;

const MessageSchema = new Schema(
  {
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['text', 'image', 'video', 'audio', 'voice', 'document', 'system'], default: 'text' },
    text: { type: String, default: '', maxlength: 5000 },
    media: { url: String, name: String, size: Number, mimeType: String, duration: Number },
    replyTo: { type: Schema.Types.ObjectId, ref: 'Message' },
    forwarded: { type: Boolean, default: false },
    edited: { type: Boolean, default: false },
    deletedForEveryone: { type: Boolean, default: false },
    deletedFor: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    starredBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    deliveredTo: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }], // only users with read receipts ON
    seenBy: [{ type: Schema.Types.ObjectId, ref: 'User' }], // always updated (used for unread counts)
  },
  { timestamps: true }
);
MessageSchema.index({ conversation: 1, createdAt: -1 });

export default mongoose.models.Message || mongoose.model('Message', MessageSchema);
