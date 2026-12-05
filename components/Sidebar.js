'use client';
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, CircleDashed, Bell, MoreVertical, MessageSquarePlus, Users, Star, Settings, LogOut, Search, X, WifiOff, Archive } from 'lucide-react';
import { useChat } from '@/context/ChatContext';
import { useAuth } from '@/context/AuthContext';
import http from '@/lib/http';
import Avatar from './Avatar';
import ConversationItem from './ConversationItem';
import StatusPanel from './StatusPanel';
import SettingsPanel from './SettingsPanel';
import NotificationsPanel from './NotificationsPanel';
import NewChatModal from './NewChatModal';
import GroupModal from './GroupModal';
import StarredModal from './StarredModal';
import { cn, formatListTime } from '@/lib/utils';

const FILTERS = [['all', 'All'], ['unread', 'Unread'], ['groups', 'Groups'], ['archived', 'Archived']];

export default function Sidebar({ view, setView }) {
  const { user, logout } = useAuth();
  const { conversations, activeId, openConversation, connected, unreadNotifs } = useChat();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [menu, setMenu] = useState(false);
  const [newChat, setNewChat] = useState(false);
  const [newGroup, setNewGroup] = useState(false);
  const [starred, setStarred] = useState(false);
  const [results, setResults] = useState([]);

  // global message search
  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); return undefined; }
    const t = setTimeout(() => http.get('/messages/search', { params: { q: query.trim() } }).then((r) => setResults(r.data.results)).catch(() => {}), 350);
    return () => clearTimeout(t);
  }, [query]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return conversations
      .filter((c) => (filter === 'archived' ? c.archived : !c.archived))
      .filter((c) => (filter === 'unread' ? c.unread > 0 : filter === 'groups' ? c.isGroup : true))
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.lastActivity) - new Date(a.lastActivity));
  }, [conversations, query, filter]);

  const archivedCount = conversations.filter((c) => c.archived).length;
  const open = (id) => { openConversation(id); setView('chats'); };

  const tab = (v, icon, label, badge) => (
    <button onClick={() => setView(v)} aria-label={label} title={label} className={cn('relative rounded-full p-2.5 transition hover:bg-black/5 dark:hover:bg-white/10', view === v && 'bg-wa/15 text-wa')}>
      {icon}
      {badge > 0 && <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-wa px-1 text-[10px] font-bold text-white">{badge > 9 ? '9+' : badge}</span>}
    </button>
  );
  const menuItem = (icon, label, fn) => (
    <button onClick={() => { setMenu(false); fn(); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700">{icon}{label}</button>
  );
  const unreadChats = conversations.filter((c) => c.unread > 0 && !c.archived).length;

  return (
    <div className="flex h-full w-full flex-col bg-white dark:bg-navy">
      <header className="flex items-center gap-1 bg-[#f0f2f5] px-3 py-2.5 dark:bg-side safe-top">
        <button onClick={() => setView('settings')} aria-label="Profile and settings"><Avatar src={user.avatar} name={user.name} size={40} /></button>
        <span className="ml-2 flex-1 text-lg font-bold tracking-tight text-wa">ChatFlow</span>
        {tab('chats', <MessageCircle size={21} />, 'Chats', unreadChats)}
        {tab('status', <CircleDashed size={21} />, 'Status')}
        {tab('notifications', <Bell size={21} />, 'Notifications', unreadNotifs)}
        <div className="relative">
          <button onClick={() => setMenu((v) => !v)} className="rounded-full p-2.5 hover:bg-black/5 dark:hover:bg-white/10" aria-label="Menu"><MoreVertical size={21} /></button>
          <AnimatePresence>
            {menu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
                <motion.div initial={{ opacity: 0, scale: 0.95, y: -6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute right-0 top-full z-40 mt-1 w-52 overflow-hidden rounded-xl bg-white py-1 shadow-2xl dark:bg-[#233138]">
                  {menuItem(<MessageSquarePlus size={17} />, 'New chat', () => setNewChat(true))}
                  {menuItem(<Users size={17} />, 'New group', () => setNewGroup(true))}
                  {menuItem(<Star size={17} />, 'Starred messages', () => setStarred(true))}
                  {menuItem(<Archive size={17} />, 'Archived chats', () => { setView('chats'); setFilter('archived'); })}
                  {menuItem(<Settings size={17} />, 'Settings', () => setView('settings'))}
                  {menuItem(<LogOut size={17} />, 'Log out', logout)}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </header>

      {!connected && (
        <div className="flex items-center justify-center gap-2 bg-amber-100 px-3 py-1.5 text-xs font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"><WifiOff size={13} /> Connecting… messages will sync when you are back online</div>
      )}

      <div className="relative min-h-0 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={view} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 14 }} transition={{ duration: 0.15 }} className="absolute inset-0">
            {view === 'status' && <StatusPanel />}
            {view === 'settings' && <SettingsPanel />}
            {view === 'notifications' && <NotificationsPanel onOpened={() => setView('chats')} />}
            {view === 'chats' && (
              <div className="flex h-full flex-col">
                <div className="space-y-2 px-3 pb-1 pt-3">
                  <div className="flex items-center gap-2 rounded-xl bg-[#f0f2f5] px-3 py-2 dark:bg-side">
                    <Search size={17} className="text-slate-400" />
                    <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search chats or messages" className="w-full bg-transparent text-sm outline-none" />
                    {query && <button onClick={() => setQuery('')}><X size={16} className="text-slate-400" /></button>}
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {FILTERS.map(([k, l]) => (
                      <button key={k} onClick={() => setFilter(k)} className={cn('shrink-0 rounded-full px-3.5 py-1 text-xs font-medium transition', filter === k ? 'bg-wa/20 text-wa' : 'bg-[#f0f2f5] text-slate-500 dark:bg-side')}>
                        {l}{k === 'unread' && unreadChats ? ` ${unreadChats}` : ''}{k === 'archived' && archivedCount ? ` ${archivedCount}` : ''}
                      </button>
                    ))}
                  </div>
                </div>
                <ul className="flex-1 overflow-y-auto">
                  {list.map((c) => <ConversationItem key={c._id} conv={c} active={c._id === activeId} onOpen={open} />)}
                  {!list.length && (
                    <div className="p-10 text-center text-sm text-slate-500">
                      {conversations.length === 0 ? (
                        <><MessageCircle className="mx-auto mb-3 text-wa" size={40} />No chats yet.<br /><button onClick={() => setNewChat(true)} className="mt-3 rounded-full bg-wa px-5 py-2 font-semibold text-white">Start a chat</button></>
                      ) : 'No chats match.'}
                    </div>
                  )}
                  {results.length > 0 && (
                    <>
                      <p className="px-4 pb-1 pt-4 text-xs font-semibold uppercase text-wa">Messages</p>
                      {results.map((r) => {
                        const c = conversations.find((x) => x._id === r.conversation);
                        return (
                          <button key={r._id} onClick={() => open(r.conversation)} className="flex w-full flex-col px-4 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-slate-700/40">
                            <span className="flex justify-between text-xs text-slate-500"><b className="truncate text-slate-700 dark:text-slate-200">{c?.name || 'Chat'}</b><span>{formatListTime(r.createdAt)}</span></span>
                            <span className="truncate text-sm text-slate-500">{r.sender?.name?.split(' ')[0]}: {r.text}</span>
                          </button>
                        );
                      })}
                    </>
                  )}
                </ul>
                <button onClick={() => setNewChat(true)} aria-label="New chat" className="absolute bottom-5 right-5 rounded-2xl bg-wa p-4 text-white shadow-xl shadow-wa/40 transition hover:scale-105 active:scale-95"><MessageSquarePlus size={24} /></button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <NewChatModal open={newChat} onClose={() => setNewChat(false)} onOpened={() => setView('chats')} />
      <GroupModal open={newGroup} onClose={() => setNewGroup(false)} onCreated={() => setView('chats')} />
      <StarredModal open={starred} onClose={() => setStarred(false)} onOpened={() => setView('chats')} />
    </div>
  );
}
