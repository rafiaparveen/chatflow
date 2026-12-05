'use client';
import { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff } from 'lucide-react';
import Modal from './Modal';

const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];

export default function CallModal({ conv, me, socketRef, incoming = null, kind = 'audio', onClose }) {
  const peerRef = useRef(null);
  const streamRef = useRef(null);
  const remoteRef = useRef(null);
  const localRef = useRef(null);
  const offerRef = useRef(null);
  const [accepted, setAccepted] = useState(!incoming);
  const [muted, setMuted] = useState(false);
  const [videoOff, setVideoOff] = useState(false);
  const [status, setStatus] = useState(incoming ? 'Incoming call' : 'Calling…');

  const cleanup = (notify = true) => {
    const socket = socketRef.current;
    if (notify && socket) {
      const target = incoming?.fromUserId || conv.other?._id;
      socket.emit('call:signal', { conversationId: conv._id, targetUserId: target, type: 'end' });
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    peerRef.current?.close();
    onClose();
  };

  const createPeer = () => {
    const peer = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    peerRef.current = peer;
    peer.onicecandidate = ({ candidate }) => {
      if (!candidate) return;
      const target = incoming?.fromUserId || conv.other?._id;
      socketRef.current?.emit('call:signal', {
        conversationId: conv._id,
        targetUserId: target,
        type: 'ice',
        payload: candidate,
      });
    };
    peer.ontrack = ({ streams }) => {
      if (remoteRef.current) remoteRef.current.srcObject = streams[0];
    };
    return peer;
  };

  const startMedia = async (video) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video });
    streamRef.current = stream;
    if (localRef.current) localRef.current.srcObject = stream;
    const peer = createPeer();
    stream.getTracks().forEach((track) => peer.addTrack(track, stream));
    return peer;
  };

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return undefined;

    const signal = async ({ conversationId, fromUserId, type, payload }) => {
      if (conversationId !== conv._id) return;
      if (type === 'answer') {
        if (peerRef.current && payload) {
          await peerRef.current.setRemoteDescription(payload);
          setStatus('Connected');
        }
      } else if (type === 'ice') {
        if (peerRef.current && payload) await peerRef.current.addIceCandidate(payload).catch(() => {});
      } else if (type === 'end') {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        peerRef.current?.close();
        onClose();
      }
    };

    socket.on('call:signal', signal);
    return () => socket.off('call:signal', signal);
  }, [conv._id, incoming, onClose, socketRef]);

  useEffect(() => {
    if (!accepted || incoming) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const peer = await startMedia(kind === 'video');
        if (cancelled) return;
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        offerRef.current = offer;
        socketRef.current?.emit('call:signal', {
          conversationId: conv._id,
          targetUserId: conv.other?._id,
          type: 'invite',
          payload: { kind, offer },
        });
      } catch {
        setStatus('Could not start call');
      }
    })();
    return () => { cancelled = true; };
  }, [accepted, incoming, kind, conv._id, conv.other?._id, socketRef]);

  const accept = async () => {
    try {
      setAccepted(true);
      const peer = await startMedia(incoming.payload?.kind === 'video');
      await peer.setRemoteDescription(incoming.payload.offer);
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      socketRef.current?.emit('call:signal', {
        conversationId: conv._id,
        targetUserId: incoming.fromUserId,
        type: 'answer',
        payload: answer,
      });
      setStatus('Connected');
    } catch {
      setStatus('Could not accept call');
    }
  };

  const toggleMute = () => {
    const next = !muted;
    streamRef.current?.getAudioTracks().forEach((track) => { track.enabled = !next; });
    setMuted(next);
  };

  const toggleVideo = () => {
    const next = !videoOff;
    streamRef.current?.getVideoTracks().forEach((track) => { track.enabled = !next; });
    setVideoOff(next);
  };

  if (incoming && !accepted) {
    return (
      <Modal open title="Incoming call" onClose={() => cleanup(true)} width="max-w-sm">
        <div className="flex flex-col items-center gap-5 p-6">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-wa text-3xl font-semibold text-white">{incoming.name?.[0] || '?'}</div>
          <p className="font-semibold">{incoming.name} is calling</p>
          <div className="flex gap-4">
            <button onClick={() => cleanup(true)} className="rounded-full bg-red-500 p-4 text-white" aria-label="Decline call"><PhoneOff /></button>
            <button onClick={accept} className="rounded-full bg-wa p-4 text-white" aria-label="Accept call">{incoming.payload?.kind === 'video' ? <Video /> : <Phone />}</button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open title={status} onClose={() => cleanup(true)} width="max-w-3xl">
      <div className="relative min-h-[360px] bg-slate-950">
        <video ref={remoteRef} autoPlay playsInline className="h-[360px] w-full object-cover" />
        <video ref={localRef} autoPlay muted playsInline className="absolute bottom-4 right-4 h-28 w-40 rounded-xl border-2 border-white object-cover" />
        <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-3">
          <button onClick={toggleMute} className="rounded-full bg-white/20 p-3 text-white" aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}>{muted ? <MicOff /> : <Mic />}</button>
          {kind === 'video' && <button onClick={toggleVideo} className="rounded-full bg-white/20 p-3 text-white" aria-label={videoOff ? 'Turn camera on' : 'Turn camera off'}>{videoOff ? <VideoOff /> : <Video />}</button>}
          <button onClick={() => cleanup(true)} className="rounded-full bg-red-500 p-3 text-white" aria-label="End call"><PhoneOff /></button>
        </div>
      </div>
    </Modal>
  );
}
