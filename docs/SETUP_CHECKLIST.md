# CampusFlow — External Credentials & Manual Setup Checklist

Because this workspace started empty, **no private secrets or unverified provider keys were fabricated**. Complete the items below to connect every live external service:

## Required for Live Production
- [ ] **`VITE_SUPABASE_PUBLISHABLE_KEY`** (Frontend `.env.local` & Vercel): Copy the publishable/anon key for project `https://fqnnvkwyukmonwittvge.supabase.co`.
- [ ] **Run SQL Migrations 001–003** in Supabase SQL Editor or via `supabase db push`.
- [ ] **Supabase Auth Redirect URLs**: Add `http://localhost:5173/reset-password`, `http://localhost:5173/erp`, and your production Vercel domain.
- [ ] **Assign Admin / HOD / Faculty Roles** via Supabase SQL Editor (self-registration always creates `student`).
- [ ] **Verify Campus Geofence Coordinates**: Confirm surveyed latitude/longitude and radius for YCCE Wanadongri (`VITE_CAMPUS_LAT`, `VITE_CAMPUS_LNG`, `VITE_CAMPUS_GEOFENCE_RADIUS_M`).

## Optional Integrations
- [ ] **Firebase Auth**: Set `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`. Enable Email/Password & Google providers in Firebase Console.
- [ ] **Edge Function Secret `FIREBASE_PROJECT_ID`** and deploy `firebase-auth-exchange`.
- [ ] **Razorpay Test Mode**: Set `VITE_RAZORPAY_KEY_ID` (public client key) and server secret `RAZORPAY_KEY_SECRET` in Supabase Edge Functions, then deploy `verify-payment`.
- [ ] **External Biometric Liveness Provider**: Integrate a certified liveness/face-matching API on the server before marking `face_verified = true`.
- [ ] **External LLM Key (Optional)**: Set `GEMINI_API_KEY` or `OPENAI_API_KEY` as a Supabase Edge Function secret if you want generative prose beyond the built-in RLS-grounded rule engine.
- [ ] **Official Data Import**: Replace illustrative faculty placeholders, sample drives, and sample notices with official YCCE verified records via the Admin Portal.
