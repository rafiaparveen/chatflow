'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Ban, Flag, LogOut, UserPlus, Pencil, ShieldCheck, ShieldOff, UserMinus, Crown } from 'lucide-react';
import toast from 'react-hot-toast';
import http, { errMsg } from '@/lib/http';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import Avatar from './Avatar';
import Modal from './Modal';
import UserPicker from './UserPicker';
import GroupModal from './GroupModal';
import { formatLastSeen } from '@/lib/utils';

export default function ContactInfo({ conv, open, onClose }) {
  const { user } = useAuth();
  const { blockUser, upsertConversation, startChat } = useChat();
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [adding, setAdding] = useState([]);
  const [editOpen, setEditOpen] = useState(false);
  const isAdmin = conv.isGroup && conv.group?.admins.includes(user._id);

  const apply = (p) => p.then(({ data }) => data.conversation && upsertConversation(data.conversation)).catch((e) => toast.error(errMsg(e)));

  async function report() {
    try {
      await http.post('/users/report', { userId: conv.other._id, reason, conversationId: conv._id });
      toast.success('Report submitted');
      setReportOpen(false); setReason('');
    } catch (e) { toast.error(errMsg(e)); }
  }
  async function leave() {
    if (!confirm('Leave this group?')) return;
    try { await http.post(`/groups/${conv.group._id}/leave`); onClose(); } catch (e) { toast.error(errMsg(e)); }
  }
  async function addMembers() {
    await apply(http.post(`/groups/${conv.group._id}/members`, { userIds: adding }));
    setAddOpen(false); setAdding([]);
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-40 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
            <motion.aside
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto bg-[#f0f2f5] dark:bg-navy sm:w-[400px]"
            >
              <div className="flex items-center gap-4 bg-white px-4 py-3.5 dark:bg-side safe-top">
                <button onClick={onClose} className="rounded-full p-1.5 hover:bg-black/5 dark:hover:bg-white/10"><X size={22} /></button>
                <h2 className="font-semibold">{conv.isGroup ? 'Group info' : 'Contact info'}</h2>
              </div>

              <div className="flex flex-col items-center bg-white p-6 dark:bg-side">
                <Avatar src={conv.avatar} name={conv.name} size={120} group={conv.isGroup} />
                <h3 className="mt-3 text-xl font-semibold">{conv.name}</h3>
                {!conv.isGroup && <p className="text-sm text-slate-500">{formatLastSeen(conv.other)}</p>}
                {conv.isGroup && <p className="text-sm text-slate-500">Group · {conv.participants.length} members</p>}
                {isAdmin && <button onClick={() => setEditOpen(true)} className="mt-3 flex items-center gap-2 rounded-full border border-wa px-4 py-1.5 text-sm font-medium text-wa"><Pencil size={14} /> Edit group</button>}
              </div>

              <div className="mt-2 bg-white p-4 dark:bg-side">
                <p className="text-xs font-semibold uppercase text-wa">{conv.isGroup ? 'Description' : 'About'}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{(conv.isGroup ? conv.group?.description : conv.other?.about) || '—'}</p>
              </div>

              {conv.isGroup && (
                <div className="mt-2 bg-white py-2 dark:bg-side">
                  <div className="flex items-center justify-between px-4 py-2"><p className="text-sm text-slate-500">{conv.participants.length} members</p></div>
                  {isAdmin && (
                    <button onClick={() => setAddOpen(true)} className="flex w-full items-center gap-3 px-4 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-700/50">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-wa text-white"><UserPlus size={18} /></span><span className="font-medium">Add members</span>
                    </button>
                  )}
                  {conv.participants.map((p) => {
                    const admin = conv.group.admins.includes(p._id);
                    const me = p._id === user._id;
                    return (
                      <div key={p._id} className="group flex items-center gap-3 px-4 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-700/50">
                        <button disabled={me} onClick={() => { onClose(); startChat(p._id); }}><Avatar src={p.avatar} name={p.name} size={42} /></button>
                        <div className="min-w-0 flex-1"><p className="truncate font-medium">{me ? 'You' : p.name}</p><p className="truncate text-xs text-slate-500">{p.about}</p></div>
                        {admin && <span className="flex items-center gap-1 rounded bg-wa/15 px-1.5 py-0.5 text-[11px] font-semibold text-wa"><Crown size={11} /> Admin</span>}
                        {isAdmin && !me && (
                          <div className="flex gap-1">
                            <button title={admin ? 'Dismiss as admin' : 'Make admin'} onClick={() => apply(http.patch(`/groups/${conv.group._id}/members`, { userId: p._id, admin: !admin }))} className="rounded-full p-1.5 text-slate-500 hover:bg-black/5 dark:hover:bg-white/10">{admin ? <ShieldOff size={17} /> : <ShieldCheck size={17} />}</button>
                            <button title="Remove from group" onClick={() => confirm(`Remove ${p.name}?`) && apply(http.delete(`/groups/${conv.group._id}/members`, { params: { userId: p._id } }))} className="rounded-full p-1.5 text-red-500 hover:bg-red-500/10"><UserMinus size={17} /></button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-2 bg-white py-1 dark:bg-side">
                {conv.isGroup ? (
                  <button onClick={leave} className="flex w-full items-center gap-3 px-4 py-3 text-red-500 hover:bg-slate-100 dark:hover:bg-slate-700/50"><LogOut size={20} /> Leave group</button>
                ) : (
                  <>
                    <button onClick={() => blockUser(conv.other._id, !conv.blockedByMe)} className="flex w-full items-center gap-3 px-4 py-3 text-red-500 hover:bg-slate-100 dark:hover:bg-slate-700/50"><Ban size={20} /> {conv.blockedByMe ? 'Unblock' : 'Block'} {conv.name}</button>
                    <button onClick={() => setReportOpen(true)} className="flex w-full items-center gap-3 px-4 py-3 text-red-500 hover:bg-slate-100 dark:hover:bg-slate-700/50"><Flag size={20} /> Report {conv.name}</button>
                  </>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title={`Report ${conv.name}`} z="z-[60]">
        <div className="space-y-3 p-4">
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} maxLength={500} placeholder="What is the problem?" className="w-full rounded-xl bg-slate-100 p-3 text-sm outline-none dark:bg-navy" />
          <button disabled={reason.trim().length < 3} onClick={report} className="w-full rounded-xl bg-red-500 py-2.5 font-semibold text-white disabled:opacity-50">Submit report</button>
        </div>
      </Modal>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add members" z="z-[60]">
        <div className="h-[55dvh] overflow-y-auto">
          <UserPicker multiple selected={adding} excludeIds={conv.participants.map((p) => p._id)} onToggle={(u) => setAdding((s) => (s.includes(u._id) ? s.filter((x) => x !== u._id) : [...s, u._id]))} />
        </div>
        <div className="border-t border-slate-200 p-3 dark:border-slate-700"><button disabled={!adding.length} onClick={addMembers} className="w-full rounded-xl bg-wa py-2.5 font-semibold text-white disabled:opacity-50">Add {adding.length || ''} member{adding.length === 1 ? '' : 's'}</button></div>
      </Modal>

      {conv.isGroup && <GroupModal open={editOpen} onClose={() => setEditOpen(false)} conv={conv} />}
    </>
  );
}
