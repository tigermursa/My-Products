# Product Vault

We buy so many things in daily life, then forget when the warranty ends or how
long we've owned them. **Product Vault** is a personal web app for remembering
what you own: add each purchase with its price, purchase date, warranty and
guarantee, and the app tracks the expiry dates, the time left, and how long
each thing has been yours — all in a fast, mobile-friendly interface.

Each person signs in with their own email and password and gets a **private
vault** — you only ever see your own products.

- **Frontend:** React 19 + TypeScript (Vite 8), Tailwind CSS v4, Axios, react-hot-toast — in [`my-product/`](./my-product)
- **Backend:** Express + TypeScript, MongoDB (Mongoose), JWT auth (bcrypt), optional Cloudinary uploads — in [`server/`](./server)

---

## What it does

- **Landing page** for new visitors explaining what the app is for, with sign-up / log-in.
- **Accounts** — register with name, email and password. Passwords are hashed with bcrypt; sessions use a JWT held by the browser. Your vault is private to you.
- **Add products** — with or without a photo. Skip the image and a clean placeholder is shown automatically.
- **Warranty & guarantee as real durations** — enter any length in **years / months / days** (e.g. *5 years 2 months*). Each can be toggled on or off. The app computes the exact expiry date and the time remaining.
- **Three-state status** — every card glows by warranty state: **green** while active, **amber** when it expires within 30 days, quiet **red** once expired. Items with no warranty stay neutral.
- **"Owned for" tracking** — a corner badge (`Today`, `5d`, `3m`, `1y`) plus a full "owned for" duration in the detail view.
- **Instant search** — filter your collection by name as you type.
- **Sort** — newest ⇄ oldest by purchase date.
- **Edit & delete** — update any product in a modal, or delete it with a confirm prompt.
- **Responsive** — designed to work well on a phone as much as a laptop.

---

## Prerequisites

- **Node.js 20+** (built and tested against Node 22)
- A **MongoDB** instance — local (`mongodb://localhost:27017`) or MongoDB Atlas
- A **Cloudinary** account — *optional*, only needed if you want to upload product photos

---

## 1) Backend setup (`server/`)

```bash
cd server
npm install
cp .env.example .env      # then fill in the values below
npm run dev               # starts http://localhost:5000 with live reload
```

`server/.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | — | API port (default `5000`) |
| `CLIENT_ORIGIN` | — | Allowed CORS origin(s), comma-separated. Vite dev is `http://localhost:5173` |
| `MONGODB_URI` | **yes** | MongoDB connection string |
| `JWT_SECRET` | **yes** | Long, random string used to sign login tokens |
| `CLOUDINARY_CLOUD_NAME` | optional | From your Cloudinary dashboard (for photo uploads) |
| `CLOUDINARY_API_KEY` | optional | From your Cloudinary dashboard |
| `CLOUDINARY_API_SECRET` | optional | From your Cloudinary dashboard |

Leave the Cloudinary values blank to run without image hosting — products simply
use the placeholder image. Other scripts: `npm run build` (compile to `dist/`),
`npm start` (run the build), `npm run typecheck`.

## 2) Frontend setup (`my-product/`)

```bash
cd my-product
npm install
npm run dev               # starts http://localhost:5173
```

`my-product/.env` (already created with the default):

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Base URL of the API, e.g. `http://localhost:5000/api` |

Then open **http://localhost:5173**, click **Create your free vault**, register
an account, and add your first product.

---

## API reference

Base path: `/api`. All `/products` routes require a `Authorization: Bearer <token>`
header (the token is returned by register/login) and are scoped to the signed-in
user.

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | — | `{ name, email, password }` → `{ token, user }` |
| `POST` | `/auth/login` | — | `{ email, password }` → `{ token, user }` |
| `GET` | `/auth/me` | Bearer | Current user — used to restore a session |
| `GET` | `/products?q=` | Bearer | Your products, newest first; optional `q` filters by name |
| `POST` | `/products` | Bearer | Create a product (JSON, see shape below) |
| `PUT` | `/products/:id` | Bearer | Update one of your products |
| `DELETE` | `/products/:id` | Bearer | Delete one of your products |
| `POST` | `/upload` | Bearer | `multipart/form-data` with an `image` field → `{ url }` |
| `GET` | `/health` | — | `{ status: "ok" }` |

### How auth works

Registration and login return a **JWT** signed with `JWT_SECRET` (7-day expiry).
The frontend stores the token (and a cached copy of your profile) in
`localStorage` and sends it as `Authorization: Bearer <token>` on every request
via an Axios interceptor. The server verifies the token on protected routes and
attaches your user id, which scopes every product query to `{ owner: <you> }` —
so no user can read or modify another user's items. If a token is rejected
(expired/invalid) the client clears it and returns you to the landing page.
Because it's stateless, there are no server-side sessions to manage. **Run
behind HTTPS if you deploy beyond localhost.**

### Product shape

`warranty` and `guarantee` are each a duration measured from `purchaseDate`, or
`null` when there's no coverage. The expiry date and remaining time are derived
on the client.

```jsonc
{
  "_id": "…",
  "owner": "…",                    // the user's id
  "name": "Sony WH-1000XM5",
  "price": 399,
  "purchaseDate": "2024-05-01T00:00:00.000Z",
  "warranty":  { "years": 2, "months": 0, "days": 0 },  // or null
  "guarantee": { "years": 1, "months": 0, "days": 0 },  // or null
  "imageUrl": "https://res.cloudinary.com/…",           // "" → placeholder shown
  "createdAt": "…",
  "updatedAt": "…"
}
```

---

## Project layout

```
My-Porduct/
├── my-product/        # React + TS frontend (Vite)
│   └── src/
│       ├── api/        # Axios client + JWT token/session handling
│       ├── components/ # Landing, AuthModal, ProductCard/Grid/Modal,
│       │               # ProductFormModal, SearchBar, SortToggle, EmptyState…
│       ├── types/      # Product + auth types
│       ├── utils/      # date/duration/money helpers (expiry, status, "owned for")
│       ├── App.tsx     # auth gate, session restore, search, sort, CRUD wiring
│       └── index.css   # Tailwind v4 + dark-aurora theme + glow/modal animations
└── server/            # Express + TS backend
    └── src/
        ├── config/     # db + cloudinary
        ├── lib/        # JWT sign/verify
        ├── middleware/ # requireAuth (Bearer), multer upload
        ├── models/     # User, Product (Mongoose)
        ├── routes/     # auth, products, upload
        ├── app.ts      # express app + CORS + error handling
        └── server.ts   # env load, DB connect, listen
```

Run the backend first, then the frontend. Enjoy your vault.
