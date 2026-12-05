'use client';
import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { errMsg } from '@/lib/http';
import AuthField, { SubmitButton } from '@/components/AuthField';

export default function LoginPage() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try { await login(form.email, form.password); }
    catch (err) { toast.error(errMsg(err, 'Login failed')); setLoading(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <AuthField label="Email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" />
      <AuthField label="Password" type="password" required autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
      <div className="text-right"><Link href="/forgot-password" className="text-sm text-wa hover:underline">Forgot password?</Link></div>
      <SubmitButton loading={loading}>Log in</SubmitButton>
      <p className="text-center text-sm text-slate-500">New to ChatFlow? <Link href="/register" className="font-semibold text-wa hover:underline">Create account</Link></p>
    </form>
  );
}
