'use client';
import { useEffect, useState } from 'react';
import { Check, Search } from 'lucide-react';
import http from '@/lib/http';
import Avatar from './Avatar';

// search users; multiple=true shows checkmarks (groups), otherwise onPick fires immediately
export default function UserPicker({ multiple = false, selected = [], onToggle, onPick, excludeIds = [] }) {
  const [q, setQ] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await http.get('/users/search', { params: { q } });
        setUsers(data.users.filter((u) => !excludeIds.includes(u._id)));
      } catch {}
      setLoading(false);
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div>
      <div className="sticky top-0 bg-white p-3 dark:bg-side">
        <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 dark:bg-navy">
          <Search size={18} className="text-slate-400" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email" className="w-full bg-transparent text-sm outline-none" />
        </div>
        {!q && <p className="mt-2 px-1 text-xs text-slate-500">Your contacts — type to search everyone</p>}
      </div>
      <ul className="pb-2">
        {users.map((u) => {
          const sel = selected.includes(u._id);
          return (
            <li key={u._id}>
              <button type="button" onClick={() => (multiple ? onToggle(u) : onPick(u))} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-slate-100 dark:hover:bg-slate-700/50">
                <Avatar src={u.avatar} name={u.name} size={42} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{u.name}</p>
                  <p className="truncate text-xs text-slate-500">{u.about}</p>
                </div>
                {multiple && <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 ${sel ? 'border-wa bg-wa text-white' : 'border-slate-300'}`}>{sel && <Check size={14} />}</span>}
              </button>
            </li>
          );
        })}
        {!users.length && !loading && <p className="p-6 text-center text-sm text-slate-500">{q ? 'No users found' : 'No contacts yet — search for someone to start chatting'}</p>}
      </ul>
    </div>
  );
}
