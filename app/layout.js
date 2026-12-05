import './globals.css';
import Providers from '@/components/Providers';

export const metadata = {
  title: 'ChatFlow',
  description: 'Real-time chat app built with Next.js, MongoDB and Socket.IO',
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#00A884' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('theme')||'dark';document.documentElement.classList.toggle('dark',t==='dark')}catch(e){}`,
          }}
        />
      </head>
      <body className="bg-white text-slate-900 dark:bg-navy dark:text-slate-100">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
