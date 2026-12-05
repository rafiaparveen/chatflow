import mongoose from 'mongoose';
const { Schema } = mongoose;

const StatusSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['text', 'image', 'video'], required: true },
    text: { type: String, default: '', maxlength: 700 },
    background: { type: String, default: '#00A884' },
    media: { url: String, mimeType: String },
    caption: { type: String, default: '', maxlength: 300 },
    privacy: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'contacts' },
    viewers: [{ user: { type: Schema.Types.ObjectId, ref: 'User' }, at: { type: Date, default: Date.now }, _id: false }],
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);
// MongoDB automatically deletes the document once expiresAt has passed (24h statuses)
StatusSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.Status || mongoose.model('Status', StatusSchema);
