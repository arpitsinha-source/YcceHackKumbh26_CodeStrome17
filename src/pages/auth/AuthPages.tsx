import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Mail,
  Lock,
  User,
  ArrowRight,
  KeyRound,
  CheckCircle2,
  FlaskConical,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { isFirebaseConfigured, isSupabaseConfigured } from '@/config/env';
import { ROLE_LABELS } from '@/config/ycce';
import { AlertBanner, GlassCard } from '@/components/ui/Primitives';
import { BrandLogo } from '@/components/common/BrandLogo';
import type { AppRole } from '@/types/database';

const ROLES: AppRole[] = ['student', 'parent', 'faculty', 'hod', 'department_admin', 'super_admin'];

export function LoginPage() {
  const {
    signInWithSupabase,
    signInWithGoogleSupabase,
    signInWithFirebaseEmail,
    signInWithFirebaseGoogle,
    enterLocalSandbox,
    error,
    clearError,
  } = useAuth();
  const navigate = useNavigate();

  const [provider, setProvider] = useState<'supabase' | 'firebase'>('supabase');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    clearError();
    try {
      if (provider === 'supabase') await signInWithSupabase(email, password);
      else await signInWithFirebaseEmail(email, password);
      navigate('/erp');
    } catch {
      // handled in context error
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    clearError();
    try {
      if (provider === 'supabase') await signInWithGoogleSupabase();
      else {
        await signInWithFirebaseGoogle();
        navigate('/erp');
      }
    } catch {
      // handled in context error
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-5xl items-center px-4 py-12 sm:px-6">
      <div className="grid w-full gap-8 lg:grid-cols-12">
        {/* Left Auth Card */}
        <GlassCard className="lg:col-span-7 p-6 sm:p-8">
          <BrandLogo />
          <h1 className="mt-5 font-display text-2xl font-bold text-ycce-navy">
            Sign in to CampusFlow ERP
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Single canonical user identity powered by Supabase Auth + PostgreSQL RLS, with optional linked Firebase Auth.
          </p>

          {/* Provider Switcher */}
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => { setProvider('supabase'); clearError(); }}
              className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                provider === 'supabase' ? 'bg-white text-ycce-navy shadow-sm' : 'text-slate-600'
              }`}
            >
              Supabase Auth {!isSupabaseConfigured && '(Unconfigured)'}
            </button>
            <button
              type="button"
              onClick={() => { setProvider('firebase'); clearError(); }}
              className={`rounded-lg px-3 py-2 text-xs font-bold transition ${
                provider === 'firebase' ? 'bg-white text-ycce-navy shadow-sm' : 'text-slate-600'
              }`}
            >
              Firebase Auth {!isFirebaseConfigured && '(Unconfigured)'}
            </button>
          </div>

          {provider === 'supabase' && !isSupabaseConfigured && (
            <AlertBanner tone="warning" title="Supabase Publishable Key Missing" className="mt-4">
              Set <code className="rounded bg-amber-100 px-1">VITE_SUPABASE_PUBLISHABLE_KEY</code> in{' '}
              <code className="rounded bg-amber-100 px-1">.env.local</code> to authenticate live against{' '}
              <strong>fqnnvkwyukmonwittvge.supabase.co</strong>.
            </AlertBanner>
          )}
          {provider === 'firebase' && !isFirebaseConfigured && (
            <AlertBanner tone="warning" title="Firebase Web Keys Missing" className="mt-4">
              Set <code className="rounded bg-amber-100 px-1">VITE_FIREBASE_*</code> in <code className="rounded bg-amber-100 px-1">.env.local</code> and deploy Edge Function{' '}
              <code className="rounded bg-amber-100 px-1">firebase-auth-exchange</code>.
            </AlertBanner>
          )}
          {error && (
            <AlertBanner tone="danger" className="mt-4">
              {error}
            </AlertBanner>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@ycce.edu"
                  className="input-field pl-9"
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Password</label>
                <Link to="/forgot-password" className="text-xs font-semibold text-ycce-royal hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  required
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pl-9"
                />
              </div>
            </div>

            <button type="submit" disabled={busy} className="btn-primary w-full py-3">
              {busy ? 'Signing in...' : `Sign in with ${provider === 'supabase' ? 'Supabase' : 'Firebase'}`}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <button
            type="button"
            disabled={busy}
            onClick={handleGoogle}
            className="btn-secondary mt-3 w-full py-2.5 text-xs"
          >
            Continue with Google ({provider === 'supabase' ? 'Supabase OAuth' : 'Firebase Identity'})
          </button>

          <p className="mt-5 text-center text-xs text-slate-600">
            New to CampusFlow?{' '}
            <Link to="/register" className="font-bold text-ycce-royal hover:underline">
              Create Student Account
            </Link>
          </p>
        </GlassCard>

        {/* Right: Honest Local Sandbox Switcher */}
        <GlassCard className="flex flex-col justify-between bg-gradient-to-br from-slate-50 to-blue-50/70 lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800">
              <FlaskConical className="h-3.5 w-3.5" /> Local Sandbox Preview
            </span>
            <h2 className="mt-3 font-display text-lg font-bold text-ycce-navy">
              Explore All 6 Role Dashboards
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              While live Supabase/Firebase credentials are not yet configured in <code className="rounded bg-white px-1">.env.local</code>,
              you can preview every ERP workflow in an explicitly labeled <strong>local sandbox</strong>. No fake live authentication is claimed.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    enterLocalSandbox(role);
                    navigate('/erp');
                  }}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs font-semibold text-ycce-navy shadow-sm transition hover:border-ycce-royal hover:bg-blue-50"
                >
                  <span>Preview as {ROLE_LABELS[role]}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-ycce-royal" />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2 rounded-xl border border-blue-100 bg-white/80 p-3 text-[11px] text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              Production role permissions are enforced strictly by PostgreSQL RLS and server-side Edge
              Functions — never by client-side dropdowns.
            </span>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { signUpWithSupabase, error, clearError } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearError();
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setLocalError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const res = await signUpWithSupabase(email, password, fullName);
      setDoneMsg(
        res.needsVerification
          ? 'Account created! Please check your email inbox to verify your address before signing in.'
          : 'Account created and verified! You can now open the ERP portal.'
      );
    } catch {
      // shown from context
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-lg items-center px-4 py-12">
      <GlassCard className="w-full p-7">
        <BrandLogo />
        <h1 className="mt-5 font-display text-2xl font-bold text-ycce-navy">Create CampusFlow Account</h1>
        <p className="mt-1 text-xs text-slate-600">
          Self-registered accounts receive the least-privilege <strong>Student</strong> role server-side.
          Faculty, HOD, Parent, and Admin roles are assigned exclusively by authorized administrators.
        </p>

        {!isSupabaseConfigured && (
          <AlertBanner tone="warning" className="mt-4">
            Supabase publishable key missing. Registration requires a configured Supabase project.
          </AlertBanner>
        )}
        {(localError || error) && (
          <AlertBanner tone="danger" className="mt-4">
            {localError || error}
          </AlertBanner>
        )}
        {doneMsg && (
          <AlertBanner tone="success" className="mt-4">
            <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> {doneMsg}
          </AlertBanner>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" className="input-field pl-9" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="student@ycce.edu" className="input-field pl-9" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
              <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 8 chars" className="input-field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Confirm</label>
              <input required type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat password" className="input-field" />
            </div>
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full py-3">
            {busy ? 'Creating account...' : 'Register Account'}
          </button>
        </form>
        <p className="mt-5 text-center text-xs text-slate-600">
          Already registered? <Link to="/login" className="font-bold text-ycce-royal hover:underline">Sign in</Link>
        </p>
      </GlassCard>
    </div>
  );
}

export function ForgotPasswordPage() {
  const { requestPasswordReset, error } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch {
      // handled
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md items-center px-4 py-12">
      <GlassCard className="w-full p-7">
        <KeyRound className="h-8 w-8 text-ycce-royal" />
        <h1 className="mt-3 font-display text-2xl font-bold text-ycce-navy">Reset your password</h1>
        <p className="mt-1 text-xs text-slate-600">
          Enter your registered email address and Supabase Auth will send a secure recovery link.
        </p>
        {sent && (
          <AlertBanner tone="success" className="mt-4">
            If an account exists for {email}, a reset link has been sent.
          </AlertBanner>
        )}
        {error && <AlertBanner tone="danger" className="mt-4">{error}</AlertBanner>}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@ycce.edu" className="input-field" />
          <button type="submit" className="btn-primary w-full">Send Reset Link</button>
        </form>
        <p className="mt-4 text-center text-xs">
          <Link to="/login" className="font-semibold text-ycce-royal hover:underline">Back to Login</Link>
        </p>
      </GlassCard>
    </div>
  );
}

export function ResetPasswordPage() {
  const { updatePassword, error } = useAuth();
  const [password, setPassword] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await updatePassword(password);
      setDone(true);
    } catch {
      // handled
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md items-center px-4 py-12">
      <GlassCard className="w-full p-7">
        <h1 className="font-display text-2xl font-bold text-ycce-navy">Set a new password</h1>
        {done && (
          <AlertBanner tone="success" className="mt-4">
            Password updated successfully. <Link to="/login" className="font-bold underline">Sign in</Link>
          </AlertBanner>
        )}
        {error && <AlertBanner tone="danger" className="mt-4">{error}</AlertBanner>}
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input required minLength={8} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password (min 8 chars)" className="input-field" />
          <button type="submit" className="btn-primary w-full">Update Password</button>
        </form>
      </GlassCard>
    </div>
  );
}
