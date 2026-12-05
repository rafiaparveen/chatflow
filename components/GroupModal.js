'use client';
import { useEffect, useRef, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import http, { errMsg } from '@/lib/http';
import { useChat } from '@/context/ChatContext';
import Modal from './Modal';
import Avatar from './Avatar';
import UserPicker from './UserPicker';

// create a group (conv = undefined) or edit its info (conv = group conversation)
export default function GroupModal({ open, onClose, conv, onCreated }) {
  const { upsertConversation, openConversation } = useChat();
  const editing = !!conv;
  const [step, setStep] = useState(editing ? 2 : 1);
  const [members, setMembers] = useState([]);
  const [name, setName] = useState(conv?.group?.name || '');
  const [description, setDescription] = useState(conv?.group?.description || '');
  const [avatar, setAvatar] = useState(conv?.group?.avatar || '');
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setStep(editing ? 2 : 1);
    setMembers([]);
    setName(conv?.group?.name || '');
    setDescription(conv?.group?.description || '');
    setAvatar(conv?.group?.avatar || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function pickAvatar(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Choose an image');
    setUploading(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const { data } = await http.post('/upload', fd);
      setAvatar(data.file.url);
    } catch (err) { toast.error(errMsg(err, 'Upload failed')); }
    setUploading(false);
  }

  async function save() {
    if (!name.trim()) return toast.error('Group name is required');
    setBusy(true);
    try {
      if (editing) {
        const { data } = await http.patch(`/groups/${conv.group._id}`, { name, description, avatar });
        upsertConversation(data.conversation);
        toast.success('Group updated');
      } else {
        const { data } = await http.post('/groups', { name, description, avatar, memberIds: members.map((m) => m._id) });
        upsertConversation(data.conversation);
        openConversation(data.conversation._id);
        onCreated?.();
        toast.success('Group created');
      }
      onClose();
    } catch (err) { toast.error(errMsg(err)); }
    setBusy(false);
  }

  const toggle = (u) => setMembers((s) => (s.some((x) => x._id === u._id) ? s.filter((x) => x._id !== u._id) : [...s, u]));

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Edit group' : step === 1 ? 'Add group members' : 'New group'} z="z-[60]">
      {step === 1 ? (
        <>
          {members.length > 0 && (
            <div className="flex flex-wrap gap-2 px-4 pt-3">
              {members.map((m) => <button key={m._id} onClick={() => toggle(m)} className="rounded-full bg-wa/15 px-3 py-1 text-xs font-medium text-wa">{m.name} ✕</button>)}
            </div>
          )}
          <div className="h-[50dvh] overflow-y-auto"><UserPicker multiple selected={members.map((m) => m._id)} onToggle={toggle} /></div>
          <div className="border-t border-slate-200 p-3 dark:border-slate-700">
            <button disabled={!members.length} onClick={() => setStep(2)} className="w-full rounded-xl bg-wa py-2.5 font-semibold text-white disabled:opacity-50">Next ({members.length} selected)</button>
          </div>
        </>
      ) : (
        <div className="space-y-4 p-5">
          <div className="flex justify-center">
            <button onClick={() => fileRef.current.click()} className="group relative" aria-label="Choose group photo">
              <Avatar src={avatar} name={name || 'G'} size={96} group={!avatar} />
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white opacity-0 transition group-hover:opacity-100">{uploading ? <Loader2 className="animate-spin" /> : <Camera />}</span>
            </button>
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickAvatar} />
          </div>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Group name" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-wa dark:border-slate-600 dark:bg-navy" />
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} rows={3} placeholder="Group description (optional)" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-wa dark:border-slate-600 dark:bg-navy" />
          <div className="flex gap-2">
            {!editing && <button onClick={() => setStep(1)} className="flex-1 rounded-xl border border-slate-300 py-2.5 font-medium dark:border-slate-600">Back</button>}
            <button disabled={busy || uploading} onClick={save} className="flex-1 rounded-xl bg-wa py-2.5 font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : editing ? 'Save' : 'Create group'}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
