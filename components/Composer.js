'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Smile, Paperclip, Send, Mic, X, Image as ImageIcon, FileText, Music, Trash2, Pencil, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import http, { errMsg } from '@/lib/http';
import { useChat } from '@/context/ChatContext';
import EmojiPicker from './EmojiPicker';
import Modal from './Modal';
import { fileSize } from '@/lib/utils';

export default function Composer({ conv, reply, onCancelReply, editing, onCancelEdit }) {
  const { sendMessage, editMessage, sendTyping } = useChat();
  const [text, setText] = useState('');
  const [emoji, setEmoji] = useState(false);
  const [attach, setAttach] = useState(false);
  const [pending, setPending] = useState([]);
  const [caption, setCaption] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const taRef = useRef(null);
  const stopTypingTimer = useRef(null);
  const recRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const cancelRef = useRef(false);
  const secondsRef = useRef(0);
  const mediaInput = useRef(null);
  const docInput = useRef(null);
  const audioInput = useRef(null);

  useEffect(() => { if (editing) { setText(editing.text); taRef.current?.focus(); } }, [editing]);
  useEffect(() => { if (reply) taRef.current?.focus(); }, [reply]);
  useEffect(() => () => { clearInterval(timerRef.current); }, []);

  const resize = () => { const t = taRef.current; if (t) { t.style.height = 'auto'; t.style.height = `${Math.min(t.scrollHeight, 130)}px`; } };

  function onChange(e) {
    setText(e.target.value);
    resize();
    sendTyping(conv._id, true);
    clearTimeout(stopTypingTimer.current);
    stopTypingTimer.current = setTimeout(() => sendTyping(conv._id, false), 2000);
  }

  async function submit() {
    const t = text.trim();
    if (!t) return;
    clearTimeout(stopTypingTimer.current);
    sendTyping(conv._id, false);
    if (editing) { await editMessage(editing._id, t); onCancelEdit(); }
    else { sendMessage(conv._id, { text: t, reply }); onCancelReply(); }
    setText('');
    requestAnimationFrame(resize);
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(min-width: 768px)').matches) { e.preventDefault(); submit(); }
  }

  /* ----- attachments ----- */
  function pickFiles(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const big = files.find((f) => f.size > 25 * 1024 * 1024);
    if (big) return toast.error(`${big.name} is larger than 25 MB`);
    setPending(files.map((file) => ({ file, url: URL.createObjectURL(file) })));
    setCaption('');
    setAttach(false);
  }
  const closePending = () => { pending.forEach((p) => URL.revokeObjectURL(p.url)); setPending([]); };

  async function upload(file, extra = {}) {
    const fd = new FormData();
    fd.append('file', file);
    if (extra.voice) fd.append('voice', 'true');
    const { data } = await http.post('/upload', fd);
    return data.file;
  }

  async function sendPending() {
    setSending(true);
    try {
      let i = 0;
      for (const p of pending) {
        const f = await upload(p.file);
        await sendMessage(conv._id, {
          type: f.type, text: i === 0 ? caption.trim() : '', reply: i === 0 ? reply : null,
          media: { url: f.url, name: f.name, size: f.size, mimeType: f.mimeType },
        });
        i += 1;
      }
      onCancelReply();
      closePending();
    } catch (e) { toast.error(errMsg(e, 'Upload failed')); }
    setSending(false);
  }

  /* ----- voice messages ----- */
  async function startRec() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return toast.error('Voice recording is not supported in this browser');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      cancelRef.current = false;
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (cancelRef.current || !chunksRef.current.length) return;
        const type = (rec.mimeType || 'audio/webm').split(';')[0];
        const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
        const file = new File([new Blob(chunksRef.current, { type })], `voice-${Date.now()}.${ext}`, { type });
        try {
          const f = await upload(file, { voice: true });
          await sendMessage(conv._id, { type: 'voice', media: { url: f.url, name: f.name, size: f.size, mimeType: f.mimeType, duration: secondsRef.current }, reply });
          onCancelReply();
        } catch (e) { toast.error(errMsg(e, 'Voice message failed')); }
      };
      rec.start();
      recRef.current = rec;
      secondsRef.current = 0;
      setSeconds(0);
      setRecording(true);
      timerRef.current = setInterval(() => { secondsRef.current += 1; setSeconds(secondsRef.current); }, 1000);
    } catch { toast.error('Microphone permission denied'); }
  }
  function stopRec(send) {
    cancelRef.current = !send;
    clearInterval(timerRef.current);
    setRecording(false);
    if (recRef.current?.state !== 'inactive') recRef.current?.stop();
  }

  const mmss = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  const AttachItem = ({ icon, label, color, onClick }) => (
    <button onClick={onClick} className="flex items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700">
      <span className={`flex h-9 w-9 items-center justify-center rounded-full text-white ${color}`}>{icon}</span>{label}
    </button>
  );

  return (
    <div className="relative bg-[#f0f2f5] px-2 py-2 dark:bg-side sm:px-4 safe-bottom">
      <AnimatePresence>
        {(reply || editing) && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mb-2 flex items-center gap-3 rounded-xl border-l-4 border-wa bg-white p-2 pl-3 dark:bg-navy">
              <div className="min-w-0 flex-1 text-sm">
                <p className="flex items-center gap-1 font-semibold text-wa">{editing ? <><Pencil size={13} /> Editing message</> : reply.sender?.name}</p>
                <p className="truncate text-slate-500">{(editing || reply).text || `📎 ${(reply || editing).type}`}</p>
              </div>
              <button onClick={() => { onCancelReply(); onCancelEdit(); if (editing) setText(''); }} className="rounded-full p-1 hover:bg-slate-100 dark:hover:bg-slate-700"><X size={18} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {recording ? (
        <div className="flex items-center gap-3">
          <button onClick={() => stopRec(false)} className="rounded-full p-2.5 text-red-500 hover:bg-red-500/10" aria-label="Cancel recording"><Trash2 size={22} /></button>
          <div className="flex flex-1 items-center gap-3 rounded-full bg-white px-4 py-3 dark:bg-navy">
            <motion.span className="h-3 w-3 rounded-full bg-red-500" animate={{ opacity: [1, 0.2, 1] }} transition={{ duration: 1, repeat: Infinity }} />
            <span className="font-mono text-sm">{mmss}</span><span className="text-sm text-slate-500">Recording…</span>
          </div>
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => stopRec(true)} className="rounded-full bg-wa p-3 text-white" aria-label="Send voice message"><Send size={20} /></motion.button>
        </div>
      ) : (
        <div className="flex items-end gap-1.5 sm:gap-2">
          <div className="relative">
            <button onClick={() => { setEmoji((v) => !v); setAttach(false); }} className="rounded-full p-2.5 text-slate-500 transition hover:bg-black/5 dark:hover:bg-white/10" aria-label="Emoji"><Smile size={24} /></button>
            <AnimatePresence>{emoji && <EmojiPicker onPick={(e) => { setText((t) => t + e); taRef.current?.focus(); }} />}</AnimatePresence>
          </div>
          <div className="relative">
            <button onClick={() => { setAttach((v) => !v); setEmoji(false); }} className="rounded-full p-2.5 text-slate-500 transition hover:bg-black/5 dark:hover:bg-white/10" aria-label="Attach"><Paperclip size={22} /></button>
            <AnimatePresence>
              {attach && (
                <>
                  <div className="fixed inset-0 z-20" onClick={() => setAttach(false)} />
                  <motion.div initial={{ opacity: 0, y: 10, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }} className="absolute bottom-full left-0 z-30 mb-2 flex w-48 flex-col overflow-hidden rounded-2xl bg-white py-1 shadow-2xl dark:bg-[#233138]">
                    <AttachItem icon={<ImageIcon size={18} />} label="Photos & videos" color="bg-violet-500" onClick={() => mediaInput.current.click()} />
                    <AttachItem icon={<FileText size={18} />} label="Document" color="bg-indigo-500" onClick={() => docInput.current.click()} />
                    <AttachItem icon={<Music size={18} />} label="Audio" color="bg-orange-500" onClick={() => audioInput.current.click()} />
                  </motion.div>
                </>
              )}
            </AnimatePresence>
            <input ref={mediaInput} type="file" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm,video/quicktime" multiple hidden onChange={pickFiles} />
            <input ref={docInput} type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip" multiple hidden onChange={pickFiles} />
            <input ref={audioInput} type="file" accept="audio/*" hidden onChange={pickFiles} />
          </div>
          <textarea ref={taRef} rows={1} value={text} onChange={onChange} onKeyDown={onKeyDown} onFocus={() => { setEmoji(false); setAttach(false); }} maxLength={5000} placeholder="Type a message" className="max-h-32 min-h-[44px] flex-1 rounded-3xl bg-white px-4 py-3 text-[15px] outline-none dark:bg-navy" />
          {text.trim() ? (
            <motion.button initial={{ scale: 0.6 }} animate={{ scale: 1 }} whileTap={{ scale: 0.9 }} onClick={submit} className="rounded-full bg-wa p-3 text-white shadow-md" aria-label="Send"><Send size={20} /></motion.button>
          ) : (
            <motion.button whileTap={{ scale: 0.9 }} onClick={startRec} disabled={!!editing} className="rounded-full bg-wa p-3 text-white shadow-md disabled:opacity-40" aria-label="Record voice message"><Mic size={20} /></motion.button>
          )}
        </div>
      )}

      <Modal open={pending.length > 0} onClose={sending ? undefined : closePending} title={`Send ${pending.length > 1 ? `${pending.length} files` : 'file'}`} width="max-w-lg" z="z-[60]">
        <div className="max-h-[55dvh] space-y-3 overflow-y-auto p-4">
          {pending.map((p, i) => (
            <div key={i} className="overflow-hidden rounded-xl bg-slate-100 dark:bg-navy">
              {p.file.type.startsWith('image/') && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.url} alt="" className="max-h-72 w-full object-contain" />}
              {p.file.type.startsWith('video/') && <video src={p.url} controls className="max-h-72 w-full bg-black" />}
              {p.file.type.startsWith('audio/') && <audio src={p.url} controls className="w-full" />}
              {!/^(image|video|audio)\//.test(p.file.type) && <div className="flex items-center gap-3 p-4"><FileText size={32} className="text-wa" /><span className="truncate text-sm font-medium">{p.file.name}</span></div>}
              <p className="truncate px-3 py-1.5 text-xs text-slate-500">{p.file.name} · {fileSize(p.file.size)}</p>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-700">
          <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Add a caption…" maxLength={300} className="flex-1 rounded-full bg-slate-100 px-4 py-2.5 text-sm outline-none dark:bg-navy" />
          <button disabled={sending} onClick={sendPending} className="flex items-center gap-2 rounded-full bg-wa px-5 py-2.5 font-semibold text-white disabled:opacity-60">{sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />} Send</button>
        </div>
      </Modal>
    </div>
  );
}
