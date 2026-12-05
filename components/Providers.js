'use client';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/AuthContext';

export default function Providers({ children }) {
  return (
    <AuthProvider>
      {children}
      <Toaster position="top-center" toastOptions={{ style: { background: '#202C33', color: '#e9edef', borderRadius: 12 } }} />
    </AuthProvider>
  );
}
