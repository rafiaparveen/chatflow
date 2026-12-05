import fs from 'fs/promises';
import path from 'path';
import { route, ApiError } from '@/lib/api';
import { UPLOAD_DIR, MIME_BY_EXT } from '@/lib/upload';

// serves files stored locally (when Cloudinary is not configured). Supports Range for video/audio seeking.
export const GET = route(async (req, { params }) => {
  const name = params.name;
  if (!/^[a-f0-9]{32}\.[a-z0-9]{2,5}$/.test(name)) throw new ApiError(404, 'Not found');
  const file = path.join(UPLOAD_DIR, name);
  let buf;
  try { buf = await fs.readFile(file); } catch { throw new ApiError(404, 'Not found'); }
  const type = MIME_BY_EXT[path.extname(name)] || 'application/octet-stream';
  const headers = {
    'Content-Type': type, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, max-age=31536000, immutable',
    ...(type.startsWith('image/') || type.startsWith('video/') || type.startsWith('audio/') ? {} : { 'Content-Disposition': 'attachment' }),
  };
  const range = req.headers.get('range');
  const m = range && /bytes=(\d*)-(\d*)/.exec(range);
  if (m) {
    const start = m[1] ? parseInt(m[1], 10) : 0;
    const end = m[2] ? Math.min(parseInt(m[2], 10), buf.length - 1) : buf.length - 1;
    if (start <= end && start < buf.length) {
      return new Response(buf.subarray(start, end + 1), {
        status: 206, headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${buf.length}`, 'Content-Length': String(end - start + 1) },
      });
    }
  }
  return new Response(buf, { headers: { ...headers, 'Content-Length': String(buf.length) } });
}, { auth: true });

export const dynamic = 'force-dynamic';
