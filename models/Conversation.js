import mongoose from 'mongoose';
const { Schema } = mongoose;

const ConversationSchema = new Schema(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: 'User', index: true }],
    isGroup: { type: Boolean, default: false },
    group: { type: Schema.Types.ObjectId, ref: 'Group' },
    pairKey: { type: String, unique: true, sparse: true }, // sorted "idA:idB" for 1-to-1 chats
    lastActivity: { type: Date },
    pinnedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    archivedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    mutedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

export default mongoose.models.Conversation || mongoose.model('Conversation', ConversationSchema);
