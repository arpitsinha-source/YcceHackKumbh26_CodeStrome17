# CampusFlow — YCCE Smart Campus ERP & 3D Interactive University Portal

A full-stack smart campus website and ERP system built for **Yeshwantrao Chavan College of Engineering (YCCE), Hingna Road, Wanadongri, Nagpur – 441110, Maharashtra, India** (Est. 1984, Autonomous under RTMNU, run by NYSS).

> **Workspace Note:** This repository started empty, so CampusFlow was scaffolded cleanly with React 18, TypeScript, Vite, Tailwind CSS, Three.js, Recharts, Supabase JS, Firebase Auth, Zod, Vitest, SQL Migrations, RLS policies, Private Storage buckets, and Supabase Edge Functions.

---

## Quick Start

```bash
npm install
cp .env.example .env.local
# Fill in VITE_SUPABASE_PUBLISHABLE_KEY (and optional Firebase/Razorpay test keys)
npm run dev
```

### Run Verification
```bash
npm run typecheck
npm test
npm run build
```

---

## Supabase Configuration

Target Project URL:
```
https://fqnnvkwyukmonwittvge.supabase.co
```

**Never commit or expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code or `VITE_*` variables.**

### 1. Apply Database Migrations (Idempotent & Additive)
Run via Supabase CLI or SQL Editor in order:
1. `supabase/migrations/20261218000001_campusflow_core_schema.sql` — Normalized schema for roles, departments, branches, academic years, profiles, external identity links, students, parents, parent-student links, faculty, subjects, classrooms, timetable, attendance, private evidence, corrections, leaves, substitutes, AI proposals, assignments, submissions, results, fees, payments, receipts, certificates, notices, notifications, placements, contact inquiries, and audit logs.
2. `supabase/migrations/20261218000002_campusflow_rls_and_storage.sql` — Strict Row Level Security on every table, parent-student isolation, anti-role-escalation checks, private Storage buckets (`attendance-evidence`, `assignment-files`, `certificates`, `resumes`, `avatars`), and Realtime publication setup.
3. `supabase/migrations/20261218000003_campusflow_seed_reference.sql` — Authentic YCCE departments, branches (CT, CSE, IT, AIDS, CSE-AIML, CSE-IOT, CSD, ETC, EE-EL, VLSI, EL, ME, CE, MBA), default settings (75% threshold, 09:00–17:00, lunch 13:00–14:00), and illustrative campus locator coordinates.

### 2. Deploy Supabase Edge Functions
```bash
supabase login
supabase link --project-ref fqnnvkwyukmonwittvge

# Set server-side secrets ONLY (never in frontend .env!)
supabase secrets set FIREBASE_PROJECT_ID=your-firebase-project-id
supabase secrets set RAZORPAY_KEY_SECRET=your-razorpay-test-secret

supabase functions deploy firebase-auth-exchange
supabase functions deploy verify-payment
supabase functions deploy ai-assistant
supabase functions deploy ai-timetable-proposal
supabase functions deploy generate-certificate-token
```

---

## Firebase Authentication (Canonical Identity Mapping)

Firebase Authentication is integrated as an **additional sign-in provider mapped to a single canonical Supabase user**:
1. User signs in via Firebase (Email/Password or Google) in the browser.
2. Frontend sends the Firebase ID token to Edge Function `firebase-auth-exchange`.
3. The Edge Function verifies the RS256 signature against Google's official Firebase JWKS, checks `iss`, `aud`, `exp`, and `email`.
4. It looks up or creates **one** canonical Supabase user (defaulting to the lowest-privilege `student` role), links `firebase_uid` + `external_identity_links` to prevent duplicate accounts, and returns a short-lived OTP token hash so the frontend establishes a real RLS-enforced Supabase session.
5. Client-submitted `user_id` or `role` values are **never** trusted.

---

## Deploying to Vercel

1. Push this repository to GitHub/GitLab.
2. Import into Vercel (`vercel.json` is pre-configured for SPA routing and security headers).
3. Add Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL` = `https://fqnnvkwyukmonwittvge.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY` = *(your Supabase anon/publishable key)*
   - Optional: `VITE_FIREBASE_*`, `VITE_RAZORPAY_KEY_ID`, `VITE_CAMPUS_LAT`, `VITE_CAMPUS_LNG`, `VITE_CAMPUS_GEOFENCE_RADIUS_M`
   - Set `VITE_ENABLE_LOCAL_DEMO=false` in strict production deployments.
4. Deploy.

---

## Troubleshooting

- **Supabase shows "Unconfigured" banner:** Verify `.env.local` defines `VITE_SUPABASE_PUBLISHABLE_KEY` and restart `npm run dev`.
- **PowerShell blocks `npm` scripts:** Use `npm.cmd` and `npx.cmd` on Windows PowerShell.
- **3D Campus shows fallback card:** WebGL is disabled in your browser/hardware settings; the interactive room directory remains fully usable.
- **Campus Video blocked:** Use the built-in "Open on YouTube" fallback button (`https://youtu.be/dWSctQQX-fA`).
- **Face verification shows `pending_provider_config`:** By design — CampusFlow never treats a simple selfie upload as verified biometric liveness. Configure a server-side liveness SDK before enforcing automated biometric acceptance.

See [`docs/SETUP_CHECKLIST.md`](docs/SETUP_CHECKLIST.md) and [`docs/FEATURE_REPORT.md`](docs/FEATURE_REPORT.md) for full details.
