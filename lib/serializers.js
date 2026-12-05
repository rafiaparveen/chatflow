const sid = (x) => String(x?._id ?? x);
const plain = (d) => (d?.toObject ? d.toObject() : d);

export const lite = (u) => (u ? { _id: sid(u), name: u.name, avatar: u.avatar || '' } : null);

/** User as seen by someone else (privacy settings respected) */
export function publicUser(u, viewerId) {
  if (!u) return null;
  const o = plain(u);
  const p = o.privacy || {};
  const self = viewerId && String(o._id) === String(viewerId);
  const showPresence = !!self || p.lastSeen !== 'nobody';
  return {
    _id: String(o._id),
    name: o.name,
    avatar: self || p.profilePhoto !== 'nobody' ? o.avatar || '' : '',
    about: self || p.about !== 'nobody' ? o.about || '' : '',
    isOnline: showPresence ? !!o.isOnline : false,
    lastSeen: showPresence ? o.lastSeen : null,
    showPresence,
  };
}

/** The logged-in user (includes private settings) */
export function selfUser(u) {
  const o = plain(u);
  return {
    ...publicUser(o, o._id),
    email: o.email,
    privacy: o.privacy,
    notifications: o.notifications,
    theme: o.theme,
    blocked: (o.blocked || []).map(String),
    createdAt: o.createdAt,
  };
}

export const messagePopulate = [
  { path: 'sender', select: 'name avatar' },
  { path: 'replyTo', select: 'text type sender deletedForEveryone media', populate: { path: 'sender', select: 'name' } },
];

export function serializeMessage(m, viewerId) {
  const o = plain(m);
  const deleted = !!o.deletedForEveryone;
  const r = o.replyTo;
  return {
    _id: String(o._id),
    conversation: String(o.conversation),
    sender: lite(o.sender),
    type: o.type,
    deleted,
    text: deleted ? '' : o.text,
    media: deleted ? null : o.media?.url ? o.media : null,
    replyTo: r
      ? {
          _id: String(r._id),
          type: r.type,
          deleted: !!r.deletedForEveryone,
          text: r.deletedForEveryone ? '' : (r.text || '').slice(0, 140),
          mediaName: r.media?.name,
          sender: lite(r.sender),
        }
      : null,
    forwarded: !!o.forwarded,
    edited: !!o.edited,
    starred: (o.starredBy || []).some((x) => String(x) === String(viewerId)),
    deliveredTo: (o.deliveredTo || []).map(String),
    readBy: (o.readBy || []).map(String),
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

export function serializeConversation(conv, viewerId, { lastMessage = null, unread = 0, myBlocked = [] } = {}) {
  const o = plain(conv);
  const me = String(viewerId);
  const parts = o.participants || [];
  const has = (arr) => (arr || []).some((x) => String(x) === me);
  const base = {
    _id: String(o._id),
    isGroup: !!o.isGroup,
    participants: parts.map((u) => publicUser(u, viewerId)),
    lastMessage,
    lastActivity: o.lastActivity || o.createdAt,
    unread,
    pinned: has(o.pinnedBy),
    archived: has(o.archivedBy),
    muted: has(o.mutedBy),
  };
  if (o.isGroup && o.group) {
    const g = o.group;
    return {
      ...base,
      name: g.name,
      avatar: g.avatar || '',
      group: {
        _id: String(g._id),
        name: g.name,
        description: g.description || '',
        avatar: g.avatar || '',
        admins: (g.admins || []).map(String),
        createdBy: g.createdBy ? String(g.createdBy) : null,
      },
    };
  }
  const otherRaw = parts.find((u) => String(u._id) !== me) || parts[0];
  const other = publicUser(otherRaw, viewerId);
  return {
    ...base,
    name: other?.name || 'Unknown',
    avatar: other?.avatar || '',
    other,
    blockedByMe: myBlocked.includes(String(otherRaw?._id)),
    blockedMe: (otherRaw?.blocked || []).some((b) => String(b) === me),
  };
}
