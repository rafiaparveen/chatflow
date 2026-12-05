'use client';
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowDown, MoreVertical, Info, Loader2, BellOff, Bell, Pin, PinOff, Archive, ArchiveRestore, Eraser, X, Phone, Video } from 'lucide-react';
import { useChat } from '@/context/ChatContext';
import { useAuth } from '@/context/AuthContext';
import Avatar from './Avatar';
import MessageBubble from './MessageBubble';
import Composer from './Composer';
import ContactInfo from './ContactInfo';
import ForwardModal from './ForwardModal';
import CallModal from './CallModal';
import { formatDay, formatLastSeen } from '@/lib/utils';

function TypingDots() {
  return (
    <div className="flex px-2 sm:px-6">
      <div className="my-1 flex items-center gap-1 rounded-xl rounded-tl-sm bg-white px-4 py-3 shadow-sm dark:bg-side">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="h-2 w-2 rounded-full bg-slate-400" animate={{ y: [0, -5, 0] }} transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.15 }} />
        ))}
      </div>
    </div>
  );
}

export default function ChatWindow() {
  const { user } = useAuth();
  const chat = useChat();
  const { activeId, conversations, messages, typing, setActiveId, loadOlder, sendMessage, removeFailed, deleteMessage, toggleStar, conversationAction, clearChat, blockUser } = chat;
  const conv = conversations.find((c) => c._id === activeId);
  const state = messages[activeId] || { items: [] };
  const items = state.items || [];

  const [reply, setReply] = useState(null);
  const [editing, setEditing] = useState(null);
  const [info, setInfo] = useState(false);
  const [menu, setMenu] = useState(false);
  const [forwardMsg, setForwardMsg] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [showDown, setShowDown] = useState(false);
  const [call, setCall] = useState(null);

  useEffect(() => {
    const socket = chat.socketRef?.current;
    if (!socket) return undefined;
    const onInvite = ({ conversationId, fromUserId, type, payload }) => {
      if (type !== 'invite' || conversationId !== activeId) return;
      const caller = conv?.participants?.find((participant) => participant._id === fromUserId);
      setCall({ incoming: { fromUserId, name: caller?.name || 'Unknown caller', payload } });
    };
    socket.on('call:signal', onInvite);
    return () => socket.off('call:signal', onInvite);
  }, [activeId, chat.socketRef, conv]);

  const scrollRef = useRef(null);
  const stickRef = useRef(true);
  const restoreRef = useRef(null);

  const typingIds = Object.entries(typing[activeId] || {}).filter(([id, v]) => v && id !== user._id).map(([id]) => id);
  const someoneTyping = typingIds.length > 0;

  // scroll handling: stay at bottom for new messages, keep position when older ones are prepended
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (restoreRef.current != null) {
      el.scrollTop = el.scrollHeight - restoreRef.current;
      restoreRef.current = null;
    } else if (stickRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [items.length, someoneTyping, state.loaded]);

  useEffect(() => { stickRef.current = true; }, [activeId]);

  function onScroll() {
    const el = scrollRef.current;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    stickRef.current = nearBottom;
    setShowDown(!nearBottom);
  }

  async function older() {
    restoreRef.current = scrollRef.current.scrollHeight - scrollRef.current.scrollTop;
    stickRef.current = false;
    await loadOlder(activeId);
  }

  if (!conv) return null;

  const subtitle = (() => {
    if (conv.isGroup) {
      if (someoneTyping) {
        const names = typingIds.map((id) => conv.participants.find((p) => p._id === id)?.name?.split(' ')[0]).filter(Boolean);
        return `${names.join(', ')} typing…`;
      }
      return conv.participants.map((p) => (p._id === user._id ? 'You' : p.name.split(' ')[0])).join(', ');
    }
    if (someoneTyping) return 'typing…';
    if (conv.blockedMe || conv.blockedByMe) return '';
    return formatLastSeen(conv.other);
  })();

  const actions = {
    onReply: (m) => { setEditing(null); setReply(m); },
    onForward: setForwardMsg,
    onEdit: (m) => { setReply(null); setEditing(m); },
    onDelete: (m, scope) => deleteMessage(m, scope),
    onStar: toggleStar,
    onPreview: setLightbox,
    onRetry: (m) => { removeFailed(conv._id, m.tempId); sendMessage(conv._id, { text: m.text, type: m.type, media: m.media }); },
    onDiscard: (m) => removeFailed(conv._id, m.tempId),
  };

  const menuItem = (icon, label, fn) => (
    <button onClick={() => { setMenu(false); fn(); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700">{icon}{label}</button>
  );
  const canSend = conv.isGroup || (!conv.blockedByMe && !conv.blockedMe);

  return (
    <div className="flex h-full w-full flex-col">
      {/* header */}
      <header className="flex items-center gap-2 bg-[#f0f2f5] px-2 py-2.5 shadow-sm dark:bg-side sm:px-4 safe-top">
        <button onClick={() => setActiveId(null)} className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10 md:hidden" aria-label="Back to chats"><ArrowLeft size={22} /></button>
        <button onClick={() => setInfo(true)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <Avatar src={conv.avatar} name={conv.name} size={42} group={conv.isGroup} online={!conv.isGroup && conv.other?.isOnline} />
          <div className="min-w-0">
            <p className="truncate font-semibold">{conv.name}</p>
            <p className={`truncate text-xs ${someoneTyping ? 'font-medium text-wa' : 'text-slate-500'}`}>{subtitle}</p>
          </div>
        </button>
        {!conv.isGroup && <>
          <button onClick={() => setCall({ kind: 'audio' })} className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10" aria-label="Audio call"><Phone size={20} /></button>
          <button onClick={() => setCall({ kind: 'video' })} className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10" aria-label="Video call"><Video size={21} /></button>
        </>}
        <button onClick={() => setInfo(true)} className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10" aria-label="Info"><Info size={21} /></button>
        <div className="relative">
          <button onClick={() => setMenu((v) => !v)} className="rounded-full p-2 hover:bg-black/5 dark:hover:bg-white/10" aria-label="Menu"><MoreVertical size={21} /></button>
          <AnimatePresence>
            {menu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
                <motion.div initial={{ opacity: 0, scale: 0.95, y: -6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute right-0 top-full z-40 mt-1 w-52 overflow-hidden rounded-xl bg-white py-1 shadow-2xl dark:bg-[#233138]">
                  {menuItem(<Info size={17} />, conv.isGroup ? 'Group info' : 'Contact info', () => setInfo(true))}
                  {menuItem(conv.muted ? <Bell size={17} /> : <BellOff size={17} />, conv.muted ? 'Unmute' : 'Mute notifications', () => conversationAction(conv._id, conv.muted ? 'unmute' : 'mute'))}
                  {menuItem(conv.pinned ? <PinOff size={17} /> : <Pin size={17} />, conv.pinned ? 'Unpin chat' : 'Pin chat', () => conversationAction(conv._id, conv.pinned ? 'unpin' : 'pin'))}
                  {menuItem(conv.archived ? <ArchiveRestore size={17} /> : <Archive size={17} />, conv.archived ? 'Unarchive' : 'Archive chat', () => { conversationAction(conv._id, conv.archived ? 'unarchive' : 'archive'); if (!conv.archived) setActiveId(null); })}
                  {menuItem(<Eraser size={17} />, 'Clear chat', () => { if (confirm('Clear all messages in this chat for you?')) clearChat(conv._id); })}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* messages */}
      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} onScroll={onScroll} className="chat-bg h-full overflow-y-auto py-3">
          {state.hasMore && (
            <div className="mb-2 flex justify-center">
              <button onClick={older} disabled={state.loading} className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-1.5 text-xs font-medium shadow dark:bg-side">
                {state.loading && <Loader2 size={13} className="animate-spin" />} Load older messages
              </button>
            </div>
          )}
          {!state.loaded && state.loading && <div className="flex justify-center p-6"><Loader2 className="animate-spin text-wa" /></div>}
          {state.loaded && !items.length && (
            <p className="mx-auto mt-10 max-w-xs rounded-xl bg-white/90 p-3 text-center text-sm text-slate-600 shadow dark:bg-side dark:text-slate-300">No messages yet. Say hello 👋</p>
          )}
          {items.map((m, i) => {
            const prev = items[i - 1];
            const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
            return (
              <Fragment key={m._id}>
                {newDay && <div className="my-3 flex justify-center"><span className="rounded-lg bg-white/90 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm dark:bg-side dark:text-slate-300">{formatDay(m.createdAt)}</span></div>}
                <MessageBubble m={m} mine={m.sender?._id === user._id} meId={user._id} isGroup={conv.isGroup} participants={conv.participants} actions={actions} />
              </Fragment>
            );
          })}
          {someoneTyping && <TypingDots />}
        </div>
        <AnimatePresence>
          {showDown && (
            <motion.button initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} onClick={() => { scrollRef.current.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }); }} className="absolute bottom-4 right-4 rounded-full bg-white p-2.5 shadow-lg dark:bg-side" aria-label="Scroll to bottom"><ArrowDown size={20} /></motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* composer / blocked states */}
      {canSend ? (
        <Composer conv={conv} reply={reply} onCancelReply={() => setReply(null)} editing={editing} onCancelEdit={() => setEditing(null)} />
      ) : (
        <div className="flex items-center justify-center gap-3 bg-[#f0f2f5] p-4 text-sm text-slate-500 dark:bg-side safe-bottom">
          {conv.blockedByMe ? (
            <>You blocked this contact. <button onClick={() => blockUser(conv.other._id, false)} className="font-semibold text-wa underline">Unblock</button></>
          ) : 'You can no longer send messages to this contact.'}
        </div>
      )}

      <ContactInfo conv={conv} open={info} onClose={() => setInfo(false)} />
      <ForwardModal message={forwardMsg} onClose={() => setForwardMsg(null)} />
      {call && <CallModal conv={conv} me={user} socketRef={chat.socketRef} incoming={call.incoming || null} kind={call.kind || 'audio'} onClose={() => setCall(null)} />}
      <AnimatePresence>
        {lightbox && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4" onClick={() => setLightbox(null)}>
            <button className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white" onClick={() => setLightbox(null)}><X /></button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <motion.img initial={{ scale: 0.9 }} animate={{ scale: 1 }} src={lightbox.media.url} alt="" className="max-h-full max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
