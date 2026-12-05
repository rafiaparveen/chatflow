import { route, json, ApiError } from '@/lib/api';
import { saveFile, isAllowedMime } from '@/lib/upload';

const MAX = 25 * 1024 * 1024; // 25 MB

export const POST = route(async (req) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') throw new ApiError(400, 'No file uploaded');
  if (file.size > MAX) throw new ApiError(413, 'File is too large (max 25 MB)');
  const mime = (file.type || '').split(';')[0].trim().toLowerCase();
  if (!isAllowedMime(mime)) throw new ApiError(415, 'This file type is not allowed');

  const { url } = await saveFile(Buffer.from(await file.arrayBuffer()), { mime });
  let type = 'document';
  if (mime.startsWith('image/')) type = 'image';
  else if (mime.startsWith('video/')) type = 'video';
  else if (mime.startsWith('audio/')) type = form.get('voice') === 'true' ? 'voice' : 'audio';
  return json({ file: { url, name: file.name || 'file', size: file.size, mimeType: mime, type } }, 201);
});

export const dynamic = 'force-dynamic';
