# ClassMate — MCA Study Portal

A private, full-stack study-material sharing portal for an MCA class. Students register, upload PDF/PPT/PPTX notes, and search & download **approved** material. Every upload stays `pending` until an administrator reviews it.

**Stack:** MongoDB (Atlas) · Express.js · React + Vite · Node.js · Tailwind CSS · Mongoose · JWT (HttpOnly cookie) · bcryptjs · Multer · Cloudinary · React Context · Lucide icons.

---

## Features

- **Real authentication** — register/login/logout, bcrypt-hashed passwords, JWT in a secure HttpOnly cookie, protected `/auth/me`, disabled-account handling.
- **Role-based access control** — `student` and `admin` roles enforced by middleware on **every** request. No API can elevate a student; the admin account is created only by a server-side seed script using environment variables.
- **Upload & moderation workflow** — uploads start as `pending`; only admins can approve/reject (rejection requires a reason the student can read). Rejected materials can be edited and resubmitted.
- **Secure file handling** — extension + MIME + magic-byte signature checks, configurable 10 MB limit, safe random storage names, backend-authorized downloads (never a public file URL). Cloudinary (`authenticated` assets with short-lived signed URLs) or local-disk fallback for development.
- **Search** — server-side keyword search (MongoDB text index), filters for semester / subject / unit / file type / tag, sorting (newest, oldest, A–Z) and pagination. Pending/rejected material is never returned to students.
- **Admin panel** — dashboard stats, pending queue, all-materials management with deletion, subject/unit management, user enable/disable.
- **Complete dark/light theme** — class-based Tailwind theme, persisted in `localStorage`, system-preference detection, no wrong-theme flash (applied in `index.html` before first paint).
- **Responsive UI** — mobile-first layouts tested at 320/375/768/1024/1440 px, collapsible mobile menu, cards↔table adaptation, accessible focus states.

---

## Project structure

```
mca-study-portal/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Navbar, cards, guards, badges, pagination…
│   │   ├── pages/              # Landing, Login, Register, Dashboard, Browse,
│   │   │   └── admin/          # MaterialDetails, Upload, MyUploads, Profile, 404/403
│   │   │                       # AdminDashboard/Pending/Materials/Users/Subjects
│   │   ├── context/            # AuthContext, ThemeContext (React Context API)
│   │   ├── hooks/              # useToast
│   │   ├── services/           # axios instance (withCredentials)
│   │   └── utils/              # formatting helpers
│   ├── index.html              # pre-paint theme script
│   └── package.json
├── server/                     # Express API
│   ├── src/
│   │   ├── config/             # env validation, DB connection
│   │   ├── models/             # User, Subject, Material (Mongoose)
│   │   ├── controllers/        # auth, users, subjects, materials, admin
│   │   ├── routes/             # /api/auth /api/users /api/subjects /api/materials /api/admin
│   │   ├── middleware/         # auth (JWT), adminOnly, upload (Multer), security, errors
│   │   ├── services/           # storage.js — Cloudinary OR local disk
│   │   └── app.js / server.js
│   ├── scripts/                # createAdmin.js, seedSubjects.js, startDevMongo.js
│   ├── tests/                  # Jest + Supertest (in-memory MongoDB)
│   └── package.json
└── README.md
```

---

## Prerequisites

- Node.js ≥ 18 (built and tested on Node 24)
- npm (or any package manager)
- A MongoDB database — free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster recommended
- (Optional for production) a free [Cloudinary](https://cloudinary.com) account for file storage — **or** skip it: with no Cloudinary env vars the server stores files on disk (fine for development, not recommended for production hosts with ephemeral disks)

## Installation

```bash
# PowerShell / any shell
cd mca-study-portal

# 1) Backend
cd server
npm install
copy .env.example .env        # PowerShell; in bash: cp .env.example .env
#   -> edit .env (see "Environment variables" below)

# 2) Frontend
cd ../client
npm install
copy .env.example .env        # leave VITE_API_URL empty for local dev
```

### Environment variables (server/.env)

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | yes | `development` / `production` / `test` |
| `PORT` | yes | API port (5000) |
| `MONGODB_URI` | yes | Atlas connection string |
| `CLIENT_URL` | yes | Frontend origin for CORS + cookies, e.g. `http://localhost:5173` |
| `JWT_SECRET` | yes | Long random string — **generate**: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN_DAYS` | no | Session length (default 7) |
| `MAX_FILE_SIZE_MB` | no | Upload cap (default 10) |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | optional | Set all three for Cloudinary; omit all for disk storage |
| `CLOUDINARY_FOLDER` | no | Cloudinary folder for uploads |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | for seeding | Used **only** by `npm run seed:admin` |
| `SEED_SUBJECTS` | no | `true` seeds starter MCA subjects on boot if none exist |

Client (`client/.env`, only needed for deployment): `VITE_API_URL=https://your-api.example.com` — leave empty in development; Vite proxies `/api` to `http://localhost:5000`.

### Deploying on Vercel (Services)

The root `vercel.json` deploys both apps as one Vercel project on one domain: `classmate-client` (Vite, `client/`) serves every path, and `classmate-api` (Express, `server/src/server.js`) serves `/api/*`. Because the browser talks to the API same-origin, leave `VITE_API_URL` unset. Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (your production domain), and the three `CLOUDINARY_*` vars in the project's environment variables. Cloudinary is required because function disk is not persistent. Also set `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD`: Vercel has no shell for `npm run seed:admin`, so the API creates that administrator automatically on its first request when the email does not exist yet. In MongoDB Atlas → Network Access, allow `0.0.0.0/0` because Vercel functions do not use fixed IPs. Redeploy after changing environment variables. Run `vercel dev` to start both services locally.

### Deploying on Render

Create a Render Blueprint from this repository and use `render.yaml`. It defines the frontend as a static site rooted at `client/` and the API as a Node web service rooted at `server/`, so each build runs where its `package.json` and npm lockfile are located. The frontend build also includes a rewrite for client-side routes.

After Render creates the services, set:

- Frontend `VITE_API_URL` to the API service's public URL, without a trailing slash (for example, `https://classmate-api.onrender.com`). This is used at build time.
- API `CLIENT_URL` to the frontend static site's public URL, without a trailing slash.
- API `MONGODB_URI` to your MongoDB Atlas connection string. Keep the generated `JWT_SECRET`; configure the Cloudinary credentials for persistent production file storage.

### MongoDB Atlas
Create a free cluster → Database Access → add a user (password auth) → Network Access → allow your app host's IPs → get the connection string (`Connect → Drivers`) → set as `MONGODB_URI`, e.g.
`mongodb+srv://USER:PASSWORD@cluster.xxxxx.mongodb.net/classmate?retryWrites=true&w=majority`. Keep the credentials out of the frontend — only the backend uses them.

### File storage
Cloudinary: Dashboard → copy the Cloud name, API key and API secret into the three env vars. Uploads are stored as **authenticated** (non-public) assets; students receive short-lived signed URLs only through the authorized `/materials/:id/file` endpoint. If you leave the vars empty, files live in `server/uploads/` (dev convenience).

---

## Running locally

**A. Quick start — no MongoDB installed** (the dev helper runs a disposable in-memory MongoDB):

```bash
# Terminal 1 — database
cd server
npm run mongo:dev            # keeps a mongod on mongodb://127.0.0.1:27017 (data wiped on exit)

# Terminal 2 — API
cd server
npm run seed:admin           # creates the admin from .env (ADMIN_EMAIL / ADMIN_PASSWORD)
npm run seed:subjects        # optional starter subjects
npm start                    # http://localhost:5000

# Terminal 3 — frontend
cd client
npm run dev                  # http://localhost:5173
```

**B. With your own MongoDB / Atlas:** skip `mongo:dev`, point `MONGODB_URI` at your server, and follow the same steps.

> HTTPS is enforced for cookies automatically when `NODE_ENV=production`; locally plain `http://localhost` works with `sameSite=lax` cookies. If port 5000 is taken, set `PORT` in `.env` to a free one.

## Connecting real MongoDB Atlas + Cloudinary credentials (when you have them)

Do not paste credentials into chat or commit them — put them straight into `server/.env` (locally) or into your host's environment-variable dashboard (Render/Vercel provide field-by-field secrets, no chat needed).

1. **Atlas** — create the free cluster → Database Access → add a user → Network Access → allow your IP → copy the connection string (`Connect → Drivers`) into `MONGODB_URI` in `server/.env`, replacing `<password>`.
2. **Cloudinary** (optional locally, required for Render) — Dashboard → copy Cloud name, API key, API secret into the three `CLOUDINARY_*` vars.
3. **Verify before starting the API:**
   ```bash
   cd server
   npm run check:config   # pings MongoDB with your URI and authenticates the Cloudinary keys
   ```
   It exits 0 on success and prints concrete fixes (wrong password vs unreachable Atlas, half-set Cloudinary keys, leftover `<password>` placeholders) otherwise.
4. **First boot on the new database** (fresh Atlas DB is empty):
   ```bash
   npm run seed:admin      # re-creates the admin from ADMIN_* env values
   npm run seed:subjects   # optional starter subjects
   npm start
   ```

The app is deliberately **not** wired to any disposable database by default: `MONGODB_URI` is empty until you fill it, and the API refuses to start (with a helpful message) while it is unset. The in-memory `npm run mongo:dev` helper remains available purely as an optional, data-free local playground.

## Creating the first administrator (securely)

```bash
cd server
npm run seed:admin
```

- Reads `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` **from `.env` only** — never hardcode them in source or the frontend.
- The script exits with an error if the email belongs to an existing student account.
- Change the password via the Profile page after first login. No API endpoint can create or elevate another admin (the `role` field is `immutable` server-side).

## Running the automated tests

```bash
cd server
npm test
```

21 Jest + Supertest tests against an in-memory MongoDB cover: registration validation, duplicate emails, invalid credentials, cookie session flow, role-tamper protection, student↔admin authorization (403s), upload validation (fake `.pdf` rejected by signature check), pending-until-approve visibility, self-approval prevention, cross-student edit/delete prevention, reject-with-reason → owner visibility, edit & resubmit, approval → visible in search, and authorized binary download.
Manual testing checklist:

1. Register a student (confirm → auto-login → dashboard).
2. Register a duplicate email → clear "already exists" error.
3. Wrong password → "Invalid email or password", limited to reasonable attempt rate.
4. Upload `notes.pdf` → status **pending**, appears in My Uploads but **not** in Browse.
5. Open second browser/incognito with another student → pending item invisible.
6. Try `PATCH /api/admin/...` as student (devtools) → 403.
7. Log in as admin → pending queue → download & inspect → reject with reason → reason shows on student's My Uploads page.
8. Approve a material → it appears in the other student's search with filters/keyword/sort; download works; after logout the download URL returns 401.
9. Admin → users → disable a student → that student's next request is rejected.
10. Theme toggle through every page in both modes; reload → theme persisted.
11. Resize from 320 px to 1440 px — no horizontal scroll; tables become cards on mobile.
12. Stop the backend → the UI shows a "Cannot reach the server" toast instead of crashing.

## Deployment (Vercel + Render + Atlas + Cloudinary)

1. **Database** — create the Atlas cluster, note the `MONGODB_URI`, allow access (or 0.0.0.0/0 with strong user password), DB name `classmate`.
2. **Files** — create a Cloudinary account; copy cloud name / API key / API secret.
3. **Backend** (Render → New Web Service):
   - Repo root dir `server`, build `npm install`, start `npm start`.
   - Env: `NODE_ENV=production`, `MONGODB_URI`, `CLIENT_URL=https://your-frontend.vercel.app`, `JWT_SECRET=<fresh random>`, `JWT_EXPIRES_IN_DAYS`, `MAX_FILE_SIZE_MB`, and the three `CLOUDINARY_*` vars (**required** here — Render's disk is ephemeral).
   - Render serves HTTPS automatically; cookies become `Secure; SameSite=None` for the cross-site Vercel↔Render setup. Set `CLIENT_URL` to your exact frontend origin (no trailing slash).
   - One-off shell on Render → `npm run seed:admin` with the `ADMIN_*` env vars set.
4. **Frontend** (Vercel → import repo, root dir `client`):
   - Build `npm run build`, output dir `dist`.
   - Env: `VITE_API_URL=https://your-api.onrender.com`.
5. **CORS/CSRF** — already configured to accept exactly `CLIENT_URL` and to reject foreign-Origin unsafe requests; nothing extra needed.
6. **Test the deployment** — register, upload, approve (admin from the seeded account), search, download on a phone; check the browser console for cookie/CORS errors.
7. **Custom domain** — Vercel: Settings → Domains → add and follow DNS instructions, then update Render's `CLIENT_URL` to the new domain so CORS/cookies keep working.

> This repository was not deployed by the agent — do your own deploy and the checklist in step 6 before considering it live.

## Common errors

| Symptom | Cause / fix |
|---|---|
| `Missing required environment variable: MONGODB_URI` | Copy `.env.example` to `.env` and fill it in. |
| `JWT_SECRET is required` | Generate a random secret (command above) and put it in `.env`. |
| `EADDRINUSE` on start | Port taken — change `PORT` in `.env`. |
| MongoDB `ECONNREFUSED` (local dev) | Start `npm run mongo:dev` or fix your `MONGODB_URI`. |
| Login loops back / `401` everywhere | Cookie blocked on cross-origin HTTPS — ensure `CLIENT_URL` matches the real frontend origin exactly and both hosts use HTTPS. |
| CORS error in browser console | `CLIENT_URL` mismatch (trailing slashes are not allowed on the env). |
| `File failed the content signature check` | File renamed/unsupported — the server checks real file magic bytes. |
| `Failed to connect to Cloudinary` on upload | The three `CLOUDINARY_*` vars must all be set (or all empty for disk mode). |
| Big screen test fails on login on iOS Safari | SameSite=None cookies need HTTPS — do not test `localhost` frontends against a production backend. |
