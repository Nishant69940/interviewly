# GitHub Handoff & Live Deployment Guide

This guide walks through uploading **Interviewly** to GitHub and deploying it to a live HTTPS URL at **₹0 hosting cost**.

> **Important Runtime Requirement:** The SQL & Query-Plan Studio uses Node.js's built-in `node:sqlite` module, so both local runs and cloud deploys require **Node.js 22.5+** (Node `22.x`). This is already declared in `package.json` (`"engines": { "node": ">=22.5.0" }`).

---

## Part 1: Upload to GitHub

1. Unzip `interviewly-handoff.zip` and open the `interviewly` folder in your terminal.
2. Verify it runs cleanly on your machine first:
   ```bash
   cp .env.example .env
   npm install
   npm run setup
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) and confirm `/api/health` returns `{"status":"ok"}`.
3. Create a new empty repository on [github.com/new](https://github.com/new) (e.g., `interviewly`). Do **not** initialize with README or `.gitignore` (both are already included).
4. Push the project (`.gitignore` automatically excludes `node_modules/`, `.next/`, `.env`, and `prisma/dev.db`):
   ```bash
   git init
   git branch -M main
   git add .
   git commit -m "Initial commit: Interviewly AI technical mock interview & SQL studio"
   git remote add origin https://github.com/<your-username>/interviewly.git
   git push -u origin main
   ```

---

## Part 2: Deploy Live (Pick Option A or Option B)

### Option A — Render Web Service (Fastest · Zero Database Rewrite)

Render runs a persistent Node 22 server, so **SQLite works out of the box** without editing `prisma/schema.prisma`.

1. Sign in at [render.com](https://render.com) → **New + → Web Service** → connect your GitHub `interviewly` repo.
2. Configure the service:
   - **Runtime**: `Node`
   - **Build Command**:
     ```bash
     npm install && npx prisma db push && npm run db:seed && npm run build
     ```
   - **Start Command**:
     ```bash
     npm run start
     ```
3. Add **Environment Variables**:
   - `NODE_VERSION` = `22.14.0`
   - `DATABASE_URL` = `file:./dev.db`
   - `JWT_SECRET` = any strong 32+ char random string (`openssl rand -hex 32`)
   - `LLM_MODE` = `mock` *(or `live` with `LLM_BASE_URL`, `LLM_MODEL`, and `LLM_API_KEY`)*
4. Click **Deploy Web Service**. Once live, open `https://<your-service>.onrender.com/api/health`.

*(Note: On Render's free tier, the filesystem resets when the instance redeploys, so the build command automatically re-seeds the demo accounts & question bank cleanly.)*

---

### Option B — Vercel + Neon PostgreSQL (Best Permanent Free HTTPS URL)

Vercel is serverless (no local SQLite disk), so switch Prisma to free **Neon PostgreSQL**:

1. **Create a Free Neon DB**:
   - Sign up at [neon.tech](https://neon.tech) and create a project in `ap-south-1` (Mumbai).
   - Copy the pooled PostgreSQL connection string (`postgresql://...?sslmode=require`).
2. **Switch Prisma Provider**:
   In `prisma/schema.prisma`, change line 6 from `"sqlite"` to `"postgresql"`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
   Push the schema and seed Neon once from your terminal:
   ```bash
   DATABASE_URL="<your-neon-url>" npx prisma db push
   DATABASE_URL="<your-neon-url>" npm run db:seed
   ```
   Commit and push `prisma/schema.prisma` to GitHub.
3. **Import in Vercel**:
   - Open [vercel.com/new](https://vercel.com/new) and import your GitHub `interviewly` repo.
   - Under **Settings → General → Node.js Version**, select **22.x**.
   - Add **Environment Variables**:
     - `DATABASE_URL` = your Neon PostgreSQL URL
     - `JWT_SECRET` = output of `openssl rand -hex 32`
     - `LLM_MODE` = `mock` *(or `live` + `LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY`)*
   - `postinstall` automatically runs `prisma generate`, so default `next build` works cleanly.
4. Click **Deploy** and verify `https://<your-app>.vercel.app/api/health` returns `{"status":"ok","database":"connected"}`.

---

## Part 3: Viva Day Backup Checklist

- Keep `LLM_MODE="mock"` as a zero-cost offline fallback — and even in `LLM_MODE="live"`, any API timeout or quota limit degrades automatically to the local Hybrid TF-IDF NLP evaluator without crashing.
- Test `npm test` (24 unit tests) and `npm run test:e2e` (65 end-to-end assertions) locally before submission.
- Record a 3-minute screen capture of the full Student + SQL Studio + Blind Rating flow in case college Wi-Fi drops during evaluation.
