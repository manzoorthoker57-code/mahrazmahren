# Kashmir Vivah — Kashmiri Matrimonial Platform

**Kashmir Vivah** is a full-stack, security-hardened matrimonial platform tailored for Kashmiri families worldwide. Built with **Next.js 16 (App Router + Turbopack)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Prisma ORM on Supabase PostgreSQL**, the codebase cleanly separates UI views (`frontend/`) from API handlers, business logic, and database services (`backend/`), wired through Next.js App Router entrypoints (`src/`).

---

## Folder Architecture

```text
mahrazmahren/
├── frontend/                   # Client UI, styles, reusable components & views
│   ├── components/             # Navbar, Footer, MobileNav, BrandLogo, Toaster, ProfileCard, ProfileActions
│   ├── lib/                    # brand.ts (single brand config), constants.ts, api-client.ts, toast-bus.ts
│   ├── styles/                 # globals.css (Kashmir Heritage atelier theme & CSS transitions)
│   └── views/                  # Page views (home, auth, discover, profiles, dashboard, pricing, admin, legal)
├── backend/                    # Server APIs, Prisma database, auth, security & data loaders
│   ├── api/                    # 27 hardened REST route handlers (auth, admin, profile, interests, chat, upgrades)
│   ├── lib/                    # api-auth.ts, auth.ts, prisma.ts, rate-limit.ts, compatibility.ts, register-handler.ts
│   ├── prisma/                 # schema.prisma (PostgreSQL), schema.postgresql.prisma, seed.ts
│   ├── services/               # Server-side SSR data services (site, discovery, dashboard, admin)
│   └── proxy.ts                # Request proxy auth & route guard logic
├── src/                        # Thin Next.js App Router wrappers
│   ├── app/                    # Page routes & /api/* re-exports
│   └── proxy.ts                # Active Next.js 16 proxy entrypoint
├── tests/                      # Automated integration & security test suite (platform.test.ts)
├── prisma.config.ts            # Points Prisma CLI to backend/prisma/schema.prisma
├── .env.example                # Environment variable template
└── package.json                # Unified scripts for running, building, linting & testing
```

---

## How to Start Backend & Frontend

This project runs **both the frontend (`frontend/`) and the backend (`backend/api/*`, SSR services & Prisma ORM)** together inside one unified Next.js full-stack runtime on **`http://localhost:3000`** — you do not need to run two separate servers or open a second terminal.

### Prerequisites
- **Node.js** `20+` and **npm**

### 1. First-Time Setup (Backend Database + Dependencies)

1. Install packages:
   ```powershell
   npm install
   ```

2. Ensure `.env` exists in the project root (copy `.env.example` if needed) with your Supabase PostgreSQL strings:
   ```env
   DATABASE_URL="postgresql://[ROLE].[PROJECT-REF]:[PASSWORD]@[POOLER-HOST]:6543/postgres?pgbouncer=true&connection_limit=5&sslmode=require"
   DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@[POOLER-HOST]:5432/postgres?sslmode=require"
   NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT-REF].supabase.co"
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="[PUBLISHABLE-KEY]"
   JWT_SECRET="replace-with-a-strong-32-character-secret"
   NEXT_PUBLIC_APP_URL="http://localhost:3000"
   NODE_ENV="development"
   ```

3. Generate the **Backend** Prisma Client (and push schema if initializing a brand-new database):
   ```powershell
   npx prisma generate
   ```
   *(If syncing schema changes from CLI, ensure `DIRECT_URL` uses your migration owner password and run `npx prisma db push`, or apply SQL migrations via Supabase MCP / SQL Editor.)*

4. *(Optional — Fresh Database Only)* Seed initial plans, admin accounts, and sample profiles:
   > **Warning:** `npm run seed` clears existing database tables before inserting sample records. Skip this if your Supabase database already contains user data.
   ```powershell
   npm run seed
   ```

---

### 2. Start the Full-Stack App (Backend + Frontend Together)

#### Development Mode (Recommended)
Starts the **Frontend** pages + **Backend API** routes (`/api/*`) + **Supabase PostgreSQL / Prisma** data layer on port `3000`:
```powershell
npm run dev
```
Open **http://localhost:3000** in your browser.

#### Production Preview Mode
Build the optimized bundle first, then start the Next.js server:
```powershell
npm run build
npx next start
```

> **Inspecting Database Tables Directly:** To browse or edit database records visually through Prisma Studio:
> ```powershell
> npx prisma studio
> ```

---

### 3. Verification & Quality Commands

| Command | Description |
| :--- | :--- |
| `npm test` | Runs all automated backend, security, approval, and interceptor tests (`tests/platform.test.ts`) |
| `npx tsc --noEmit` | Runs strict TypeScript type-checking across `src/`, `frontend/`, `backend/`, and `tests/` |
| `npm run lint` | Runs ESLint across the entire repository |
| `npm run build` | Builds all 39 routes and validates production readiness |

---

## Key Project Features

### 1. Signup Verification & Admin Approval Workflow
- **Mandatory Admin Approval:** New registrations (`POST /api/auth/register` / `POST /api/register`) enter the `PENDING_APPROVAL` queue (`PENDING_REVIEW` profile state) and do not receive a session until approved.
- **Role-Aware Guardian Signups:** Applicants can specify who is creating the profile (`SELF`, `PARENT`, `SIBLING`, `GUARDIAN`, `RELATIVE`).
- **Pending Sign-In Blocking:** Attempts to sign in before approval return HTTP `403` with a clear status alert on `/login`.
- **Dedicated Admin Approval Queue:** Administrators review applicant contact details, gender, DOB, country, and profile creator on `/admin` (**Approval Queue** tab) to **Verify & Approve** or **Reject** (with an optional reason), automatically logging audit trails and notifying the applicant.

### 2. Security, Authorization & API Architecture
- **Loop-Free Hardened Registration:** Both registration endpoints share a loop-free, rate-limited, same-origin CSRF-checked Zod pipeline with timing-safe bcrypt (`12` rounds) and non-enumerating conflict responses.
- **Server-Side Session & Route Protection:** HTTP-only `HS256` JWT cookies backed by database `Session` records (`backend/lib/auth.ts`), active-account verification on every session check, and route-level gating via `src/proxy.ts` and `withApiAuth` / `withPublicApi` wrappers (`backend/lib/api-auth.ts`).
- **Global Interceptor & Toast System:** Client API requests route through `apiClient` / `apiFetch` (`frontend/lib/api-client.ts`) to automatically display backend `error` and `message` feedback in the global `<Toaster />` (`frontend/components/ui/Toaster.tsx`) and handle unauthorized (`401`) redirects cleanly.

### 3. Discovery, Compatibility & Mutual Connections
- **Advanced Matchmaking Discovery (`/discover`):** Filter verified active profiles by gender, minimum/maximum age, Kashmiri district, education, profession, and keywords, or sort by **Highest Compatibility**; blocked users are excluded automatically.
- **Weighted Kashmiri Compatibility Engine (`backend/lib/compatibility.ts`):** Calculates normalized compatibility scores (`50–100%`) with factor breakdowns (age, location, language, lifestyle, and preferences).
- **Profile Detail Action Bar (`/profiles/[id]`):** Authenticated members can express matrimonial interest with custom introductions, accept/decline incoming requests, toggle shortlist (`POST /api/shortlist`), block/unblock members (`POST`/`DELETE /api/block`), and file safety reports (`POST /api/report`).
- **Mutual Matches & Private Messaging:** Accepting an interest creates a mutual match (`/dashboard/matches`) and unlocks private conversation threads (`/dashboard/messages`).

### 4. Privacy Shields, Self-Service & Memberships
- **Granular Privacy Controls (`/dashboard/settings`):** Configure portrait photo visibility (`ALL_MEMBERS`, `CONNECTED_ONLY`, `BLURRED`), contact visibility (`ACCEPTED_ONLY`, `PREMIUM_ONLY`, `REQUEST_ONLY`), annual income concealment, and alert preferences (`PUT /api/user/preferences`).
- **Data Portability & Account Lifecycle:** Export personal records as JSON (`GET /api/user/export`), temporarily deactivate accounts, or request permanent deletion (`POST /api/user/status`).
- **Curated Membership Plans (`/pricing` & `/dashboard/upgrade`):** Supports **Free Chinar**, **Kashmir Emerald**, and **Royal Zabarwan** tiers (`POST /api/subscriptions/upgrade`) with instant sandbox activation in development, production gateway safety guards (`RAZORPAY_KEY_SECRET` / `STRIPE_SECRET_KEY`), and recent transaction history.

### 5. Administrative Control Center (`/admin`)
- **Governance Tabs:** Manage Overview metrics, **Approval Queue**, **User Directory** (suspend, reactivate, grant verified badge), **Profile Moderation Desk**, **Safety Reports** resolution (`PUT /api/admin/reports/[id]`), **Support Inquiries** workflow (`NEW` → `IN_PROGRESS` → `RESOLVED` via `PUT /api/admin/inquiries/[id]`), and **Audit Logs**.

### 6. Custom White-Label Branding & Kashmiri Aesthetic
- **Single-Point Brand Configuration:** Edit `BRAND_NAME` once in `frontend/lib/brand.ts` (`Kashmir Vivah`) to update navigation, footers, page metadata, emails, and test suites globally.
- **Bespoke Visual Craft:** Styled with a warm Pashmina cream, Chinar emerald, and antique Zari gold palette (`frontend/styles/globals.css`), geometric Khatamband lattice patterns, smooth hover/card transitions, and `prefers-reduced-motion` accessibility support.

---

## Seeded Demo Accounts (When Seeded)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `admin@mahrazmahren.com` | `AdminPassword123!` |
| **Moderator** | `moderator@mahrazmahren.com` | `AdminPassword123!` |
| **Verified Groom** | `irfan.bhat@example.com` | `Kashmir2026!` |
| **Verified Bride** | `mehreen.shah@example.com` | `Kashmir2026!` |

---

## Production Checklist
1. Store your production Supabase `DATABASE_URL`, `DIRECT_URL`, strong random `JWT_SECRET`, `NEXT_PUBLIC_APP_URL`, and `NODE_ENV="production"` in your hosting platform's environment variables.
2. Configure `RAZORPAY_KEY_SECRET` or `STRIPE_SECRET_KEY` for live paid membership upgrades and connect a live email provider for verification/reset emails.
3. Upgrade Next.js when convenient using `npx next upgrade --agent=security` (or `npm install next@latest eslint-config-next@latest`) before deploying publicly.
