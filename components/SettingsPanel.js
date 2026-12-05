'use client';
import { useEffect, useRef, useState } from 'react';
import { Camera, Moon, Sun, LogOut, Loader2, Lock, Shield, Bell, UserX } from 'lucide-react';
import toast from 'react-hot-toast';
import http, { errMsg } from '@/lib/http';
import { useAuth } from '@/context/AuthContext';
import { useChat } from '@/context/ChatContext';
import Avatar from './Avatar';

const Section = ({ icon, title, children }) => (
  <section className="mt-2 bg-white px-4 py-4 dark:bg-side">
    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase text-wa">{icon}{title}</h3>
    {children}
  </section>
);
const Toggle = ({ label, checked, onChange }) => (
  <label className="flex cursor-pointer items-center justify-between py-2">
    <span className="text-sm">{label}</span>
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-wa' : 'bg-slate-300 dark:bg-slate-600'}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[22px]' : 'left-0.5'}`} />
    </button>
  </label>
);
const Select = ({ label, value, onChange, options }) => (
  <label className="flex items-center justify-between gap-3 py-2 text-sm">
    <span>{label}</span>
    <select value={value} onChange={(e) => onChange(e.target.value)} className="rounded-lg bg-slate-100 px-2 py-1.5 outline-none dark:bg-navy">{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
  </label>
);

export default function SettingsPanel() {
  const { user, updateProfile, logout } = useAuth();
  const { blockUser } = useChat();
  const [name, setName] = useState(user.name);
  const [about, setAbout] = useState(user.about || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const fileRef = useRef(null);

  useEffect(() => {
    http.get('/users/blocked').then((r) => setBlockedUsers(r.data.users)).catch(() => {});
  }, [user.blocked?.length]);

  const save = async (patch, msg) => {
    try { await updateProfile(patch); if (msg) toast.success(msg); } catch (e) { toast.error(errMsg(e)); }
  };

  async function saveProfile() {
    setSaving(true);
    await save({ name, about }, 'Profile updated');
    setSaving(false);
  }

  async function pickAvatar(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image');
    setUploading(true);
    try {
      const fd = new FormData(); fd.append('file', file);
      const { data } = await http.post('/upload', fd);
      await updateProfile({ avatar: data.file.url });
      toast.success('Profile photo updated');
    } catch (err) { toast.error(errMsg(err, 'Upload failed')); }
    setUploading(false);
  }

  async function changePassword(e) {
    e.preventDefault();
    setPwBusy(true);
    try { await http.post('/auth/change-password', pw); toast.success('Password changed'); setPw({ currentPassword: '', newPassword: '' }); }
    catch (err) { toast.error(errMsg(err)); }
    setPwBusy(false);
  }

  async function setDesktop(v) {
    if (v && 'Notification' in window && Notification.permission === 'default') await Notification.requestPermission();
    save({ notifications: { desktop: v } });
  }

  const p = user.privacy || {};
  const n = user.notifications || {};
  const whoOpts = [['everyone', 'Everyone'], ['nobody', 'Nobody']];

  return (
    <div className="h-full overflow-y-auto bg-[#f0f2f5] pb-6 dark:bg-navy">
      <div className="bg-white px-4 py-3 dark:bg-side"><h2 className="text-lg font-semibold">Settings</h2></div>

      <section className="bg-white px-4 py-6 dark:bg-side">
        <div className="flex flex-col items-center">
          <button onClick={() => fileRef.current.click()} className="group relative" aria-label="Change profile photo">
            <Avatar src={user.avatar} name={user.name} size={110} />
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition group-hover:opacity-100">{uploading ? <Loader2 className="animate-spin" /> : <Camera />}</span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickAvatar} />
          <p className="mt-2 text-sm text-slate-500">{user.email}</p>
        </div>
        <div className="mt-4 space-y-3">
          <label className="block text-xs font-medium text-wa">Name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={50} className="mt-1 w-full rounded-xl bg-slate-100 px-4 py-2.5 text-sm text-inherit outline-none dark:bg-navy" /></label>
          <label className="block text-xs font-medium text-wa">About<input value={about} onChange={(e) => setAbout(e.target.value)} maxLength={140} className="mt-1 w-full rounded-xl bg-slate-100 px-4 py-2.5 text-sm text-inherit outline-none dark:bg-navy" /></label>
          <button disabled={saving || (name === user.name && about === (user.about || ''))} onClick={saveProfile} className="w-full rounded-xl bg-wa py-2.5 font-semibold text-white disabled:opacity-50">{saving ? 'Saving…' : 'Save profile'}</button>
        </div>
      </section>

      <Section icon={user.theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />} title="Appearance">
        <div className="flex gap-2">
          {[['light', <Sun key="l" size={17} />, 'Light'], ['dark', <Moon key="d" size={17} />, 'Dark']].map(([k, icon, label]) => (
            <button key={k} onClick={() => save({ theme: k })} className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium transition ${user.theme === k ? 'bg-wa text-white' : 'bg-slate-100 dark:bg-navy'}`}>{icon}{label}</button>
          ))}
        </div>
      </Section>

      <Section icon={<Shield size={16} />} title="Privacy">
        <Select label="Last seen & online" value={p.lastSeen} onChange={(v) => save({ privacy: { lastSeen: v } })} options={whoOpts} />
        <Select label="Profile photo" value={p.profilePhoto} onChange={(v) => save({ privacy: { profilePhoto: v } })} options={whoOpts} />
        <Select label="About" value={p.about} onChange={(v) => save({ privacy: { about: v } })} options={whoOpts} />
        <Select label="Status (default)" value={p.statusDefault} onChange={(v) => save({ privacy: { statusDefault: v } })} options={[['everyone', 'Everyone'], ['contacts', 'My contacts'], ['nobody', 'Only me']]} />
        <Toggle label="Read receipts (blue ticks)" checked={p.readReceipts !== false} onChange={(v) => save({ privacy: { readReceipts: v } })} />
      </Section>

      <Section icon={<Bell size={16} />} title="Notifications">
        <Toggle label="Message sounds" checked={n.sound !== false} onChange={(v) => save({ notifications: { sound: v } })} />
        <Toggle label="Desktop notifications" checked={n.desktop !== false} onChange={setDesktop} />
        <Toggle label="Show message preview" checked={n.preview !== false} onChange={(v) => save({ notifications: { preview: v } })} />
      </Section>

      <Section icon={<UserX size={16} />} title={`Blocked contacts (${blockedUsers.length})`}>
        {blockedUsers.map((u) => (
          <div key={u._id} className="flex items-center gap-3 py-1.5">
            <Avatar src={u.avatar} name={u.name} size={36} /><span className="flex-1 truncate text-sm">{u.name}</span>
            <button onClick={() => blockUser(u._id, false)} className="rounded-full border border-wa px-3 py-1 text-xs font-medium text-wa">Unblock</button>
          </div>
        ))}
        {!blockedUsers.length && <p className="text-sm text-slate-500">You have not blocked anyone.</p>}
      </Section>

      <Section icon={<Lock size={16} />} title="Change password">
        <form onSubmit={changePassword} className="space-y-3">
          <input type="password" required autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} placeholder="Current password" className="w-full rounded-xl bg-slate-100 px-4 py-2.5 text-sm outline-none dark:bg-navy" />
          <input type="password" required minLength={6} autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} placeholder="New password (min 6 characters)" className="w-full rounded-xl bg-slate-100 px-4 py-2.5 text-sm outline-none dark:bg-navy" />
          <button disabled={pwBusy} className="w-full rounded-xl bg-wa py-2.5 font-semibold text-white disabled:opacity-50">{pwBusy ? 'Updating…' : 'Update password'}</button>
        </form>
      </Section>

      <section className="mt-2 bg-white dark:bg-side">
        <button onClick={logout} className="flex w-full items-center gap-3 px-4 py-4 font-medium text-red-500 hover:bg-slate-100 dark:hover:bg-slate-700/40"><LogOut size={20} /> Log out</button>
      </section>
    </div>
  );
}
