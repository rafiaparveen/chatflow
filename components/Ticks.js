'use client';
import { Check, CheckCheck, Clock, AlertCircle } from 'lucide-react';

// sent / delivered / read receipts for my own messages
export default function Ticks({ m, participants = [], meId, size = 15 }) {
  if (m.status === 'pending') return <Clock size={size - 3} className="text-slate-400" />;
  if (m.status === 'failed') return <AlertCircle size={size} className="text-red-500" />;
  const others = participants.filter((p) => p._id !== meId).map((p) => p._id);
  if (!others.length) return <Check size={size} className="text-slate-400" />;
  if (others.every((id) => m.readBy?.includes(id))) return <CheckCheck size={size} className="text-[#53bdeb]" />;
  if (others.every((id) => m.deliveredTo?.includes(id))) return <CheckCheck size={size} className="text-slate-400" />;
  return <Check size={size} className="text-slate-400" />;
}
