'use client';
import toast from 'react-hot-toast';
import Modal from './Modal';
import UserPicker from './UserPicker';
import { useChat } from '@/context/ChatContext';
import { errMsg } from '@/lib/http';

export default function NewChatModal({ open, onClose, onOpened }) {
  const { startChat } = useChat();
  async function pick(u) {
    try { await startChat(u._id); onClose(); onOpened?.(); } catch (e) { toast.error(errMsg(e)); }
  }
  return (
    <Modal open={open} onClose={onClose} title="New chat">
      <div className="h-[60dvh] overflow-y-auto"><UserPicker onPick={pick} /></div>
    </Modal>
  );
}
