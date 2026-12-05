import mongoose from 'mongoose';
const { Schema } = mongoose;

const ContactSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    contact: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    nickname: { type: String, default: '', maxlength: 50 },
  },
  { timestamps: true }
);
ContactSchema.index({ owner: 1, contact: 1 }, { unique: true });

export default mongoose.models.Contact || mongoose.model('Contact', ContactSchema);
