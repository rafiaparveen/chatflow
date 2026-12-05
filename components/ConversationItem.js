'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Pin, BellOff, ChevronDown, PinOff, Archive, ArchiveRestore, Bell, Eraser } from 'lucide-react';
import { useChat } from '@/context/ChatContext';
import { useAuth } from '@/context/AuthContext';
import Avatar from './Avatar';
import Ticks from './Ticks';
import { cn, formatListTime, messagePreview } from '@/lib/utils';

export default function ConversationItem({ conv, active, onOpen }) {
  const { user } = useAuth();
  const { typing, conversationAction, clearChat } = useChat();
  const [menu, setMenu] = useState(false);
  const last = conv.lastMessage;
  const isTyping = Object.entries(typing[conv._id] || {}).some(([id, v]) => v && id !== user._id);
  const mine = last?.sender?._id === user._id && last?.type !== 'system';

  const item = (icon, label, fn) => (
    <button onClick={(e) => { e.stopPropagation(); setMenu(false); fn(); }} className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700">{icon}{label}</button>
  );

  return (
    <motion.li layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} className="relative">
      <div role="button" tabIndex={0} onClick={() => onOpen(conv._id)} onKeyDown={(e) => e.key === 'Enter' && onOpen(conv._id)}
        className={cn('group flex cursor-pointer items-center gap-3 px-3 py-2.5 transition hover:bg-slate-100 dark:hover:bg-[#2a3942]', active && 'bg-slate-100 dark:bg-[#2a3942]')}>
        <Avatar src={conv.avatar} name={conv.name} size={50} group={conv.isGroup} online={!conv.isGroup && conv.other?.isOnline} />
        <div className="min-w-0 flex-1 border-b border-slate-100 pb-2.5 dark:border-slate-700/40">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-medium">{conv.name}</p>
            <span className={cn('shrink-0 text-xs', conv.unread ? 'font-semibold text-wa' : 'text-slate-500')}>{last ? formatListTime(last.createdAt) : ''}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-sm text-slate-500">
            {isTyping ? <span className="truncate font-medium text-wa">typing…</span> : (
              <>
                {mine && !last.deleted && <Ticks m={last} participants={conv.participants} meId={user._id} size={16} />}
                <span className="truncate">{last ? messagePreview(last, user._id, conv.isGroup && !mine) : 'No messages yet'}</span>
              </>
            )}
            <span className="ml-auto flex shrink-0 items-center gap-1.5 pl-2">
              {conv.muted && <BellOff size={14} />}
              {conv.pinned && <Pin size={14} className="rotate-45" />}
              {conv.unread > 0 && <span className={cn('flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold text-white', conv.muted ? 'bg-slate-400' : 'bg-wa')}>{conv.unread > 99 ? '99+' : conv.unread}</span>}
              <button onClick={(e) => { e.stopPropagation(); setMenu((v) => !v); }} className="hidden rounded-full p-0.5 group-hover:block" aria-label="Chat options"><ChevronDown size={18} /></button>
            </span>
          </div>
        </div>
      </div>
      {menu && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setMenu(false)} />
          <div className="absolute right-3 top-12 z-30 w-48 overflow-hidden rounded-xl bg-white py-1 shadow-2xl dark:bg-[#233138]">
            {item(conv.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />, conv.archived ? 'Unarchive' : 'Archive', () => conversationAction(conv._id, conv.archived ? 'unarchive' : 'archive'))}
            {item(conv.muted ? <Bell size={16} /> : <BellOff size={16} />, conv.muted ? 'Unmute' : 'Mute', () => conversationAction(conv._id, conv.muted ? 'unmute' : 'mute'))}
            {item(conv.pinned ? <PinOff size={16} /> : <Pin size={16} />, conv.pinned ? 'Unpin' : 'Pin chat', () => conversationAction(conv._id, conv.pinned ? 'unpin' : 'pin'))}
            {item(<Eraser size={16} />, 'Clear chat', () => confirm('Clear all messages in this chat for you?') && clearChat(conv._id))}
          </div>
        </>
      )}
    </motion.li>
  );
}
