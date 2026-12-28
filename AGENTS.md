# AGENTS.md — Product Vault

Guidance for coding agents working in this repo. Read this before changing
anything; do not break the API contract (§5) or per-user scoping (§6) without
updating every consumer in the same change.

## 1. Overview

Product Vault is a personal product catalogue: each user tracks what they own
(name, price in BDT, purchase date, optional photo) plus warranty/guarantee
durations, with derived expiry status and "time owned". Every record is
private to its owner.

```
My-Porduct/
├── my-product/   # React 19 + TS frontend (Vite 8, Tailwind v4) — port 5173
└── server/       # Express + TS API (Mongoose/MongoDB, JWT) — port 5000
```

## 2. Stack & scripts

**Server** (`server/package.json`): Express 4, Mongoose 8, `jsonwebtoken`,
`bcryptjs`, `multer` (memory storage → Cloudinary), `cors`, `dotenv`, plus
`helmet`, `compression`, `express-rate-limit`, `zod`.

```bash
cd server && npm install && cp .env.example .env   # fill in §7 values
npm run dev        # tsx watch, http://localhost:5000
npm run typecheck  # tsc --noEmit
npm run build      # tsc → dist/
npm start          # node dist/server.js  (run from server/ so dotenv finds .env)
```

**Client** (`my-product/package.json`): React 19, Vite 8, Tailwind CSS v4
(`@tailwindcss/vite`), Axios, `react-hot-toast`. No router, no state library,
no animation library — animations are CSS transitions/keyframes (§9).

```bash
cd my-product && npm install
npm run dev        # http://localhost:5173
npm run build      # tsc -b && vite build
npm run lint       # oxlint
```

## 3. Architecture

- `server/src/server.ts` — loads dotenv, **validates env (fail-fast)**,
  connects DB, listens. `validateEnv()` throws on missing `MONGODB_URI` /
  `JWT_SECRET`, a secret < 32 chars, or production without `CLIENT_ORIGIN`.
- `server/src/app.ts` — helmet (CSP allows Cloudinary images + configured
  client origins), compression, CORS (§7), JSON body limit 100 kb, global
  rate limit, routes, 404 + central error handler (`middleware/errorHandler.ts`:
  never leaks stacks; production clients get a generic message).
- `server/src/lib/validation.ts` — the single place for zod schemas.
  `validate(schema, 'body'|'query')` parses at the route boundary and rejects
  unknown fields; `validateObjectId` turns malformed `:id`s into 400.
- `server/src/middleware/` — `auth.ts` (requireAuth), `upload.ts` (multer,
  5 MB, JPEG/PNG/WebP only + magic-byte sniffing), `rateLimit.ts`.
- `server/src/routes/` — `auth.ts`, `products.ts`, `upload.ts`.
- Client: `src/api/client.ts` (Axios instance, token/user storage, 401
  interceptor), `src/App.tsx` (auth gate + vault), `src/components/*`,
  `src/utils/time.ts` (all date/duration/money derivation), `src/utils/image.ts`
  (Cloudinary variant URLs).

## 4. Data model

- **User**: `name`, `email` (unique index, lowercased+trimmed), `passwordHash`
  (bcrypt, `select: false`), `securityQuestion`,
  `securityAnswerHash` (bcrypt of lowercased+trimmed answer, `select: false`).
- **Product**: `owner` (ObjectId ref User, indexed), `name`, `price`,
  `purchaseDate`, `warranty`/`guarantee` = embedded `{years, months, days}` or
  `null`, `imageUrl` (`''` → placeholder shown client-side), timestamps.
  Indexes: `{owner, purchaseDate:-1, createdAt:-1}` (list order),
  `{owner, name}` (search). Expiry/remaining are **derived on the client**
  (`utils/time.ts`), never stored.

## 5. API contract

Base `/api`. **All errors are `{ message: string }`** with a sensible status
(400 validation, 401 auth, 404 missing/not-found, 409 conflict, 503 upload
unconfigured). Auth-scoped GETs send `Cache-Control: no-store`; `/api/health`
too.

| Method | Endpoint | Auth | Notes |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | — | `{name(2–80), email, password(8+, letter+digit), securityQuestion, securityAnswer(2+), remember?}` → `201 {token, user}`; duplicate email `409` |
| `POST` | `/auth/login` | — | `{email, password(1+), remember?}` → `{token, user}`; failures are generic `401 "Invalid email or password."` |
| `POST` | `/auth/logout` | — | Clears the optional cookie (§6); Bearer clients just discard the token |
| `POST` | `/auth/forgot/question` | — | `{email}` → `{question}` |
| `POST` | `/auth/reset` | — | `{email, answer, password(8+ rule), remember?}` → `{token, user}` |
| `GET` | `/auth/me` | Bearer/cookie | `{user}` (session restore) |
| `GET` | `/products?q=` | Bearer/cookie | **Default: bare `Product[]`** (newest purchase first). `q` max 200 chars, regex-escaped, case-insensitive name match |
| `GET` | `/products?page=&limit=` | Bearer/cookie | Opt-in pagination (either param triggers it): `{items, total, page, limit}`, `limit` default 24, max 100 |
| `POST` | `/products` | Bearer/cookie | `201 Product`. Body: `name` 1–200, `price` finite ≥ 0, `purchaseDate` valid date **not in the future**, `warranty`/`guarantee` null or `{years≤50, months≤600, days≤18250}` ints (all-zero normalizes to `null`), `imageUrl` `''` or URL |
| `PUT` | `/products/:id` | Bearer/cookie | Same body; malformed id → `400`, someone else's/missing → `404` |
| `DELETE` | `/products/:id` | Bearer/cookie | `{success:true, id}`; malformed id → `400` |
| `POST` | `/upload` | Bearer/cookie | multipart `image` (JPEG/PNG/WebP, ≤ 5 MB, magic bytes checked) → `201 {url}`; Cloudinary unconfigured → `503` |
| `GET` | `/health` | — | `{status:"ok"}` |

Unknown body/query fields are **rejected** (zod `.strict()`), not stripped.
Every product query is scoped `{ owner: req.userId }` — never query by `_id`
alone.

## 6. Auth

- Passwords: bcrypt **12 rounds**. New/reset passwords need 8+ chars with a
  letter and a number (legacy shorter passwords still *login*, they just can't
  be re-set to a weak one). Emails normalized (trim+lowercase) everywhere.
- JWT: `iss: product-vault`, `aud: product-vault-api`, 7-day expiry (30d with
  `remember`). **Tokens issued before the iss/aud hardening are rejected** —
  users simply sign in again.
- Client keeps the token in `localStorage` ("remember me") or `sessionStorage`
  and sends `Authorization: Bearer …`; `/auth/me` restores the session on load.
- **Optional cookie mode** (`COOKIE_AUTH=true`, off by default): login/register/
  reset also set an `httpOnly`, `Secure` (production), `SameSite=Lax` `pv_token`
  cookie, and `requireAuth` accepts Bearer **or** cookie. Enabling it also turns
  on CORS `credentials`. Bearer keeps working either way. If you roll this out
  to the browser client, a CSRF token strategy is still needed — see
  `SECURITY.md`.

## 7. Environment variables

Server (`server/.env`, see `server/.env.example`):

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | **yes** | MongoDB connection string (fail-fast if absent) |
| `JWT_SECRET` | **yes** | ≥ 32 chars, e.g. `openssl rand -hex 32` (fail-fast if weak/absent) |
| `PORT` | — | Default `5000` |
| `CLIENT_ORIGIN` | prod: **yes** | Comma-separated allowed CORS origins; dev default allows `http://localhost:5173`. Never `*` in production |
| `NODE_ENV` | — | `production` enables Secure cookies, generic errors, strict CORS |
| `COOKIE_AUTH` | — | `true` enables the dual Bearer+cookie mode (§6) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | optional | Blank → `/upload` returns 503, everything else works |

Client (`my-product/.env`): `VITE_API_URL` (default `http://localhost:5000/api`).

## 8. Rate limits & security controls

Global 300/15 min/IP; `/auth/*` 10/15 min/IP; `/upload` 20/hour/user.
See `SECURITY.md` for the full list and known follow-ups.

## 9. Frontend notes

- **Search**: input state is instant; the *filter* uses a 250 ms debounced
  query (`App.tsx`) with a spinner in `SearchBar`. Initial load is abortable
  (`AbortController` passed to `fetchProducts(signal)`).
- **Code splitting**: `AuthModal`, `ProductFormModal`, `ProductModal` are
  `React.lazy`; Landing/App shell stay eager. Main bundle ≈ 95 KB gzip
  (React baseline).
- **Images**: `utils/image.ts` rewrites Cloudinary URLs to `w_400` (cards,
  `srcset` 400/800) / `w_1200` (detail); `loading="lazy"`, `decoding="async"`,
  explicit dimensions.
- **UX**: skeleton grid, distinct empty vs no-results states, custom
  `ConfirmDialog` for delete, optimistic delete/edit with revert + toast,
  inline field errors mirroring server rules, error boundary at the root.
- **Accessibility**: modals use `useDialogA11y` (focus trap, initial focus,
  restore on close) + ESC + scroll-lock; status is never colour-only (chip
  text like "Warranty · Expired"); sort button has `aria-pressed`; ≥44px
  touch targets on key controls.
- **Animations**: CSS only (transform/opacity, 150–350 ms). Card entrance is
  a staggered `animate-rise` (fill `backwards` so hover lifts still work),
  modals fade+scale, toasts slide via react-hot-toast. Everything is disabled
  under `prefers-reduced-motion: reduce`. Do not animate on search keystrokes.

## 10. Guardrails & verification

- TypeScript strict: no `any` dumps, no `@ts-ignore` without a comment.
- Never commit `.env` files or secrets. Keep the dark-aurora theme.
- After any change: `cd server && npm run typecheck && npm run build`, then
  `cd my-product && npm run build`. Smoke test: register → login → add
  (with/without image) → edit → delete → search → sort → logout → re-login.
- Prefer small, single-concern changes; update this file and `SECURITY.md`
  when the contract or controls change.
