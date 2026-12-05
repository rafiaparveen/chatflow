import crypto from 'crypto';
import { z } from 'zod';
import User from '@/models/User';
import { route, json, parseBody, rateLimit } from '@/lib/api';
import { sendMail } from '@/lib/mail';

const schema = z.object({ email: z.string().trim().toLowerCase().email('Enter a valid email') });

export const POST = route(async (req) => {
  rateLimit(req, 'forgot', 8);
  const { email } = await parseBody(req, schema);
  const message = 'If that email is registered, a reset link has been sent.';
  const user = await User.findOne({ email });
  if (!user) return json({ message });

  const raw = crypto.randomBytes(32).toString('hex');
  await User.updateOne(
    { _id: user._id },
    { resetTokenHash: crypto.createHash('sha256').update(raw).digest('hex'), resetTokenExpires: new Date(Date.now() + 30 * 60 * 1000) }
  );
  const url = `${process.env.APP_URL || 'http://localhost:3000'}/reset-password/${raw}`;
  let sent = false;
  try {
    sent = await sendMail({
      to: email,
      subject: 'Reset your ChatFlow password',
      html: `<p>Hi ${user.name},</p><p>Click the link below to reset your password (valid for 30 minutes):</p><p><a href="${url}">${url}</a></p>`,
    });
  } catch (e) {
    console.error('[mail]', e.message);
  }
  if (!sent) console.log('\n[ChatFlow] Password reset link (SMTP not configured):', url, '\n');
  // in development the link is returned so you can test without an email server
  return json({ message, ...(!sent && process.env.NODE_ENV !== 'production' ? { devResetUrl: url } : {}) });
}, { auth: false });

export const dynamic = 'force-dynamic';
