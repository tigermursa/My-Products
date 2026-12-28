# SECURITY.md — Product Vault controls & follow-ups

## Controls in place

**Transport / headers**
- `helmet` on every response (CSP `default-src 'none'`, images limited to
  self/data/Cloudinary, frame-ancestors none), `x-powered-by` disabled,
  compression enabled, JSON bodies capped at 100 kb.
- CORS: only `CLIENT_ORIGIN` origins (comma-separated) are allowed; no
  wildcard in production, and the server refuses to boot in production
  without `CLIENT_ORIGIN`. No-Origin requests (health checks) still work.

**Input validation** (zod, at the route boundary, unknown fields rejected)
- Register: name 2–80, valid email, password 8+ chars with a letter and a
  digit (max 72 for bcrypt). Login: valid email, non-empty password.
- Products: name 1–200, finite non-negative price, purchase date not in the
  future, warranty/guarantee bounded ints (years ≤ 50, months ≤ 600,
  days ≤ 18250), image URL must be `''` or a valid URL. Search `q` ≤ 200 chars.
- `:id` params validated with `mongoose.isValidObjectId` → malformed ids are
  a 400, never a 500. Search input is regex-escaped before use.
- All failures return `{ message }` with 400; no stack traces reach clients
  (production messages are generic). Unknown routes return
  `404 { message: "Not found" }`.

**Auth**
- `JWT_SECRET` must be present and ≥ 32 chars or the server exits at startup.
  Tokens carry `iss`/`aud` claims, verified on every request; 7-day expiry
  (30 days with "remember me"). Tokens minted before this hardening are
  rejected and users sign in again.
- Passwords hashed with bcrypt at 12 rounds; emails normalized
  (trim + lowercase). Login failures are generic ("Invalid email or
  password.") to prevent user enumeration, and a dummy compare path is not
  used — note the theoretical timing difference remains.
- Per-user scoping: every product query includes `{ owner: req.userId }`.
- Optional dual credential (`COOKIE_AUTH=true`): the JWT is also issued as an
  `httpOnly`, `Secure` (production), `SameSite=Lax` cookie; Bearer auth keeps
  working. `POST /auth/logout` clears the cookie.

**Rate limiting** (`express-rate-limit`, standard headers)
- Global: 300 req / 15 min / IP. Auth: 10 req / 15 min / IP.
  Upload: 20 req / hour / user.

**Uploads**
- 5 MB cap, JPEG/PNG/WebP only: mimetype **and** extension must agree, and
  magic bytes are sniffed before anything reaches Cloudinary. Files are held
  in memory only; the client filename is never used for storage. Missing
  Cloudinary config returns a clean 503.

**Data**
- Password/answer hashes are `select: false`; indexes exist for owner-scoped
  listing/search and the unique email. Auth-scoped GETs and `/health` send
  `Cache-Control: no-store`.

## Known follow-ups / residual risks

1. **Cookie rollout**: if `COOKIE_AUTH` is enabled for browser clients, add a
   CSRF defence (e.g. custom-header requirement on state-changing cookie
   requests, or a double-submit token). `SameSite=Lax` alone is not complete
   CSRF protection. The current client uses Bearer + storage, so this is not
   yet reachable from the UI.
2. **Rate-limit store** is in-memory per process: limits reset on restart and
   are per-instance when scaled horizontally. Move to a shared store (e.g.
   Redis) if deployed with replicas. `trust proxy` is set to 1 — keep it
   accurate for your deployment topology.
3. **Password policy** only applies to new/reset passwords; accounts created
   under the old 6-char minimum can still log in. Consider forcing a reset
   for those accounts if that matters.
4. **Login timing**: unknown-email logins skip the bcrypt compare, so response
   timing can hint at account existence despite the generic message. A dummy
   hash compare would close this.
5. **Token storage**: the Bearer token lives in web storage (XSS-exposed).
   The cookie mode above is the natural migration path (see follow-up 1).
6. **Security-question reset** is inherently weak (answers are low-entropy);
   it's rate-limited with the rest of `/auth/*`. Email-based reset tokens
   would be stronger.
7. Run behind HTTPS in any non-localhost deployment; `Secure` cookies and HSTS
   assume it.
