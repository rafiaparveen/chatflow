'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import http, { errMsg } from '@/lib/http';
import { useAuth } from './AuthContext';
import { messagePreview, playBeep } from '@/lib/utils';

const ChatContext = createContext(null);
export const useChat = () => useContext(ChatContext);

const byTime = (a, b) => new Date(a.createdAt) - new Date(b.createdAt);
const uniq = (arr) => [...new Set(arr)];

// merge the newest page from the server with what we already have (used on first load and after reconnect)
function mergeLatest(cur, latest) {
  const first = latest[0] ? new Date(latest[0].createdAt) : null;
  const older = cur.filter((m) => !m.tempId && (!first || new Date(m.createdAt) < first));
  const temps = cur.filter((m) => m.tempId);
  return [...older, ...latest, ...temps];
}

export function ChatProvider({ children }) {
  const { user, updateUserLocal } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState({}); // conversationId -> { items, hasMore, loading, loaded }
  const [activeId, setActiveId] = useState(null);
  const [typing, setTyping] = useState({}); // conversationId -> { userId: true }
  const [connected, setConnected] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [notifTick, setNotifTick] = useState(0);

  const socketRef = useRef(null);
  const activeRef = useRef(null);
  const convsRef = useRef([]);
  const userRef = useRef(user);
  const typingTimers = useRef({});
  const lastTypingSent = useRef({});
  activeRef.current = activeId;
  convsRef.current = conversations;
  userRef.current = user;

  /* ---------- conversations ---------- */
  const upsertConversation = useCallback((conv) => {
    setConversations((prev) =>
      prev.some((c) => c._id === conv._id)
        ? prev.map((c) => (c._id === conv._id ? { ...c, ...conv, local: !!conv.local } : c))
        : [{ ...conv, local: !!conv.local }, ...prev]
    );
  }, []);

  const patchConv = useCallback((id, patch) => {
    setConversations((prev) => prev.map((c) => (c._id === id ? { ...c, ...(typeof patch === 'function' ? patch(c) : patch) } : c)));
  }, []);

  const loadConversations = useCallback(async () => {
    const { data } = await http.get('/conversations');
    setConversations((prev) => {
      const ids = new Set(data.conversations.map((c) => c._id));
      const keep = prev.filter((c) => c.local && !ids.has(c._id)); // chats opened but not yet used
      return [...data.conversations, ...keep];
    });
  }, []);

  const refreshConversation = useCallback(async (id) => {
    try {
      const { data } = await http.get(`/conversations/${id}`);
      upsertConversation(data.conversation);
    } catch {}
  }, [upsertConversation]);

  /* ---------- messages ---------- */
  const addMessage = useCallback((convId, msg) => {
    setMessages((m) => {
      const cur = m[convId];
      if (!cur) return m;
      const items = cur.items.filter((x) => x._id !== msg._id && (!msg.clientId || x.tempId !== msg.clientId));
      items.push(msg);
      items.sort(byTime);
      return { ...m, [convId]: { ...cur, items } };
    });
  }, []);

  const replaceMessage = useCallback((convId, msg) => {
    setMessages((m) => {
      const cur = m[convId];
      if (!cur) return m;
      return { ...m, [convId]: { ...cur, items: cur.items.map((x) => (x._id === msg._id ? { ...x, ...msg } : x)) } };
    });
    patchConv(convId, (c) => (c.lastMessage?._id === msg._id ? { lastMessage: { ...c.lastMessage, ...msg } } : {}));
  }, [patchConv]);

  const loadMessages = useCallback(async (id, { before } = {}) => {
    setMessages((m) => ({ ...m, [id]: { items: [], hasMore: false, ...(m[id] || {}), loading: true } }));
    try {
      const { data } = await http.get(`/conversations/${id}/messages`, { params: { before, limit: 30 } });
      setMessages((m) => {
        const cur = m[id]?.items || [];
        const items = before ? [...data.messages, ...cur] : mergeLatest(cur, data.messages);
        const hasMore = before || !m[id]?.loaded ? data.hasMore : m[id].hasMore;
        return { ...m, [id]: { items, hasMore, loading: false, loaded: true } };
      });
    } catch (e) {
      setMessages((m) => ({ ...m, [id]: { ...(m[id] || { items: [] }), loading: false } }));
      toast.error(errMsg(e, 'Could not load messages'));
    }
  }, []);

  const markRead = useCallback((id) => {
    const c = convsRef.current.find((x) => x._id === id);
    if (c?.unread) patchConv(id, { unread: 0 });
    http.post(`/conversations/${id}/read`).catch(() => {});
  }, [patchConv]);

  const openConversation = useCallback((id) => {
    setActiveId(id);
    setMessages((m) => {
      if (!m[id]?.loaded) loadMessages(id);
      return m;
    });
    markRead(id);
  }, [loadMessages, markRead]);

  const startChat = useCallback(async (userId) => {
    const { data } = await http.post('/conversations', { userId });
    const c = data.conversation;
    upsertConversation({ ...c, local: !c.lastMessage });
    openConversation(c._id);
    return c;
  }, [upsertConversation, openConversation]);

  const sendMessage = useCallback(async (convId, { text = '', type = 'text', media = null, reply = null }) => {
    const me = userRef.current;
    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const temp = {
      _id: tempId, tempId, conversation: convId, sender: { _id: me._id, name: me.name, avatar: me.avatar },
      type, text, media, deleted: false, forwarded: false, edited: false, starred: false, deliveredTo: [], readBy: [],
      replyTo: reply ? { _id: reply._id, text: reply.text, type: reply.type, deleted: reply.deleted, sender: reply.sender } : null,
      createdAt: new Date().toISOString(), status: 'pending',
    };
    setMessages((m) => {
      const cur = m[convId] || { items: [], hasMore: false, loaded: false };
      return { ...m, [convId]: { ...cur, items: [...cur.items, temp] } };
    });
    try {
      const { data } = await http.post(`/conversations/${convId}/messages`, { text, type, media, replyTo: reply?._id, clientId: tempId });
      addMessage(convId, data.message);
      patchConv(convId, { lastMessage: data.message, lastActivity: data.message.createdAt, local: false, archived: false });
    } catch (e) {
      setMessages((m) => {
        const cur = m[convId];
        if (!cur) return m;
        return { ...m, [convId]: { ...cur, items: cur.items.map((x) => (x.tempId === tempId ? { ...x, status: 'failed' } : x)) } };
      });
      toast.error(errMsg(e, 'Message not sent'));
    }
  }, [addMessage, patchConv]);

  const removeFailed = useCallback((convId, tempId) => {
    setMessages((m) => ({ ...m, [convId]: { ...m[convId], items: m[convId].items.filter((x) => x.tempId !== tempId) } }));
  }, []);

  const editMessage = useCallback(async (id, text) => {
    try {
      const { data } = await http.patch(`/messages/${id}`, { text });
      replaceMessage(data.message.conversation, data.message);
    } catch (e) { toast.error(errMsg(e, 'Could not edit message')); }
  }, [replaceMessage]);

  const deleteMessage = useCallback(async (msg, scope) => {
    try {
      const { data } = await http.delete(`/messages/${msg._id}`, { params: { scope } });
      if (scope === 'everyone') replaceMessage(msg.conversation, data.message);
      else {
        setMessages((m) => ({ ...m, [msg.conversation]: { ...m[msg.conversation], items: m[msg.conversation].items.filter((x) => x._id !== msg._id) } }));
        refreshConversation(msg.conversation);
      }
    } catch (e) { toast.error(errMsg(e, 'Could not delete message')); }
  }, [replaceMessage, refreshConversation]);

  const toggleStar = useCallback(async (msg) => {
    try {
      const { data } = await http.post(`/messages/${msg._id}/star`);
      replaceMessage(msg.conversation, { _id: msg._id, starred: data.starred });
      toast.success(data.starred ? 'Message starred' : 'Star removed');
    } catch (e) { toast.error(errMsg(e)); }
  }, [replaceMessage]);

  const forwardMessage = useCallback(async (msgId, conversationIds) => {
    const { data } = await http.post(`/messages/${msgId}/forward`, { conversationIds });
    return data.forwarded;
  }, []);

  const conversationAction = useCallback(async (id, action) => {
    try {
      const { data } = await http.patch(`/conversations/${id}`, { action });
      upsertConversation(data.conversation);
    } catch (e) { toast.error(errMsg(e)); }
  }, [upsertConversation]);

  const clearChat = useCallback(async (id) => {
    try {
      await http.delete(`/conversations/${id}`);
      setMessages((m) => ({ ...m, [id]: { items: [], hasMore: false, loaded: true } }));
      patchConv(id, { lastMessage: null, unread: 0 });
      toast.success('Chat cleared');
    } catch (e) { toast.error(errMsg(e)); }
  }, [patchConv]);

  const blockUser = useCallback(async (userId, block) => {
    try {
      const { data } = await http.post('/users/block', { userId, block });
      updateUserLocal({ blocked: data.blocked });
      await loadConversations();
      toast.success(block ? 'User blocked' : 'User unblocked');
    } catch (e) { toast.error(errMsg(e)); }
  }, [updateUserLocal, loadConversations]);

  const sendTyping = useCallback((convId, isTyping) => {
    const now = Date.now();
    if (isTyping && now - (lastTypingSent.current[convId] || 0) < 2000) return; // throttle
    lastTypingSent.current[convId] = isTyping ? now : 0;
    socketRef.current?.emit('typing', { conversationId: convId, isTyping });
  }, []);

  const loadNotifCount = useCallback(async () => {
    try { const { data } = await http.get('/notifications'); setUnreadNotifs(data.unread); } catch {}
  }, []);

  /* ---------- socket ---------- */
  useEffect(() => {
    if (!user) return undefined;
    const socket = io({ withCredentials: true, reconnectionAttempts: Infinity, reconnectionDelayMax: 5000 });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      // (re)connect: fetch anything we missed while offline
      loadConversations().catch(() => {});
      const a = activeRef.current;
      if (a) loadMessages(a);
    });
    socket.on('disconnect', () => setConnected(false));

    socket.on('message:new', ({ conversationId, message }) => {
      const me = userRef.current;
      const mine = message.sender?._id === me._id;
      const active = activeRef.current === conversationId && !document.hidden;
      addMessage(conversationId, message);
      if (active && !mine) markRead(conversationId);

      const known = convsRef.current.find((c) => c._id === conversationId);
      if (!known) {
        refreshConversation(conversationId);
      } else {
        patchConv(conversationId, (c) => ({
          lastMessage: message, lastActivity: message.createdAt, local: false, archived: false,
          unread: mine || message.type === 'system' || active ? c.unread : c.unread + 1,
        }));
      }
      if (message.type === 'system' || mine) return;
      if (active) {
        http.post(`/conversations/${conversationId}/read`).catch(() => {});
        return;
      }
      if (known?.muted) return;
      const n = me.notifications || {};
      const body = n.preview === false ? 'New message' : messagePreview(message, me._id, false);
      const title = message.sender?.name || 'New message';
      if (activeRef.current !== conversationId) toast(`${title}: ${body}`, { icon: '💬', duration: 3000 });
      if (n.sound !== false) playBeep();
      if (document.hidden && n.desktop !== false && 'Notification' in window && Notification.permission === 'granted') {
        try { new Notification(title, { body, icon: message.sender?.avatar || undefined }); } catch {}
      }
    });

    socket.on('message:update', ({ conversationId, message }) => replaceMessage(conversationId, message));
    socket.on('message:delete', ({ conversationId, messageId }) => {
      setMessages((m) => (m[conversationId] ? { ...m, [conversationId]: { ...m[conversationId], items: m[conversationId].items.filter((x) => x._id !== messageId) } } : m));
      refreshConversation(conversationId);
    });

    socket.on('message:status', ({ conversationId, userId, messageIds, status }) => {
      const ids = new Set(messageIds);
      const apply = (m) => (ids.has(m._id) ? { ...m, deliveredTo: uniq([...m.deliveredTo, userId]), readBy: status === 'read' ? uniq([...m.readBy, userId]) : m.readBy } : m);
      setMessages((m) => (m[conversationId] ? { ...m, [conversationId]: { ...m[conversationId], items: m[conversationId].items.map(apply) } } : m));
      patchConv(conversationId, (c) => (c.lastMessage && ids.has(c.lastMessage._id) ? { lastMessage: apply(c.lastMessage) } : {}));
    });

    socket.on('presence', ({ userId, isOnline, lastSeen }) => {
      const upd = (u) => (u && u._id === userId && u.showPresence ? { ...u, isOnline, lastSeen } : u);
      setConversations((prev) => prev.map((c) => ({ ...c, participants: c.participants.map(upd), other: c.other ? upd(c.other) : c.other })));
    });

    socket.on('typing', ({ conversationId, userId, isTyping }) => {
      const key = `${conversationId}:${userId}`;
      clearTimeout(typingTimers.current[key]);
      setTyping((t) => ({ ...t, [conversationId]: { ...(t[conversationId] || {}), [userId]: isTyping } }));
      if (isTyping) {
        typingTimers.current[key] = setTimeout(() => setTyping((t) => ({ ...t, [conversationId]: { ...(t[conversationId] || {}), [userId]: false } })), 5000);
      }
    });

    socket.on('conversation:new', ({ conversation }) => upsertConversation(conversation));
    socket.on('conversation:update', ({ conversation }) => upsertConversation(conversation));
    socket.on('conversation:removed', ({ conversationId }) => {
      setConversations((prev) => prev.filter((c) => c._id !== conversationId));
      setMessages((m) => { const n = { ...m }; delete n[conversationId]; return n; });
      if (activeRef.current === conversationId) setActiveId(null);
    });
    socket.on('notification', ({ title, body }) => {
      toast(`${title}${body ? ` — ${body}` : ''}`, { icon: '🔔' });
      setUnreadNotifs((n) => n + 1);
      setNotifTick((t) => t + 1);
    });

    loadConversations().catch(() => {});
    loadNotifCount();

    // Vercel serverless routes do not provide the custom Socket.IO server used locally.
    // Poll the REST APIs so messages and conversations remain synchronized in production.
    const poll = window.setInterval(() => {
      loadConversations().catch(() => {});
      loadNotifCount();
      const active = activeRef.current;
      if (active) loadMessages(active).catch(() => {});
    }, 15000);

    const onVisible = () => { if (!document.hidden && activeRef.current) markRead(activeRef.current); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(poll);
      socket.disconnect();
      socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  const value = {
    conversations, messages, activeId, typing, connected, unreadNotifs, notifTick,
    setActiveId, setUnreadNotifs, openConversation, startChat, loadConversations, refreshConversation, loadMessages,
    loadOlder: (id) => { const first = messages[id]?.items.find((m) => !m.tempId); if (first) return loadMessages(id, { before: first._id }); },
    sendMessage, removeFailed, editMessage, deleteMessage, toggleStar, forwardMessage, conversationAction,
    clearChat, blockUser, sendTyping, markRead, upsertConversation, socketRef,
  };
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}
