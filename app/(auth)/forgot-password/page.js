'use client';
import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import http, { errMsg } from '@/lib/http';
import AuthField, { SubmitButton } from '@/components/AuthField';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    try { const { data } = await http.post('/auth/forgot-password', { email }); setResult(data); }
    catch (err) { toast.error(errMsg(err)); }
    setLoading(false);
  }

  if (result) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-sm text-slate-600 dark:text-slate-300">{result.message}</p>
        {result.devResetUrl && (
          <div className="rounded-xl bg-amber-50 p-3 text-left text-xs text-amber-800 dark:bg-amber-900/30 dark:text-amber-200">
            <b>Development mode:</b> no email server is configured, so here is your reset link:
            <a href={result.devResetUrl} className="mt-1 block break-all font-semibold underline">{result.devResetUrl}</a>
          </div>
        )}
        <Link href="/login" className="text-sm font-semibold text-wa hover:underline">Back to login</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-slate-500">Enter your email and we will send you a link to reset your password.</p>
      <AuthField label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
      <SubmitButton loading={loading}>Send reset link</SubmitButton>
      <p className="text-center text-sm"><Link href="/login" className="text-wa hover:underline">Back to login</Link></p>
    </form>
  );
}
