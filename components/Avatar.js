'use client';
import { Users } from 'lucide-react';
import { cn } from '@/lib/utils';

const colors = ['bg-emerald-600', 'bg-sky-600', 'bg-violet-600', 'bg-rose-600', 'bg-amber-600', 'bg-teal-600', 'bg-indigo-600', 'bg-pink-600'];

export default function Avatar({ src, name = '?', size = 44, online = false, group = false, ring = '', className }) {
  const idx = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % colors.length;
  return (
    <div className={cn('relative shrink-0 rounded-full', ring, className)} style={{ width: size, height: size }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} className="h-full w-full rounded-full object-cover" />
      ) : (
        <div className={cn('flex h-full w-full items-center justify-center rounded-full font-semibold text-white', colors[idx])} style={{ fontSize: size * 0.4 }}>
          {group ? <Users size={size * 0.5} /> : name.trim().charAt(0).toUpperCase()}
        </div>
      )}
      {online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-wa dark:border-navy" />}
    </div>
  );
}
