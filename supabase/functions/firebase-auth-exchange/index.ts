// Edge Function: firebase-auth-exchange
// Verifies a Firebase ID token server-side and maps it to a SINGLE canonical
// Supabase user identity, preventing duplicate accounts and never trusting client roles.
// Required server secrets:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, FIREBASE_PROJECT_ID
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface GoogleJwk {
  kid: string;
  n: string;
  e: string;
  alg: string;
  kty: string;
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=');
  const raw = atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function verifyFirebaseIdToken(idToken: string, projectId: string) {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Malformed Firebase ID token.');

  const header = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[1])));

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token signing algorithm.');
  }

  const now = Math.floor(Date.now() / 1000);
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Invalid token issuer.');
  }
  if (payload.aud !== projectId) {
    throw new Error('Invalid token audience.');
  }
  if (!payload.sub || typeof payload.sub !== 'string' || !payload.email) {
    throw new Error('Token missing subject or verified email.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= now) {
    throw new Error('Firebase ID token has expired.');
  }

  // Fetch Google's official JWKS for Firebase securetoken
  const jwksRes = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!jwksRes.ok) throw new Error('Unable to fetch Firebase public keys.');
  const { keys } = (await jwksRes.json()) as { keys: GoogleJwk[] };
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('Signing key not found for token.');

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );

  const signedData = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = base64UrlToBytes(parts[2]);
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, signature, signedData);
  if (!valid) throw new Error('Firebase ID token signature verification failed.');

  return {
    uid: payload.sub as string,
    email: String(payload.email).toLowerCase(),
    emailVerified: Boolean(payload.email_verified),
    name: String(payload.name || payload.email.split('@')[0]),
    provider: payload.firebase?.sign_in_provider === 'google.com' ? 'firebase_google' : 'firebase_password',
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const firebaseProjectId = Deno.env.get('FIREBASE_PROJECT_ID');

    if (!supabaseUrl || !serviceRoleKey || !firebaseProjectId) {
      return new Response(
        JSON.stringify({
          error: 'Server configuration incomplete.',
          missing: {
            SUPABASE_URL: !supabaseUrl,
            SUPABASE_SERVICE_ROLE_KEY: !serviceRoleKey,
            FIREBASE_PROJECT_ID: !firebaseProjectId,
          },
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { firebaseIdToken } = await req.json();
    if (!firebaseIdToken || typeof firebaseIdToken !== 'string') {
      return new Response(JSON.stringify({ error: 'Missing firebaseIdToken' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const verified = await verifyFirebaseIdToken(firebaseIdToken, firebaseProjectId);
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // 1. Check existing canonical profile by firebase_uid or email (prevent duplicates!)
    const { data: existingLink } = await admin
      .from('external_identity_links')
      .select('profile_id')
      .eq('external_uid', verified.uid)
      .maybeSingle();

    let canonicalUserId: string | null = existingLink?.profile_id ?? null;

    if (!canonicalUserId) {
      const { data: byEmail } = await admin
        .from('profiles')
        .select('id, firebase_uid')
        .eq('email', verified.email)
        .maybeSingle();

      if (byEmail) {
        if (byEmail.firebase_uid && byEmail.firebase_uid !== verified.uid) {
          return new Response(
            JSON.stringify({ error: 'This email is already linked to a different Firebase identity.' }),
            { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
        canonicalUserId = byEmail.id;
      }
    }

    // 2. If new, create ONE canonical Supabase Auth user (lowest-privilege role: student)
    if (!canonicalUserId) {
      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email: verified.email,
        email_confirm: verified.emailVerified,
        user_metadata: { full_name: verified.name, linked_from: verified.provider },
      });
      if (createErr || !created.user) throw createErr ?? new Error('Failed to create canonical user.');
      canonicalUserId = created.user.id;
    }

    // 3. Persist idempotent link between Firebase identity and canonical profile
    await admin
      .from('profiles')
      .update({
        firebase_uid: verified.uid,
        email_verified: verified.emailVerified,
      })
      .eq('id', canonicalUserId);

    await admin.from('external_identity_links').upsert(
      {
        profile_id: canonicalUserId,
        provider: verified.provider,
        external_uid: verified.uid,
        external_email: verified.email,
      },
      { onConflict: 'profile_id,provider' }
    );

    // 4. Generate a short-lived magiclink token hash so frontend establishes a REAL Supabase session
    const { data: linkData, error: linkErr } = await admin.auth.admin.generateLink({
      type: 'magiclink',
      email: verified.email,
    });
    if (linkErr || !linkData.properties?.hashed_token) {
      throw linkErr ?? new Error('Could not generate session exchange token.');
    }

    await admin.from('audit_logs').insert({
      actor_profile_id: canonicalUserId,
      action: 'firebase_identity_exchange',
      entity_type: 'auth',
      entity_id: canonicalUserId,
      after_state: { provider: verified.provider, email: verified.email },
    });

    return new Response(
      JSON.stringify({
        ok: true,
        canonicalUserId,
        email: verified.email,
        tokenHash: linkData.properties.hashed_token,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Authentication exchange failed.' }),
      { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
