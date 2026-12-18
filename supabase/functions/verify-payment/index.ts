// Edge Function: verify-payment
// Server-side verification of Razorpay test/live payments using HMAC-SHA256.
// NEVER marks a payment verified based on frontend state alone.
// Required server secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RAZORPAY_KEY_SECRET
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const razorpaySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!razorpaySecret) {
      return new Response(
        JSON.stringify({
          error: 'Payment gateway secret is not configured on the server.',
          setupRequired: ['RAZORPAY_KEY_SECRET'],
        }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), { status: 401, headers: corsHeaders });
    }

    const { paymentId, orderId, gatewayPaymentId, signature } = await req.json();
    if (!paymentId || !orderId || !gatewayPaymentId || !signature) {
      return new Response(JSON.stringify({ error: 'Missing required verification fields.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const expected = await hmacSha256Hex(razorpaySecret, `${orderId}|${gatewayPaymentId}`);
    if (expected !== signature) {
      return new Response(JSON.stringify({ error: 'Invalid payment signature.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const admin = createClient(supabaseUrl, serviceRoleKey);
    const { data: payment, error: payErr } = await admin
      .from('payments')
      .select('id, fee_id, student_id, amount, status')
      .eq('id', paymentId)
      .single();

    if (payErr || !payment) {
      return new Response(JSON.stringify({ error: 'Payment record not found.' }), { status: 404, headers: corsHeaders });
    }

    // Update payment atomically
    await admin
      .from('payments')
      .update({
        gateway_order_id: orderId,
        gateway_payment_id: gatewayPaymentId,
        gateway_signature_verified: true,
        status: 'verified',
        verified_at: new Date().toISOString(),
      })
      .eq('id', payment.id);

    // Recompute fee total paid
    const { data: fee } = await admin.from('fees').select('total_amount, paid_amount').eq('id', payment.fee_id).single();
    const newPaid = Number(fee?.paid_amount ?? 0) + Number(payment.amount);
    const feeStatus = newPaid >= Number(fee?.total_amount ?? 0) ? 'verified' : 'pending';
    await admin.from('fees').update({ paid_amount: newPaid, status: feeStatus }).eq('id', payment.fee_id);

    const receiptNo = `YCCE-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const verificationCode = crypto.randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase();

    const { data: receipt } = await admin
      .from('receipts')
      .upsert(
        {
          receipt_no: receiptNo,
          payment_id: payment.id,
          student_id: payment.student_id,
          issued_amount: payment.amount,
          verification_code: verificationCode,
        },
        { onConflict: 'payment_id' }
      )
      .select()
      .single();

    await admin.from('audit_logs').insert({
      actor_profile_id: userData.user.id,
      action: 'payment_verified',
      entity_type: 'payments',
      entity_id: payment.id,
      after_state: { receipt_no: receipt?.receipt_no, amount: payment.amount },
    });

    return new Response(JSON.stringify({ ok: true, receipt }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Verification error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
