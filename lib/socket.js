// The Socket.IO server is created in server.js and shared through globalThis
export const getIO = () => globalThis.__io || null;

export function emitToUsers(userIds, event, payload) {
  const io = getIO();
  if (!io) return;
  [...new Set(userIds.map(String))].forEach((id) => io.to(`user:${id}`).emit(event, payload));
}

export function isUserOnline(userId) {
  const io = getIO();
  const room = io?.sockets.adapter.rooms.get(`user:${userId}`);
  return !!room && room.size > 0;
}
