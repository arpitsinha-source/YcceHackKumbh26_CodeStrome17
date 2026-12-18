// Edge Function: generate-certificate-token
// Issues a cryptographically random QR verification code ONLY for authorized HOD/Admin approval.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    if (!userData.user) return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401, headers: corsHeaders });

    const { data: profile } = await userClient.from('profiles').select('role').eq('id', userData.user.id).single();
    if (!profile || !['hod', 'department_admin', 'super_admin'].includes(profile.role)) {
      return new Response(JSON.stringify({ error: 'Forbidden: Only authorized staff may issue certificates.' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { certificateId } = await req.json();
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    const code =
      'YCCE-CERT-' +
      Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase();

    const admin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: cert, error } = await admin
      .from('certificates')
      .update({
        status: 'issued',
        verification_code: code,
        approved_by: userData.user.id,
        approved_at: new Date().toISOString(),
        issued_at: new Date().toISOString(),
      })
      .eq('id', certificateId)
      .select()
      .single();
    if (error) throw error;

    await admin.from('audit_logs').insert({
      actor_profile_id: userData.user.id,
      actor_role: profile.role,
      action: 'certificate_issued',
      entity_type: 'certificates',
      entity_id: certificateId,
      after_state: { verification_code: code },
    });

    return new Response(JSON.stringify({ ok: true, certificate: cert }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Certificate issue failed' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
