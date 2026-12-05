'use client';
import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import { errMsg } from '@/lib/http';
import AuthField, { SubmitButton } from '@/components/AuthField';

export default function RegisterPage() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (form.password !== form.confirm) return toast.error('Passwords do not match');
    setLoading(true);
    try { await register(form.name, form.email, form.password); }
    catch (err) { toast.error(errMsg(err, 'Registration failed')); setLoading(false); }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <AuthField label="Full name" required value={form.name} onChange={set('name')} placeholder="Your name" autoComplete="name" />
      <AuthField label="Email" type="email" required value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" />
      <AuthField label="Password" type="password" required minLength={6} value={form.password} onChange={set('password')} placeholder="At least 6 characters" autoComplete="new-password" />
      <AuthField label="Confirm password" type="password" required value={form.confirm} onChange={set('confirm')} placeholder="Repeat password" autoComplete="new-password" />
      <SubmitButton loading={loading}>Create account</SubmitButton>
      <p className="text-center text-sm text-slate-500">Already have an account? <Link href="/login" className="font-semibold text-wa hover:underline">Log in</Link></p>
    </form>
  );
}
