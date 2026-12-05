'use client';
import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import Modal from './Modal';
import Avatar from './Avatar';
import http from '@/lib/http';
import { useChat } from '@/context/ChatContext';
import { formatListTime, messagePreview } from '@/lib/utils';

export default function StarredModal({ open, onClose, onOpened }) {
  const { conversations, openConversation } = useChat();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    http.get('/messages/starred').then((r) => setItems(r.data.messages)).catch(() => {}).finally(() => setLoading(false));
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} title="Starred messages">
      <ul className="max-h-[60dvh] overflow-y-auto">
        {items.map((m) => {
          const c = conversations.find((x) => x._id === m.conversation);
          return (
            <li key={m._id}>
              <button onClick={() => { openConversation(m.conversation); onClose(); onOpened?.(); }} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-slate-100 dark:hover:bg-slate-700/50">
                <Avatar src={m.sender?.avatar} name={m.sender?.name} size={38} />
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between text-xs text-slate-500"><span className="truncate font-medium text-slate-700 dark:text-slate-200">{m.sender?.name}{c ? ` · ${c.name}` : ''}</span><span>{formatListTime(m.createdAt)}</span></div>
                  <p className="truncate text-sm">{messagePreview(m, '', false)}</p>
                </div>
                <Star size={14} className="mt-1 fill-amber-400 text-amber-400" />
              </button>
            </li>
          );
        })}
        {!items.length && <p className="p-8 text-center text-sm text-slate-500">{loading ? 'Loading…' : 'No starred messages yet. Open a message menu and tap “Star”.'}</p>}
      </ul>
    </Modal>
  );
}
