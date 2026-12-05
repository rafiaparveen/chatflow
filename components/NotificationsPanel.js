'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import http from '@/lib/http';
import { useChat } from '@/context/ChatContext';
import { formatListTime } from '@/lib/utils';

export default function NotificationsPanel({ onOpened }) {
  const { notifTick, setUnreadNotifs, conversations, openConversation } = useChat();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => http.get('/notifications').then((r) => { setItems(r.data.notifications); setUnreadNotifs(r.data.unread); }).catch(() => {}).finally(() => setLoading(false));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [notifTick]);

  async function markAll() { await http.patch('/notifications'); setItems((l) => l.map((n) => ({ ...n, read: true }))); setUnreadNotifs(0); }
  async function clear() { await http.delete('/notifications'); setItems([]); setUnreadNotifs(0); }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-4 py-3">
        <h2 className="text-lg font-semibold">Notifications</h2>
        <div className="flex gap-1">
          <button onClick={markAll} title="Mark all as read" className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10"><CheckCheck size={19} /></button>
          <button onClick={clear} title="Clear all" className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10"><Trash2 size={18} /></button>
        </div>
      </div>
      <ul className="flex-1 overflow-y-auto">
        {items.map((n) => (
          <motion.li key={n._id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <button
              onClick={() => { if (n.conversation && conversations.some((c) => c._id === n.conversation)) { openConversation(n.conversation); onOpened?.(); } }}
              className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-100 dark:hover:bg-slate-700/40 ${n.read ? '' : 'bg-wa/10'}`}>
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-wa/15 text-wa"><Bell size={17} /></span>
              <span className="min-w-0 flex-1"><span className="flex justify-between gap-2"><b className="truncate text-sm">{n.title}</b><span className="shrink-0 text-xs text-slate-500">{formatListTime(n.createdAt)}</span></span><span className="line-clamp-2 text-sm text-slate-500">{n.body}</span></span>
            </button>
          </motion.li>
        ))}
        {!items.length && <p className="p-10 text-center text-sm text-slate-500">{loading ? 'Loading…' : 'No notifications'}</p>}
      </ul>
    </div>
  );
}
