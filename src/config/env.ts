export const DEFAULT_SUPABASE_URL = 'https://fqnnvkwyukmonwittvge.supabase.co';

const env = import.meta.env;

export const APP_ENV = {
  supabaseUrl: env.VITE_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL,
  supabasePublishableKey: env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || '',
  firebaseApiKey: env.VITE_FIREBASE_API_KEY?.trim() || '',
  firebaseAuthDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  firebaseProjectId: env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  firebaseStorageBucket: env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  firebaseMessagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  firebaseAppId: env.VITE_FIREBASE_APP_ID?.trim() || '',
  campusLat: Number(env.VITE_CAMPUS_LAT) || 21.0954,
  campusLng: Number(env.VITE_CAMPUS_LNG) || 78.9786,
  campusGeofenceRadiusM: Number(env.VITE_CAMPUS_GEOFENCE_RADIUS_M) || 450,
  attendanceMinPercent: Number(env.VITE_ATTENDANCE_MIN_PERCENT) || 75,
  razorpayKeyId: env.VITE_RAZORPAY_KEY_ID?.trim() || '',
  enableLocalDemo: env.VITE_ENABLE_LOCAL_DEMO !== 'false',
} as const;

export const isSupabaseConfigured = Boolean(
  APP_ENV.supabaseUrl &&
    APP_ENV.supabasePublishableKey &&
    APP_ENV.supabasePublishableKey.length > 15
);

export const isFirebaseConfigured = Boolean(
  APP_ENV.firebaseApiKey &&
    APP_ENV.firebaseAuthDomain &&
    APP_ENV.firebaseProjectId &&
    APP_ENV.firebaseAppId
);

export const isPaymentConfigured = Boolean(APP_ENV.razorpayKeyId);

export interface ConfigCheckItem {
  id: string;
  label: string;
  configured: boolean;
  envKeys: string[];
  detail: string;
}

export function getProviderChecklist(): ConfigCheckItem[] {
  return [
    {
      id: 'supabase',
      label: 'Supabase Auth, PostgreSQL & Realtime',
      configured: isSupabaseConfigured,
      envKeys: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'],
      detail: isSupabaseConfigured
        ? `Connected to ${APP_ENV.supabaseUrl}`
        : `URL is set to ${APP_ENV.supabaseUrl}, but VITE_SUPABASE_PUBLISHABLE_KEY is missing in .env.local.`,
    },
    {
      id: 'firebase',
      label: 'Firebase Authentication (Optional Linked Provider)',
      configured: isFirebaseConfigured,
      envKeys: [
        'VITE_FIREBASE_API_KEY',
        'VITE_FIREBASE_AUTH_DOMAIN',
        'VITE_FIREBASE_PROJECT_ID',
        'VITE_FIREBASE_APP_ID',
      ],
      detail: isFirebaseConfigured
        ? `Configured for project ${APP_ENV.firebaseProjectId}. Ensure Edge Function firebase-auth-exchange is deployed.`
        : 'Add Firebase Web App config keys to enable Google / Firebase email sign-in mapped to canonical Supabase users.',
    },
    {
      id: 'payments',
      label: 'Online Payment Gateway (Test Mode)',
      configured: isPaymentConfigured,
      envKeys: ['VITE_RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET (server secret)'],
      detail: isPaymentConfigured
        ? 'Client key configured; verify RAZORPAY_KEY_SECRET is set on Supabase Edge Function verify-payment.'
        : 'Payments remain in unconfigured setup state until Razorpay test keys and server webhook/verification secret are added.',
    },
    {
      id: 'ai',
      label: 'AI Edge Functions & External LLM',
      configured: isSupabaseConfigured,
      envKeys: ['GEMINI_API_KEY or OPENAI_API_KEY (optional server secret)'],
      detail: 'Role-scoped rule engine is built in and respects RLS. Add an optional LLM key as a Supabase Edge Function secret for generative replies.',
    },
  ];
}
