'use client';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import http, { errMsg } from '@/lib/http';
import AuthField, { SubmitButton } from '@/components/AuthField';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (password !== confirm) return toast.error('Passwords do not match');
    setLoading(true);
    try {
      const { data } = await http.post('/auth/reset-password', { token, password });
      toast.success(data.message);
      router.replace('/login');
    } catch (err) { toast.error(errMsg(err)); setLoading(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <AuthField label="New password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
      <AuthField label="Confirm new password" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      <SubmitButton loading={loading}>Reset password</SubmitButton>
      <p className="text-center text-sm"><Link href="/login" className="text-wa hover:underline">Back to login</Link></p>
    </form>
  );
}
