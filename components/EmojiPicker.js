'use client';
import { motion } from 'framer-motion';
import { EMOJIS } from '@/lib/utils';

export default function EmojiPicker({ onPick }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }}
      className="absolute bottom-full left-0 z-30 mb-2 h-64 w-[min(22rem,92vw)] overflow-y-auto rounded-2xl bg-white p-2 shadow-2xl dark:bg-side"
    >
      <div className="grid grid-cols-8 gap-0.5">
        {EMOJIS.map((e, i) => (
          <button key={i} type="button" onClick={() => onPick(e)} className="rounded-lg p-1.5 text-2xl transition hover:scale-110 hover:bg-slate-100 dark:hover:bg-slate-700">{e}</button>
        ))}
      </div>
    </motion.div>
  );
}
