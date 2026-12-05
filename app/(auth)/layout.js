'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export default function AuthLayout({ children }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!loading && user) router.replace('/'); }, [user, loading, router]);

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-gradient-to-br from-[#e7f8f3] via-white to-[#d9f2ea] p-4 dark:from-navy dark:via-[#0b141a] dark:to-[#0f2a26]">
      <motion.div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-wa/20 blur-3xl" animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 8, repeat: Infinity }} />
      <motion.div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-wa/20 blur-3xl" animate={{ scale: [1.2, 1, 1.2] }} transition={{ duration: 9, repeat: Infinity }} />
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', damping: 22, stiffness: 200 }}
        className="relative w-full max-w-md rounded-3xl bg-white/90 p-7 shadow-2xl backdrop-blur dark:bg-side/90 sm:p-9"
      >
        <div className="mb-6 flex flex-col items-center">
          <motion.div initial={{ rotate: -20, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', delay: 0.15 }} className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-wa text-white shadow-lg shadow-wa/40">
            <MessageCircle size={34} />
          </motion.div>
          <h1 className="text-2xl font-bold tracking-tight">ChatFlow</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Simple. Secure. Real-time messaging.</p>
        </div>
        {children}
      </motion.div>
    </div>
  );
}
