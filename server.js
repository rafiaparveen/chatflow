/**
 * ChatFlow custom server: Next.js (pages + REST API routes) + Socket.IO on one port.
 */
const { createServer } = require('http');
const next = require('next');
const { Server } = require('socket.io');
const { loadEnvConfig } = require('@next/env');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const dev = process.env.NODE_ENV !== 'production';
loadEnvConfig(process.cwd(), dev);

const port = parseInt(process.env.PORT || '3000', 10);
const app = next({ dev });
const handle = app.getRequestHandler();
const { ObjectId } = mongoose.Types;

function getCookie(header, name) {
  const part = (header || '').split(';').map((s) => s.trim()).find((s) => s.startsWith(name + '='));
  return part ? decodeURIComponent(part.slice(name.length + 1)) : null;
}

app.prepare().then(async () => {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    console.error('\n[ChatFlow] Missing MONGODB_URI or JWT_SECRET. Copy .env.example to .env.local and fill it in.\n');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  const db = () => mongoose.connection.db;
  console.log('[ChatFlow] MongoDB connected');
  // after a restart nobody is connected yet
  await db().collection('users').updateMany({ isOnline: true }, { $set: { isOnline: false } });

  const httpServer = createServer((req, res) => handle(req, res));
  const io = new Server(httpServer, { cors: { origin: process.env.APP_URL || true, credentials: true } });
  globalThis.__io = io; // used by API routes (lib/socket.js)

  // ---- authentication: JWT from the httpOnly cookie ----
  io.use(async (socket, nextFn) => {
    try {
      const token = getCookie(socket.handshake.headers.cookie, 'chatflow_token');
      const { id } = jwt.verify(token, process.env.JWT_SECRET);
      const user = await db().collection('users').findOne({ _id: new ObjectId(id) }, { projection: { _id: 1 } });
      if (!user) throw new Error('no user');
      socket.data.userId = id;
      nextFn();
    } catch {
      nextFn(new Error('Unauthorized'));
    }
  });

  // mark messages sent while the user was offline as "delivered"
  async function markDelivered(userId) {
    const oid = new ObjectId(userId);
    const convs = await db().collection('conversations').find({ participants: oid }).project({ _id: 1 }).toArray();
    if (!convs.length) return;
    const msgs = await db()
      .collection('messages')
      .find({ conversation: { $in: convs.map((c) => c._id) }, sender: { $ne: oid }, deliveredTo: { $ne: oid }, type: { $ne: 'system' } })
      .project({ _id: 1, conversation: 1, sender: 1 })
      .toArray();
    if (!msgs.length) return;
    await db().collection('messages').updateMany({ _id: { $in: msgs.map((m) => m._id) } }, { $addToSet: { deliveredTo: oid } });
    const groups = {};
    msgs.forEach((m) => {
      const key = `${m.sender}|${m.conversation}`;
      (groups[key] = groups[key] || { sender: String(m.sender), conversationId: String(m.conversation), ids: [] }).ids.push(String(m._id));
    });
    Object.values(groups).forEach((g) =>
      io.to(`user:${g.sender}`).emit('message:status', { conversationId: g.conversationId, userId, messageIds: g.ids, status: 'delivered' })
    );
  }

  io.on('connection', async (socket) => {
    const userId = socket.data.userId;
    const room = `user:${userId}`;
    socket.join(room);

    if (io.sockets.adapter.rooms.get(room).size === 1) {
      await db().collection('users').updateOne({ _id: new ObjectId(userId) }, { $set: { isOnline: true } });
      io.emit('presence', { userId, isOnline: true, lastSeen: new Date() });
    }
    markDelivered(userId).catch((e) => console.error('markDelivered', e));

    // typing indicator (only forwarded to members of that conversation)
    socket.on('typing', async ({ conversationId, isTyping } = {}) => {
      try {
        if (!ObjectId.isValid(conversationId)) return;
        const conv = await db()
          .collection('conversations')
          .findOne({ _id: new ObjectId(conversationId), participants: new ObjectId(userId) }, { projection: { participants: 1 } });
        if (!conv) return;
        conv.participants
          .map(String)
          .filter((p) => p !== userId)
          .forEach((p) => io.to(`user:${p}`).emit('typing', { conversationId, userId, isTyping: !!isTyping }));
      } catch {}
    });

    socket.on('call:signal', async ({ conversationId, targetUserId, type, payload } = {}) => {
      try {
        if (!ObjectId.isValid(conversationId) || !ObjectId.isValid(targetUserId)) return;
        const conv = await db()
          .collection('conversations')
          .findOne({ _id: new ObjectId(conversationId), participants: new ObjectId(userId) }, { projection: { participants: 1 } });
        if (!conv || !conv.participants.some((id) => String(id) === String(targetUserId))) return;
        if (!['invite', 'answer', 'ice', 'end'].includes(type)) return;
        io.to(`user:${targetUserId}`).emit('call:signal', { conversationId, fromUserId: userId, type, payload });
      } catch {}
    });

    socket.on('disconnect', () => {
      // small grace period so a page refresh does not flash "offline"
      setTimeout(async () => {
        const r = io.sockets.adapter.rooms.get(room);
        if (!r || r.size === 0) {
          const lastSeen = new Date();
          await db().collection('users').updateOne({ _id: new ObjectId(userId) }, { $set: { isOnline: false, lastSeen } });
          io.emit('presence', { userId, isOnline: false, lastSeen });
        }
      }, 2500);
    });
  });

  httpServer.listen(port, () => console.log(`[ChatFlow] Ready on http://localhost:${port} (${dev ? 'development' : 'production'})`));
});
