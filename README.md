# ChatFlow — real-time chat app (Next.js + MongoDB + Socket.IO)

A WhatsApp-Web-style chat application built with **Next.js 14 (App Router)**, **MongoDB/Mongoose**, **Socket.IO**, **JWT auth**, **Tailwind CSS**, **Framer Motion**.
The backend REST API lives in `app/api/**` (Next.js route handlers) and Socket.IO runs in the custom server `server.js` on the same port.

## Features
- **Auth module**: register, login, logout, JWT in httpOnly cookie, bcrypt hashing, forgot/reset password, change password, protected routes
- **CRUD**: messages (create / read with pagination / edit / delete for me or everyone), groups (create / read / update / delete members / leave), statuses (create / read / delete), profile (read / update), chats (pin / archive / mute / clear)
- Real-time (Socket.IO): instant messages, typing indicator, online / offline + last seen, sent / delivered / read ticks, notifications, auto reconnect + resync
- Reply, edit, delete, forward, star, emoji, search users, search messages, block, report
- Media: images, video, audio, voice messages, PDF/documents, preview before sending
- Groups: admins, add / remove members, group photo & description, leave group
- Status: text / image / video, viewers list, privacy, auto-expire after 24h (MongoDB TTL index)
- Settings: profile + photo, privacy, notifications, dark / light mode, blocked list
- Responsive: desktop, tablet and mobile (separate chat-list and conversation screens with a back button)

## 1. Requirements
- Node.js 18.18+ (20 or 22 recommended)
- A MongoDB database (MongoDB Atlas is free)

## 2. Install
```bash
cd chatflow
npm install
cp .env.example .env.local      # Windows (cmd): copy .env.example .env.local
```
Open `.env.local` and fill in `MONGODB_URI` and `JWT_SECRET` (see below).

## 3. MongoDB Atlas setup
1. Create a free account at https://www.mongodb.com/atlas and create a free **M0 cluster**.
2. **Database Access** → *Add New Database User* → choose username + password (use letters/numbers; special characters must be URL-encoded).
3. **Network Access** → *Add IP Address* → *Allow access from anywhere* (`0.0.0.0/0`) for development.
4. **Database** → *Connect* → *Drivers* → copy the connection string and put it in `.env.local`:
   ```
   MONGODB_URI=mongodb+srv://myuser:mypassword@cluster0.xxxxx.mongodb.net/chatflow?retryWrites=true&w=majority
   ```
   (`chatflow` after the `/` is the database name — it is created automatically.)
5. Generate a JWT secret and paste it as `JWT_SECRET`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
Secrets stay on the server — nothing in `.env.local` is ever sent to the browser.

## 4. Run
```bash
npm run dev          # development  → http://localhost:3000
# production
npm run build
npm start
```
You should see `[ChatFlow] MongoDB connected` and `[ChatFlow] Ready on http://localhost:3000`.

## 5. Test real-time chat with two accounts
1. Open http://localhost:3000 in a normal browser window → **Create account** (e.g. Ali).
2. Open a **second browser** (or an Incognito/Private window — cookies are separate) → create another account (e.g. Sara).
3. In Ali's window click the green **new chat** button → search "Sara" → open the chat → send a message.
4. Sara's window shows the message instantly (toast + unread badge). Open it: Ali's ticks turn blue (read).
5. Type in one window: the other shows **typing…**. Close one window: the other shows **last seen**.
6. Try: reply, edit, delete, forward, star, emoji, images / voice messages, groups, status, block, dark mode.

## 6. Files & uploads
- If **Cloudinary** variables are set in `.env.local`, uploads go to Cloudinary.
- Otherwise files are saved to the `uploads/` folder on the server and served through `/api/files/<name>` (fine for development / a single server).

## 7. Forgot password
- With SMTP variables set (`SMTP_HOST`, …) a real email is sent.
- Without SMTP the reset link is printed in the terminal and (in development) shown on the page.

## 8. Project structure
```
server.js                 custom server: Next.js + Socket.IO (JWT-authenticated sockets, presence, typing, delivery)
middleware.js             redirects to /login when there is no session cookie
models/                   User, Message, Conversation, Group, Status, Contact, Notification, Report
lib/                      db, auth, api wrapper (validation + errors), serializers, chat service, upload, mail
app/api/                  REST API (auth, users, conversations, messages, groups, status, notifications, upload, files)
app/(auth)/               login, register, forgot/reset password pages
app/(main)/               the chat application
context/                  AuthContext, ChatContext (state + socket events)
components/               UI components
```

## 9. REST API overview
| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register` `login` `logout` `forgot-password` `reset-password` `change-password`, `GET/PUT /api/auth/me` |
| Users | `GET /api/users/search?q=` `GET /api/users/blocked` `POST /api/users/block` `POST /api/users/report` |
| Chats | `GET/POST /api/conversations`, `GET/PATCH/DELETE /api/conversations/:id`, `GET/POST /api/conversations/:id/messages?before=&limit=`, `POST /api/conversations/:id/read` |
| Messages | `PATCH/DELETE /api/messages/:id?scope=me|everyone`, `POST /api/messages/:id/star`, `POST /api/messages/:id/forward`, `GET /api/messages/search?q=`, `GET /api/messages/starred` |
| Groups | `POST /api/groups`, `GET/PATCH /api/groups/:id`, `POST/PATCH/DELETE /api/groups/:id/members`, `POST /api/groups/:id/leave` |
| Status | `GET/POST /api/status`, `DELETE /api/status/:id`, `POST /api/status/:id/view` |
| Other | `GET/PATCH/DELETE /api/notifications`, `POST /api/upload`, `GET /api/files/:name` |

## 10. Security notes
- Passwords hashed with bcrypt (12 rounds); JWT stored in an **httpOnly, SameSite=Lax** cookie (not readable by JavaScript).
- Every API route verifies the JWT; conversation/message access is checked against conversation membership; edit/delete-for-everyone are sender-only; group admin actions are admin-only.
- All request bodies are validated with Zod; basic rate limiting on auth endpoints; upload type + size (25 MB) allow-list.
- Socket.IO connections are authenticated with the same cookie; typing events are only forwarded to conversation members.
- For production set `APP_URL` to your https URL and use a strong `JWT_SECRET`.

## Notes
- `bcryptjs` (pure JavaScript) is used instead of native `bcrypt` so installation works on every OS without build tools.
- Because Socket.IO needs a long-running Node process, deploy to a Node host (Render, Railway, a VPS …), not to serverless platforms such as Vercel.
