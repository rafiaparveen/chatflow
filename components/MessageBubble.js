'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, Forward, Star, FileText, Download, Reply, Pencil, Trash2, Copy, Ban, Mic, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import Ticks from './Ticks';
import { cn, formatTime, fileSize } from '@/lib/utils';

const linkify = (text) =>
  text.split(/(https?:\/\/[^\s]+)/g).map((p, i) =>
    /^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noopener noreferrer" className="text-sky-500 underline break-all">{p}</a> : <span key={i}>{p}</span>
  );

export default function MessageBubble({ m, mine, meId, isGroup, participants, actions }) {
  const [menu, setMenu] = useState(false);
  const { onReply, onForward, onEdit, onDelete, onStar, onPreview, onRetry, onDiscard } = actions;

  if (m.type === 'system') {
    return <div className="my-2 flex justify-center"><span className="max-w-[85%] rounded-lg bg-white/90 px-3 py-1 text-center text-xs text-slate-600 shadow-sm dark:bg-side/90 dark:text-slate-300">{m.text}</span></div>;
  }

  const item = (icon, label, fn, danger) => (
    <button key={label} onClick={() => { setMenu(false); fn(); }} className={cn('flex w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700', danger && 'text-red-500')}>{icon}{label}</button>
  );
  const failed = m.status === 'failed';

  return (
    <motion.div initial={{ opacity: 0, y: 10, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.18 }} className={cn('group flex px-2 sm:px-6', mine ? 'justify-end' : 'justify-start')}>
      <div className={cn('relative my-0.5 max-w-[85%] rounded-xl px-2.5 py-1.5 shadow-sm sm:max-w-[65%]', mine ? 'rounded-tr-sm bg-wa-light dark:bg-[#005c4b]' : 'rounded-tl-sm bg-white dark:bg-side')}>
        {!m.deleted && !m.tempId && (
          <button onClick={() => setMenu((v) => !v)} aria-label="Message options" className="absolute right-1 top-1 z-10 rounded-full bg-inherit p-0.5 opacity-0 transition group-hover:opacity-100 focus:opacity-100 max-md:opacity-70"><ChevronDown size={18} className="text-slate-500" /></button>
        )}
        {menu && (
          <>
            <div className="fixed inset-0 z-20" onClick={() => setMenu(false)} />
            <div className={cn('absolute top-7 z-30 w-48 overflow-hidden rounded-xl bg-white py-1 text-slate-800 shadow-2xl dark:bg-[#233138] dark:text-slate-100', mine ? 'right-0' : 'left-0')}>
              {item(<Reply size={16} />, 'Reply', () => onReply(m))}
              {m.text && item(<Copy size={16} />, 'Copy', () => { navigator.clipboard?.writeText(m.text); toast.success('Copied'); })}
              {item(<Forward size={16} />, 'Forward', () => onForward(m))}
              {item(<Star size={16} />, m.starred ? 'Unstar' : 'Star', () => onStar(m))}
              {mine && m.type === 'text' && item(<Pencil size={16} />, 'Edit', () => onEdit(m))}
              {item(<Trash2 size={16} />, 'Delete for me', () => onDelete(m, 'me'), true)}
              {mine && item(<Trash2 size={16} />, 'Delete for everyone', () => onDelete(m, 'everyone'), true)}
            </div>
          </>
        )}

        {isGroup && !mine && <p className="mb-0.5 text-xs font-semibold text-wa">{m.sender?.name}</p>}
        {m.forwarded && !m.deleted && <p className="mb-0.5 flex items-center gap-1 text-[11px] italic text-slate-500"><Forward size={11} /> Forwarded</p>}
        {m.replyTo && !m.deleted && (
          <div className="mb-1 rounded-lg border-l-4 border-wa bg-black/5 px-2 py-1 text-xs dark:bg-black/20">
            <p className="font-semibold text-wa">{m.replyTo.sender?.name}</p>
            <p className="line-clamp-2 text-slate-600 dark:text-slate-300">{m.replyTo.deleted ? 'This message was deleted' : m.replyTo.text || (m.replyTo.type !== 'text' ? `📎 ${m.replyTo.type}` : '')}</p>
          </div>
        )}

        {m.deleted ? (
          <p className="flex items-center gap-1.5 pr-14 text-sm italic text-slate-500"><Ban size={14} /> This message was deleted</p>
        ) : (
          <>
            {m.type === 'image' && m.media && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.media.url} alt={m.media.name || 'image'} onClick={() => onPreview(m)} className="mb-1 max-h-72 w-full cursor-zoom-in rounded-lg object-cover" loading="lazy" />
            )}
            {m.type === 'video' && m.media && <video src={m.media.url} controls preload="metadata" className="mb-1 max-h-72 w-full rounded-lg bg-black" />}
            {(m.type === 'audio' || m.type === 'voice') && m.media && (
              <div className="flex min-w-[220px] items-center gap-2 pr-2">
                {m.type === 'voice' && <Mic size={18} className="shrink-0 text-wa" />}
                <audio src={m.media.url} controls preload="metadata" className="h-10 w-full max-w-[260px]" />
              </div>
            )}
            {m.type === 'document' && m.media && (
              <a href={m.media.url} target="_blank" rel="noopener noreferrer" download={m.media.name} className="mb-1 flex items-center gap-3 rounded-lg bg-black/5 p-3 dark:bg-black/20">
                <FileText size={30} className="shrink-0 text-wa" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{m.media.name}</p><p className="text-xs text-slate-500">{fileSize(m.media.size)}</p></div>
                <Download size={18} className="text-slate-500" />
              </a>
            )}
            {m.text && <p className="whitespace-pre-wrap break-words pr-16 text-[14.5px] leading-snug">{linkify(m.text)}</p>}
          </>
        )}

        <span className="float-right -mb-0.5 ml-2 mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
          {m.starred && <Star size={11} className="fill-amber-400 text-amber-400" />}
          {m.edited && !m.deleted && <span>edited</span>}
          {formatTime(m.createdAt)}
          {mine && !m.deleted && <Ticks m={m} participants={participants} meId={meId} />}
        </span>
        {failed && (
          <div className="clear-both flex items-center gap-3 pt-1 text-xs text-red-500">
            Not sent
            <button onClick={() => onRetry(m)} className="flex items-center gap-1 font-semibold underline"><RotateCcw size={12} /> Retry</button>
            <button onClick={() => onDiscard(m)} className="font-semibold underline">Discard</button>
          </div>
        )}
      </div>
    </motion.div>
  );
}
