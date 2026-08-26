# Product Vault — frontend

React 19 + TypeScript (Vite 8) + Tailwind CSS v4. This is the client for the
Product Vault app. The Express + MongoDB API lives in [`../server`](../server).

## Run

```bash
npm install
npm run dev      # http://localhost:5173
```

Set `VITE_API_URL` in `.env` to point at the API (defaults to
`http://localhost:5000/api`). Accounts, the vault and image uploads all require
the backend running. See the [root README](../README.md) for full setup,
environment variables and the API reference.

## Scripts

- `npm run dev` — start the dev server
- `npm run build` — type-check and build for production
- `npm run preview` — preview the production build
- `npm run lint` — run oxlint
