'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, Lock } from 'lucide-react';
import { useChat } from '@/context/ChatContext';
import Sidebar from './Sidebar';
import ChatWindow from './ChatWindow';
import { cn } from '@/lib/utils';

function EmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-[#f0f2f5] p-8 text-center dark:bg-[#222e35]">
      <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 3, repeat: Infinity }} className="flex h-24 w-24 items-center justify-center rounded-3xl bg-wa text-white shadow-xl shadow-wa/30"><MessageCircle size={50} /></motion.div>
      <h2 className="text-3xl font-light">ChatFlow</h2>
      <p className="max-w-sm text-sm text-slate-500">Select a chat or start a new conversation. Messages are delivered instantly in real time.</p>
      <p className="mt-6 flex items-center gap-1.5 text-xs text-slate-400"><Lock size={12} /> Your conversations are private and only visible to participants</p>
    </div>
  );
}

export default function ChatApp() {
  const { activeId } = useChat();
  const [view, setView] = useState('chats');

  return (
    <div className="flex h-[100dvh] w-full justify-center bg-[#d1d7db] dark:bg-[#0b141a]">
      <div className="flex h-full w-full max-w-[1800px] overflow-hidden bg-white shadow-2xl dark:bg-navy">
        {/* chat list screen (hidden on mobile while a conversation is open) */}
        <aside className={cn('h-full w-full shrink-0 border-r border-slate-200 dark:border-slate-700/50 md:w-[380px] lg:w-[420px] md:flex', activeId ? 'hidden md:flex' : 'flex')}>
          <Sidebar view={view} setView={setView} />
        </aside>
        {/* conversation screen (full screen on mobile, with back button) */}
        <main className={cn('h-full min-w-0 flex-1', activeId ? 'flex' : 'hidden md:flex')}>
          <AnimatePresence mode="wait" initial={false}>
            {activeId ? (
              <motion.div key={activeId} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="h-full w-full">
                <ChatWindow />
              </motion.div>
            ) : (
              <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full w-full"><EmptyState /></motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
