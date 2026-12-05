import mongoose from 'mongoose';
const { Schema } = mongoose;
const vis = { type: String, enum: ['everyone', 'nobody'], default: 'everyone' };

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 50 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    about: { type: String, default: 'Hey there! I am using ChatFlow.', maxlength: 140 },
    avatar: { type: String, default: '' },
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },
    blocked: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    privacy: {
      lastSeen: vis,
      profilePhoto: vis,
      about: vis,
      readReceipts: { type: Boolean, default: true },
      statusDefault: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'contacts' },
    },
    notifications: {
      sound: { type: Boolean, default: true },
      desktop: { type: Boolean, default: true },
      preview: { type: Boolean, default: true },
    },
    theme: { type: String, enum: ['dark', 'light'], default: 'dark' },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model('User', UserSchema);
