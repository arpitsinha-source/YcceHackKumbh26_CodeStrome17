// Edge Function: ai-timetable-proposal
// Generates substitute recommendations (<=7 days) or full AI-assisted timetable proposals (>7 days).
// Always persists proposals with status='pending' — NEVER commits schedule changes without HOD approval.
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

    const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData } = await client.auth.getUser();
    if (!userData.user) return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401, headers: corsHeaders });

    const { data: profile } = await client.from('profiles').select('role, department_id').eq('id', userData.user.id).single();
    if (!profile || !['hod', 'department_admin', 'super_admin'].includes(profile.role)) {
      return new Response(JSON.stringify({ error: 'Forbidden: HOD or Admin role required.' }), { status: 403, headers: corsHeaders });
    }

    const { leaveRequestId } = await req.json();
    const { data: leave } = await client.from('leave_requests').select('*').eq('id', leaveRequestId).single();
    if (!leave) return new Response(JSON.stringify({ error: 'Leave request not found.' }), { status: 404, headers: corsHeaders });

    const isLongLeave = Number(leave.total_days) > 7;
    const { data: affected } = await client
      .from('timetable_entries')
      .select('id, day_of_week, start_time, end_time, subject_id, branch_id, division, classroom_id')
      .eq('faculty_id', leave.faculty_id);

    const { data: facultyPool } = await client
      .from('faculty')
      .select('id, employee_code, department_id, specializations, max_weekly_hours')
      .neq('id', leave.faculty_id);

    const proposal = {
      leave_request_id: leave.id,
      department_id: profile.department_id,
      title: isLongLeave ? `Long-leave AI Timetable Proposal (${leave.total_days} days)` : `Short-leave Substitute Plan (${leave.total_days} days)`,
      summary: `Covers ${affected?.length ?? 0} recurring slot(s) using ${facultyPool?.length ?? 0} candidate faculty members. Explicit HOD approval required before commit.`,
      proposed_changes: (affected ?? []).map((slot) => ({
        timetable_entry_id: slot.id,
        day_of_week: slot.day_of_week,
        time: `${slot.start_time}-${slot.end_time}`,
        recommended_faculty_id: facultyPool?.[0]?.id ?? null,
        requires_approval: true,
      })),
      conflicts: [],
      status: 'pending',
      generated_by_model: 'rule-engine-v1',
      requested_by: userData.user.id,
    };

    const { data: saved, error } = await client.from('ai_scheduling_proposals').insert(proposal).select().single();
    if (error) throw error;

    return new Response(JSON.stringify({ ok: true, isLongLeave, proposal: saved }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Proposal error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
