// Edge Function: ai-assistant
// Role-scoped conversational campus assistant.
// Executes all reads through the CALLER'S RLS-enforced Supabase client so the AI
// can NEVER leak another student's private records.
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

    const { prompt } = await req.json();
    if (!prompt || typeof prompt !== 'string') {
      return new Response(JSON.stringify({ error: 'Prompt is required.' }), { status: 400, headers: corsHeaders });
    }

    const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData } = await client.auth.getUser();
    if (!userData.user) return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401, headers: corsHeaders });

    // RLS strictly limits every query below to the authenticated user's authorized scope
    const [{ data: profile }, { data: notices }, { data: attendance }, { data: fees }] = await Promise.all([
      client.from('profiles').select('full_name, role').eq('id', userData.user.id).single(),
      client.from('notices').select('title, category, created_at').order('created_at', { ascending: false }).limit(5),
      client.from('attendance').select('status, attendance_date').limit(200),
      client.from('fees').select('title, total_amount, paid_amount, status, due_date').limit(10),
    ]);

    const total = attendance?.length ?? 0;
    const present = attendance?.filter((a) => a.status === 'present' || a.status === 'late').length ?? 0;
    const pct = total > 0 ? Math.round((present / total) * 1000) / 10 : null;

    const q = prompt.toLowerCase();
    let reply = '';
    if (q.includes('attendance')) {
      reply =
        total === 0
          ? 'No attendance records were found in your authorized scope yet.'
          : `Based on your authorized records, you have attended ${present} of ${total} sessions (${pct}%). ${
              pct !== null && pct < 75
                ? 'Warning: this is below the 75% minimum threshold.'
                : 'You are currently meeting the 75% minimum threshold.'
            }`;
    } else if (q.includes('fee') || q.includes('payment')) {
      const pending = (fees ?? []).filter((f) => f.status !== 'verified');
      reply =
        pending.length === 0
          ? 'No pending fee entries appear in your authorized records.'
          : `You have ${pending.length} pending fee item(s): ${pending
              .map((f) => `${f.title} (balance INR ${Number(f.total_amount) - Number(f.paid_amount)})`)
              .join(', ')}.`;
    } else if (q.includes('notice') || q.includes('announcement')) {
      reply =
        (notices ?? []).length === 0
          ? 'There are currently no notices in your scope.'
          : `Latest notices: ${(notices ?? []).map((n) => n.title).join(' • ')}`;
    } else {
      reply = `Hello ${profile?.full_name ?? 'user'} (${profile?.role ?? 'member'}). I can help you inspect your authorized attendance, fees, timetable, notices, and leave proposals. All AI schedule modifications remain proposals until explicitly approved by an HOD.`;
    }

    return new Response(
      JSON.stringify({ ok: true, reply, scope: profile?.role, provider: 'rls-grounded-engine' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Assistant error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
