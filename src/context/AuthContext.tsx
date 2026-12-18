import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { getSupabaseClient } from '@/lib/supabase';
import {
  signInFirebaseEmail,
  signInFirebaseGoogle,
  signOutFirebase,
  signUpFirebaseEmail,
} from '@/lib/firebase';
import { APP_ENV, isFirebaseConfigured, isSupabaseConfigured } from '@/config/env';
import { SANDBOX_PROFILES } from '@/lib/sampleWorkspace';
import type { AppRole, UserProfile } from '@/types/database';

type AuthMode = 'unauthenticated' | 'supabase' | 'local_sandbox';

interface AuthContextValue {
  user: UserProfile | null;
  authMode: AuthMode;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  signInWithSupabase: (email: string, password: string) => Promise<void>;
  signUpWithSupabase: (email: string, password: string, fullName: string) => Promise<{ needsVerification: boolean }>;
  signInWithGoogleSupabase: () => Promise<void>;
  signInWithFirebaseEmail: (email: string, password: string) => Promise<void>;
  signUpWithFirebaseEmail: (email: string, password: string) => Promise<void>;
  signInWithFirebaseGoogle: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  enterLocalSandbox: (role: AppRole) => void;
  switchSandboxRole: (role: AppRole) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const SANDBOX_STORAGE_KEY = 'campusflow_sandbox_role';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>('unauthenticated');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSupabaseProfile = useCallback(async (userId: string, fallbackEmail: string) => {
    const sb = getSupabaseClient();
    if (!sb) return null;
    const { data, error: profErr } = await sb
      .from('profiles')
      .select('*, departments(code, name)')
      .eq('id', userId)
      .maybeSingle();

    if (profErr || !data) {
      return {
        id: userId,
        email: fallbackEmail,
        full_name: fallbackEmail.split('@')[0],
        role: 'student' as AppRole,
        is_active: true,
        email_verified: false,
        primary_provider: 'supabase',
        consent_face_biometric: false,
        consent_gps_location: false,
        created_at: new Date().toISOString(),
      };
    }

    const dept = data.departments as { code?: string; name?: string } | null;
    return {
      ...data,
      department_code: dept?.code,
      department_name: dept?.name,
    } as UserProfile;
  }, []);

  // Exchange verified Firebase ID token via Edge Function for a REAL canonical Supabase session
  const exchangeFirebaseTokenForSupabase = useCallback(
    async (firebaseIdToken: string) => {
      const sb = getSupabaseClient();
      if (!sb) {
        throw new Error(
          'Firebase sign-in succeeded, but Supabase is not configured yet. Add VITE_SUPABASE_PUBLISHABLE_KEY and deploy Edge Function firebase-auth-exchange to link canonical identities.'
        );
      }
      const { data, error: fnErr } = await sb.functions.invoke('firebase-auth-exchange', {
        body: { firebaseIdToken },
      });
      if (fnErr || !data?.tokenHash) {
        throw new Error(
          fnErr?.message ||
            data?.error ||
            'Could not exchange Firebase token with Supabase Edge Function firebase-auth-exchange.'
        );
      }
      const { error: otpErr } = await sb.auth.verifyOtp({
        type: 'magiclink',
        token_hash: data.tokenHash,
      });
      if (otpErr) throw otpErr;
    },
    []
  );

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const sb = getSupabaseClient();
        if (sb) {
          const { data } = await sb.auth.getSession();
          if (data.session?.user && active) {
            const prof = await fetchSupabaseProfile(
              data.session.user.id,
              data.session.user.email || ''
            );
            setUser(prof);
            setAuthMode('supabase');
          }
          sb.auth.onAuthStateChange(async (_event, session) => {
            if (!active) return;
            if (session?.user) {
              const prof = await fetchSupabaseProfile(
                session.user.id,
                session.user.email || ''
              );
              setUser(prof);
              setAuthMode('supabase');
            } else if (!localStorage.getItem(SANDBOX_STORAGE_KEY)) {
              setUser(null);
              setAuthMode('unauthenticated');
            }
          });
        } else if (APP_ENV.enableLocalDemo) {
          const savedRole = localStorage.getItem(SANDBOX_STORAGE_KEY) as AppRole | null;
          if (savedRole && SANDBOX_PROFILES[savedRole] && active) {
            setUser(SANDBOX_PROFILES[savedRole]);
            setAuthMode('local_sandbox');
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [fetchSupabaseProfile]);

  const signInWithSupabase = async (email: string, password: string) => {
    setError(null);
    const sb = getSupabaseClient();
    if (!sb) {
      const msg =
        'Supabase Auth is not configured yet. Add VITE_SUPABASE_PUBLISHABLE_KEY to .env.local or use Local Sandbox Preview.';
      setError(msg);
      throw new Error(msg);
    }
    const { error: err } = await sb.auth.signInWithPassword({ email, password });
    if (err) {
      setError(err.message);
      throw err;
    }
    localStorage.removeItem(SANDBOX_STORAGE_KEY);
  };

  const signUpWithSupabase = async (email: string, password: string, fullName: string) => {
    setError(null);
    const sb = getSupabaseClient();
    if (!sb) {
      const msg = 'Supabase Auth is not configured yet. Add VITE_SUPABASE_PUBLISHABLE_KEY to .env.local.';
      setError(msg);
      throw new Error(msg);
    }
    const { data, error: err } = await sb.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (err) {
      setError(err.message);
      throw err;
    }
    return { needsVerification: !data.session };
  };

  const signInWithGoogleSupabase = async () => {
    setError(null);
    const sb = getSupabaseClient();
    if (!sb) {
      const msg = 'Supabase is not configured. Add VITE_SUPABASE_PUBLISHABLE_KEY to enable Google OAuth.';
      setError(msg);
      throw new Error(msg);
    }
    const { error: err } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/erp` },
    });
    if (err) {
      setError(err.message);
      throw err;
    }
  };

  const signInWithFirebaseEmail = async (email: string, password: string) => {
    setError(null);
    if (!isFirebaseConfigured) {
      const msg = 'Firebase Authentication is not configured. Fill VITE_FIREBASE_* keys in .env.local.';
      setError(msg);
      throw new Error(msg);
    }
    try {
      const idToken = await signInFirebaseEmail(email, password);
      await exchangeFirebaseTokenForSupabase(idToken);
      localStorage.removeItem(SANDBOX_STORAGE_KEY);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Firebase login failed.';
      setError(msg);
      throw err;
    }
  };

  const signUpWithFirebaseEmail = async (email: string, password: string) => {
    setError(null);
    if (!isFirebaseConfigured) {
      const msg = 'Firebase Authentication is not configured. Fill VITE_FIREBASE_* keys in .env.local.';
      setError(msg);
      throw new Error(msg);
    }
    try {
      const idToken = await signUpFirebaseEmail(email, password);
      await exchangeFirebaseTokenForSupabase(idToken);
      localStorage.removeItem(SANDBOX_STORAGE_KEY);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Firebase signup failed.';
      setError(msg);
      throw err;
    }
  };

  const signInWithFirebaseGoogle = async () => {
    setError(null);
    if (!isFirebaseConfigured) {
      const msg = 'Firebase Google Sign-In is not configured. Fill VITE_FIREBASE_* keys in .env.local.';
      setError(msg);
      throw new Error(msg);
    }
    try {
      const idToken = await signInFirebaseGoogle();
      await exchangeFirebaseTokenForSupabase(idToken);
      localStorage.removeItem(SANDBOX_STORAGE_KEY);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Firebase Google sign-in failed.';
      setError(msg);
      throw err;
    }
  };

  const requestPasswordReset = async (email: string) => {
    setError(null);
    const sb = getSupabaseClient();
    if (!sb) {
      const msg = 'Supabase Auth is not configured yet. Cannot send real password reset email.';
      setError(msg);
      throw new Error(msg);
    }
    const { error: err } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (err) {
      setError(err.message);
      throw err;
    }
  };

  const updatePassword = async (newPassword: string) => {
    setError(null);
    const sb = getSupabaseClient();
    if (!sb) throw new Error('Supabase Auth is not configured.');
    const { error: err } = await sb.auth.updateUser({ password: newPassword });
    if (err) {
      setError(err.message);
      throw err;
    }
  };

  const updateProfile = async (patch: Partial<UserProfile>) => {
    if (!user) return;
    // Never allow client-side role elevation!
    const safePatch = { ...patch };
    delete safePatch.role;

    if (authMode === 'supabase' && isSupabaseConfigured) {
      const sb = getSupabaseClient();
      if (sb) {
        const { error: err } = await sb
          .from('profiles')
          .update({
            full_name: safePatch.full_name,
            phone: safePatch.phone,
            consent_face_biometric: safePatch.consent_face_biometric,
            consent_gps_location: safePatch.consent_gps_location,
            consent_updated_at:
              safePatch.consent_face_biometric !== undefined ||
              safePatch.consent_gps_location !== undefined
                ? new Date().toISOString()
                : undefined,
          })
          .eq('id', user.id);
        if (err) throw err;
      }
    }
    setUser((prev) => (prev ? { ...prev, ...safePatch } : null));
  };

  const enterLocalSandbox = (role: AppRole) => {
    setError(null);
    localStorage.setItem(SANDBOX_STORAGE_KEY, role);
    setUser(SANDBOX_PROFILES[role]);
    setAuthMode('local_sandbox');
  };

  const switchSandboxRole = (role: AppRole) => {
    if (authMode !== 'local_sandbox') return;
    localStorage.setItem(SANDBOX_STORAGE_KEY, role);
    setUser(SANDBOX_PROFILES[role]);
  };

  const signOut = async () => {
    setError(null);
    localStorage.removeItem(SANDBOX_STORAGE_KEY);
    const sb = getSupabaseClient();
    if (sb) await sb.auth.signOut();
    await signOutFirebase();
    setUser(null);
    setAuthMode('unauthenticated');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authMode,
        loading,
        error,
        clearError: () => setError(null),
        signInWithSupabase,
        signUpWithSupabase,
        signInWithGoogleSupabase,
        signInWithFirebaseEmail,
        signUpWithFirebaseEmail,
        signInWithFirebaseGoogle,
        requestPasswordReset,
        updatePassword,
        updateProfile,
        enterLocalSandbox,
        switchSandboxRole,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
