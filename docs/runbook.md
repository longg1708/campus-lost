# Runbook – CampusLost (Team 10)

## Service overview
- **Frontend URL:** `https://<your-vercel-app>.vercel.app` *(update after Vercel deploy)*
- **Backend URL:** `https://<your-render-service>.onrender.com` *(update after Render deploy)*
- **Health check:** `GET https://<your-render-service>.onrender.com/health` (expected: `200 {"status":"ok","db":"ok"}`)
- **Hosting:** Vercel (static Vite React build) / Render (Node.js Express web service)
- **Database:** Neon or Supabase (managed PostgreSQL, free tier)
- **Owners (on-call this week):** Trần Hồng Quân (`DE180166` – Security & DevOps lead), Nguyễn Lê Tiểu Long (`DE191106` – Tech lead)

## Run locally
```bash
cp .env.example server/.env
npm install
cd server && npx prisma migrate dev --name init && cd ..
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000` (health check: `http://localhost:3000/health`)

## Environment variables
| Name | Where set | Purpose |
|------|-----------|---------|
| `DATABASE_URL` | Render env (PostgreSQL URI) / local `server/.env` (SQLite) | Prisma database connection string |
| `JWT_SECRET` | Render env (random ≥ 32 chars) / local `server/.env` | Signs and verifies JWT auth tokens (server fails fast if missing or < 16 chars) |
| `CORS_ORIGIN` | Render env (`https://<your-vercel-app>.vercel.app`) | Whitelisted frontend origin allowed by CORS |
| `PORT` | Render auto-sets / local `3000` | HTTP port for Express server |
| `VITE_API_URL` | Vercel env (`https://<your-render-service>.onrender.com`) | Backend API base URL used by the React client |

## Deploy
1. **Database (Neon or Supabase):** Create a free PostgreSQL project and copy the pooled connection string (`DATABASE_URL`).
2. **Backend (Render):**
   - New → **Web Service** → connect `https://github.com/longg1708/campus-lost` (branch `main`).
   - **Root Directory:** leave blank (repo root).
   - **Build Command:** `npm ci && npm run db:deploy:pg -w server && npm run build -w server`
   - **Start Command:** `npm run start -w server`
   - Set environment variables: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`.
3. **Frontend (Vercel):**
   - Import `longg1708/campus-lost` → **Root Directory:** `client` → Framework: **Vite**.
   - Set environment variable: `VITE_API_URL=https://<your-render-service>.onrender.com`.
4. **Verify deploy succeeded:**
   - Open `https://<your-render-service>.onrender.com/health` → must return `200 {"status":"ok","db":"ok"}`.
   - Open `https://<your-vercel-app>.vercel.app` on a phone and create/resolve/delete a post.
   - Merging any PR into `main` automatically triggers redeploy on both Render and Vercel.

## Roll back
1. **Render (Backend):** Open Render Dashboard → *Events / Deploys* → find the last green deploy → click **Rollback to this deploy** (takes ~1–2 minutes).
2. **Vercel (Frontend):** Open Vercel Dashboard → *Deployments* → click `...` on the previous working deployment → **Instant Rollback**.
3. **Git (if caused by bad code on `main`):** Create a revert PR (`git revert <bad-commit-sha>`) and merge to `main`.

## Known issues / common alerts
| Symptom | Likely cause | First action |
|---------|-------------|--------------|
| First request takes 30–60 s after idle | Render free tier spins down idle services | Wait for wake-up; open `/health` 5 minutes before Demo Day |
| `/health` returns `503 {"status":"error","db":"unreachable"}` | Wrong `DATABASE_URL` or paused DB | Check Render logs filtered by `"level":50` and verify `DATABASE_URL` in Render env |
| Server fails to start immediately | Missing `DATABASE_URL` or `JWT_SECRET` (< 16 chars) | Read startup log (`Missing required environment variables`) and set env var in Render |
| Browser shows CORS error; `/health` is `200` | `CORS_ORIGIN` mismatch (trailing slash or wrong domain) | Match `CORS_ORIGIN` in Render to exact Vercel origin (no trailing `/`) |
| Frontend fails to load data; backend logs are silent | Wrong `VITE_API_URL` in Vercel | Check browser Network tab URL, fix `VITE_API_URL` in Vercel and redeploy |
