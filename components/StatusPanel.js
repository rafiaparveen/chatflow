'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Plus, Type, Image as ImageIcon, X, Eye, Trash2, ChevronLeft, ChevronRight, Loader2, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import http, { errMsg } from '@/lib/http';
import { useAuth } from '@/context/AuthContext';
import Avatar from './Avatar';
import Modal from './Modal';
import { formatListTime } from '@/lib/utils';

const BACKGROUNDS = ['#00A884', '#128C7E', '#075E54', '#7C3AED', '#DB2777', '#EA580C', '#2563EB', '#0F172A'];
const ring = (unviewed) => (unviewed ? 'ring-[3px] ring-wa ring-offset-2 ring-offset-white dark:ring-offset-navy' : 'ring-[3px] ring-slate-300 ring-offset-2 ring-offset-white dark:ring-slate-600 dark:ring-offset-navy');

/* ---------------- viewer ---------------- */
function StatusViewer({ group, own, onClose, onChanged }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showViewers, setShowViewers] = useState(false);
  const s = group.statuses[i];
  const last = i === group.statuses.length - 1;

  const next = useCallback(() => { if (last) onClose(); else setI((n) => n + 1); }, [last, onClose]);
  const prev = () => setI((n) => Math.max(0, n - 1));

  useEffect(() => { if (!own) http.post(`/status/${s._id}/view`).catch(() => {}); }, [s._id, own]);
  useEffect(() => {
    if (s.type === 'video' || paused || showViewers) return undefined;
    const t = setTimeout(next, 5000);
    return () => clearTimeout(t);
  }, [i, paused, showViewers, s.type, next]);

  async function remove() {
    if (!confirm('Delete this status update?')) return;
    try { await http.delete(`/status/${s._id}`); toast.success('Status deleted'); onChanged(); onClose(); } catch (e) { toast.error(errMsg(e)); }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] flex items-center justify-center bg-black">
      <div className="relative flex h-full w-full max-w-md flex-col overflow-hidden bg-black sm:h-[95dvh] sm:rounded-2xl" onMouseDown={() => setPaused(true)} onMouseUp={() => setPaused(false)} onTouchStart={() => setPaused(true)} onTouchEnd={() => setPaused(false)}>
        <div className="absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/70 to-transparent p-3 safe-top">
          <div className="flex gap-1">
            {group.statuses.map((st, idx) => (
              <div key={st._id} className="h-1 flex-1 overflow-hidden rounded bg-white/30">
                {idx < i && <div className="h-full w-full bg-white" />}
                {idx === i && (st.type === 'video' ? <div className="h-full w-full bg-white" /> : <motion.div key={`${i}-${paused}`} className="h-full bg-white" initial={{ width: 0 }} animate={{ width: paused || showViewers ? undefined : '100%' }} transition={{ duration: 5, ease: 'linear' }} />)}
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3 text-white">
            <Avatar src={group.user.avatar} name={group.user.name} size={38} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{own ? 'My status' : group.user.name}</p><p className="text-xs text-white/70">{formatListTime(s.createdAt)}</p></div>
            {own && <button onClick={remove} className="rounded-full p-2 hover:bg-white/10"><Trash2 size={19} /></button>}
            <button onClick={onClose} className="rounded-full p-2 hover:bg-white/10"><X size={22} /></button>
          </div>
        </div>

        <div className="relative flex flex-1 items-center justify-center" style={s.type === 'text' ? { background: s.background } : undefined}>
          {s.type === 'text' && <p className="max-h-full overflow-y-auto whitespace-pre-wrap break-words p-8 text-center text-2xl font-semibold text-white">{s.text}</p>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {s.type === 'image' && <img src={s.media.url} alt="" className="max-h-full max-w-full object-contain" />}
          {s.type === 'video' && <video key={s._id} src={s.media.url} autoPlay playsInline controls={false} onEnded={next} className="max-h-full max-w-full" />}
          <button onClick={(e) => { e.stopPropagation(); prev(); }} className="absolute inset-y-0 left-0 flex w-1/4 items-center justify-start pl-2 text-white/60" aria-label="Previous"><ChevronLeft /></button>
          <button onClick={(e) => { e.stopPropagation(); next(); }} className="absolute inset-y-0 right-0 flex w-1/4 items-center justify-end pr-2 text-white/60" aria-label="Next"><ChevronRight /></button>
        </div>
        {s.caption && s.type !== 'text' && <p className="bg-black/60 p-3 text-center text-sm text-white">{s.caption}</p>}

        {own && (
          <button onClick={(e) => { e.stopPropagation(); setShowViewers((v) => !v); }} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="flex items-center justify-center gap-2 bg-black/80 p-3 text-sm text-white safe-bottom"><Eye size={17} /> {s.viewCount} view{s.viewCount === 1 ? '' : 's'}</button>
        )}
        <AnimatePresence>
          {showViewers && (
            <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="absolute inset-x-0 bottom-0 z-20 max-h-[60%] overflow-y-auto rounded-t-2xl bg-white p-4 text-slate-800 dark:bg-side dark:text-slate-100">
              <div className="mb-2 flex justify-between"><b>Viewed by {s.viewCount}</b><button onClick={() => setShowViewers(false)}><X size={20} /></button></div>
              {s.viewers?.map((v) => <div key={v.user._id} className="flex items-center gap-3 py-2"><Avatar src={v.user.avatar} name={v.user.name} size={38} /><span className="flex-1 font-medium">{v.user.name}</span><span className="text-xs text-slate-500">{formatListTime(v.at)}</span></div>)}
              {!s.viewers?.length && <p className="py-6 text-center text-sm text-slate-500">No views yet</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/* ---------------- creator ---------------- */
function StatusCreator({ open, onClose, onCreated, defaultPrivacy }) {
  const [mode, setMode] = useState('text');
  const [text, setText] = useState('');
  const [bg, setBg] = useState(BACKGROUNDS[0]);
  const [file, setFile] = useState(null);
  const [caption, setCaption] = useState('');
  const [privacy, setPrivacy] = useState(defaultPrivacy || 'contacts');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const url = file ? URL.createObjectURL(file) : null;

  useEffect(() => { if (open) { setText(''); setFile(null); setCaption(''); setPrivacy(defaultPrivacy || 'contacts'); setMode('text'); } }, [open, defaultPrivacy]);

  async function post() {
    setBusy(true);
    try {
      let body;
      if (mode === 'text') body = { type: 'text', text, background: bg, privacy };
      else {
        const fd = new FormData(); fd.append('file', file);
        const { data } = await http.post('/upload', fd);
        body = { type: file.type.startsWith('video/') ? 'video' : 'image', media: { url: data.file.url, mimeType: data.file.mimeType }, caption, privacy };
      }
      await http.post('/status', body);
      toast.success('Status posted');
      onCreated();
      onClose();
    } catch (e) { toast.error(errMsg(e, 'Could not post status')); }
    setBusy(false);
  }

  const ready = mode === 'text' ? text.trim().length > 0 : !!file;
  return (
    <Modal open={open} onClose={onClose} title="New status" z="z-[60]">
      <div className="p-4">
        <div className="mb-3 flex gap-2">
          {[['text', <Type key="t" size={16} />, 'Text'], ['media', <ImageIcon key="m" size={16} />, 'Photo / video']].map(([k, icon, label]) => (
            <button key={k} onClick={() => setMode(k)} className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium ${mode === k ? 'bg-wa text-white' : 'bg-slate-100 dark:bg-navy'}`}>{icon}{label}</button>
          ))}
        </div>
        {mode === 'text' ? (
          <>
            <div className="flex h-56 items-center justify-center rounded-2xl p-4" style={{ background: bg }}>
              <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={700} placeholder="Type a status" className="h-full w-full bg-transparent text-center text-xl font-semibold text-white outline-none placeholder:text-white/60" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">{BACKGROUNDS.map((c) => <button key={c} onClick={() => setBg(c)} className={`h-8 w-8 rounded-full border-2 ${bg === c ? 'border-slate-900 dark:border-white' : 'border-transparent'}`} style={{ background: c }} aria-label={`Background ${c}`} />)}</div>
          </>
        ) : (
          <>
            <button onClick={() => fileRef.current.click()} className="flex h-56 w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-600">
              {file ? (file.type.startsWith('video/') ? <video src={url} className="h-full w-full object-contain" controls /> : /* eslint-disable-next-line @next/next/no-img-element */ <img src={url} alt="" className="h-full w-full object-contain" />) : <span className="text-sm text-slate-500">Tap to choose a photo or video</span>}
            </button>
            <input ref={fileRef} type="file" hidden accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/quicktime" onChange={(e) => { setFile(e.target.files?.[0] || null); e.target.value = ''; }} />
            <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={300} placeholder="Add a caption" className="mt-3 w-full rounded-xl bg-slate-100 px-4 py-2.5 text-sm outline-none dark:bg-navy" />
          </>
        )}
        <label className="mt-4 block text-sm"><span className="mb-1 block text-slate-500">Who can see this status?</span>
          <select value={privacy} onChange={(e) => setPrivacy(e.target.value)} className="w-full rounded-xl bg-slate-100 px-3 py-2.5 outline-none dark:bg-navy">
            <option value="everyone">Everyone</option><option value="contacts">My contacts</option><option value="nobody">Only me</option>
          </select>
        </label>
        <button disabled={!ready || busy} onClick={post} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-wa py-3 font-semibold text-white disabled:opacity-50">{busy ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />} Post status</button>
        <p className="mt-2 text-center text-xs text-slate-500">Statuses disappear automatically after 24 hours.</p>
      </div>
    </Modal>
  );
}

/* ---------------- panel ---------------- */
export default function StatusPanel() {
  const { user } = useAuth();
  const [feed, setFeed] = useState({ mine: null, others: [] });
  const [loading, setLoading] = useState(true);
  const [viewing, setViewing] = useState(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => http.get('/status').then((r) => setFeed(r.data)).catch(() => {}).finally(() => setLoading(false)), []);
  useEffect(() => { load(); }, [load]);

  const closeViewer = useCallback(() => { setViewing(null); load(); }, [load]);

  return (
    <div className="flex h-full flex-col">
      <div className="px-4 py-3"><h2 className="text-lg font-semibold">Status</h2></div>
      <div className="flex-1 overflow-y-auto">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => (feed.mine ? setViewing({ group: feed.mine, own: true }) : setCreating(true))} className="relative">
            <Avatar src={user.avatar} name={user.name} size={52} ring={feed.mine ? ring(false) : ''} />
            {!feed.mine && <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-wa text-white ring-2 ring-white dark:ring-navy"><Plus size={14} /></span>}
          </button>
          <button onClick={() => (feed.mine ? setViewing({ group: feed.mine, own: true }) : setCreating(true))} className="min-w-0 flex-1 text-left">
            <p className="font-medium">My status</p>
            <p className="text-sm text-slate-500">{feed.mine ? `${feed.mine.statuses.length} update${feed.mine.statuses.length > 1 ? 's' : ''} · ${formatListTime(feed.mine.latest)}` : 'Tap to add status update'}</p>
          </button>
          <button onClick={() => setCreating(true)} className="rounded-full bg-wa p-2.5 text-white shadow" aria-label="Add status"><Plus size={20} /></button>
        </div>

        <p className="px-4 pb-1 pt-3 text-xs font-semibold uppercase text-wa">Recent updates</p>
        {feed.others.map((g) => (
          <motion.button key={g.user._id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} onClick={() => setViewing({ group: g, own: false })} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-700/40">
            <Avatar src={g.user.avatar} name={g.user.name} size={52} ring={ring(g.hasUnviewed)} />
            <div className="min-w-0 flex-1"><p className="truncate font-medium">{g.user.name}</p><p className="text-sm text-slate-500">{formatListTime(g.latest)}</p></div>
          </motion.button>
        ))}
        {!feed.others.length && <p className="p-8 text-center text-sm text-slate-500">{loading ? 'Loading…' : 'No recent updates from your contacts'}</p>}
      </div>

      <AnimatePresence>{viewing && <StatusViewer key={viewing.group.user._id} group={viewing.group} own={viewing.own} onClose={closeViewer} onChanged={load} />}</AnimatePresence>
      <StatusCreator open={creating} onClose={() => setCreating(false)} onCreated={load} defaultPrivacy={user.privacy?.statusDefault} />
    </div>
  );
}
