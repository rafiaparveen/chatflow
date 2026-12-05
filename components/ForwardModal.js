'use client';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Check, Send } from 'lucide-react';
import Modal from './Modal';
import Avatar from './Avatar';
import { useChat } from '@/context/ChatContext';
import { errMsg } from '@/lib/http';

export default function ForwardModal({ message, onClose }) {
  const { conversations, forwardMessage } = useChat();
  const [sel, setSel] = useState([]);
  const [busy, setBusy] = useState(false);
  const list = conversations.filter((c) => !c.blockedByMe && !c.blockedMe);
  const toggle = (id) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  async function send() {
    setBusy(true);
    try { await forwardMessage(message._id, sel); toast.success('Message forwarded'); onClose(); }
    catch (e) { toast.error(errMsg(e)); }
    setBusy(false);
  }

  return (
    <Modal open={!!message} onClose={onClose} title="Forward message to…">
      <ul className="max-h-[55dvh] overflow-y-auto">
        {list.map((c) => (
          <li key={c._id}>
            <button onClick={() => toggle(c._id)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-700/50">
              <Avatar src={c.avatar} name={c.name} size={40} group={c.isGroup} />
              <span className="flex-1 truncate font-medium">{c.name}</span>
              <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${sel.includes(c._id) ? 'border-wa bg-wa text-white' : 'border-slate-300'}`}>{sel.includes(c._id) && <Check size={14} />}</span>
            </button>
          </li>
        ))}
        {!list.length && <p className="p-6 text-center text-sm text-slate-500">No chats yet</p>}
      </ul>
      <div className="flex justify-end border-t border-slate-200 p-3 dark:border-slate-700">
        <button disabled={!sel.length || busy} onClick={send} className="flex items-center gap-2 rounded-full bg-wa px-5 py-2.5 font-semibold text-white disabled:opacity-50"><Send size={16} /> Forward{sel.length ? ` (${sel.length})` : ''}</button>
      </div>
    </Modal>
  );
}
