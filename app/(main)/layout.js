'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ChatProvider } from '@/context/ChatContext';

export default function MainLayout({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && !user) router.replace('/login'); }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-white dark:bg-navy">
        <div className="flex flex-col items-center gap-3 text-wa"><MessageCircle size={44} className="animate-pulse" /><p className="text-sm text-slate-500">Loading ChatFlow…</p></div>
      </div>
    );
  }
  return <ChatProvider>{children}</ChatProvider>;
}
