export const cn = (...a) => a.filter(Boolean).join(' ');

export const formatTime = (d) => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export function formatListTime(d) {
  const dt = new Date(d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (dt >= today) return formatTime(dt);
  if (dt >= new Date(today - 864e5)) return 'Yesterday';
  if (now - dt < 7 * 864e5) return dt.toLocaleDateString([], { weekday: 'long' });
  return dt.toLocaleDateString();
}

export function formatDay(d) {
  const dt = new Date(d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (dt >= today) return 'Today';
  if (dt >= new Date(today - 864e5)) return 'Yesterday';
  return dt.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatLastSeen(u) {
  if (!u || !u.showPresence) return '';
  if (u.isOnline) return 'online';
  if (!u.lastSeen) return '';
  const dt = new Date(u.lastSeen);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (dt >= today) return `last seen today at ${formatTime(dt)}`;
  if (dt >= new Date(today - 864e5)) return `last seen yesterday at ${formatTime(dt)}`;
  return `last seen ${dt.toLocaleDateString()}`;
}

export function fileSize(b = 0) {
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1048576).toFixed(1)} MB`;
}

export function messagePreview(m, meId, isGroup) {
  if (!m) return '';
  let t;
  if (m.deleted) t = 'This message was deleted';
  else if (m.type === 'image') t = `📷 ${m.text || 'Photo'}`;
  else if (m.type === 'video') t = `🎥 ${m.text || 'Video'}`;
  else if (m.type === 'audio') t = '🎵 Audio';
  else if (m.type === 'voice') t = '🎤 Voice message';
  else if (m.type === 'document') t = `📄 ${m.media?.name || 'Document'}`;
  else t = m.text;
  if (m.type === 'system') return t;
  if (isGroup && !m.deleted) t = `${m.sender?._id === meId ? 'You' : m.sender?.name?.split(' ')[0]}: ${t}`;
  return t;
}

export function playBeep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = 'sine'; o.frequency.value = 880;
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
    o.start(); o.stop(ctx.currentTime + 0.25);
    setTimeout(() => ctx.close(), 400);
  } catch {}
}

export const EMOJIS = Array.from(
  '😀😃😄😁😆😅😂🤣🥲😊😇🙂🙃😉😌😍🥰😘😗😙😚😋😛😝😜🤪🤨🧐🤓😎🥸🤩🥳😏😒😞😔😟😕🙁☹️😣😖😫😩🥺😢😭😤😠😡🤬🤯😳🥵🥶😱😨😰😥😓🤗🤔🤭🤫🤥😶😐😑😬🙄😯😦😧😮😲🥱😴🤤😪😵🤐🥴🤢🤮🤧😷🤒🤕🤑🤠😈👿👹👺🤡💩👻💀☠️👽🤖🎃' +
    '👍👎👌✌️🤞🤟🤘🤙👈👉👆👇☝️✋🤚🖐️🖖👋🤝🙏👏🙌👐🤲💪🦾🖕✍️🤳💅' +
    '❤️🧡💛💚💙💜🖤🤍🤎💔❣️💕💞💓💗💖💘💝💟☮️✨⭐🌟💫🔥💥💢💦💨🎉🎊🎈🎁🏆🥇⚽🏀🏏🎮🎵🎶🎤🎧' +
    '🍎🍊🍋🍌🍉🍇🍓🍒🍑🥭🍍🥝🍅🥑🌶️🌽🍕🍔🍟🌭🍿🍩🍪🎂🍫☕🍵🥤🍺' +
    '🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🙈🙉🙊🐔🐧🐦🦆🦅🦋🐝🐢🐍🐠🐬🐳' +
    '🌞🌙⭐🌈☀️⛅☁️🌧️⚡❄️🌸🌹🌻🌲🌴🍀🌍🚗✈️🚀🏠📱💻📷🔔💡💰📌✅❌❓❗💯'
);
