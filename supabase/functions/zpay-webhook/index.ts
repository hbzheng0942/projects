import { createClient } from 'npm:@supabase/supabase-js@2.49.8'
import md5 from 'npm:blueimp-md5@2.19.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

function signPayload(params: Record<string, string>, key: string): string {
  const base = Object.keys(params)
    .filter((k) => k !== 'sign' && k !== 'sign_type' && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&')
  return md5(base + key)
}

function addMonths(iso: string, months: number): string {
  const d = new Date(iso)
  d.setMonth(d.getMonth() + months)
  return d.toISOString()
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const zpayKey = Deno.env.get('ZPAY_KEY')
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!zpayKey || !supabaseUrl || !serviceRole) {
      return new Response('missing env', { status: 500, headers: corsHeaders })
    }

    const supabase = createClient(supabaseUrl, serviceRole)

    const payload: Record<string, string> = {}

    // Prefer query params when present (some gateways notify via GET),
    // fallback to x-www-form-urlencoded body for POST callbacks.
    const url = new URL(req.url)
    for (const [k, v] of url.searchParams.entries()) payload[k] = v

    if (Object.keys(payload).length === 0) {
      const bodyText = await req.text()
      if (bodyText) {
        const bodyParams = new URLSearchParams(bodyText)
        for (const [k, v] of bodyParams.entries()) payload[k] = v
      }
    }

    const incomingSign = payload.sign || ''
    const expectedSign = signPayload(payload, zpayKey)
    if (!incomingSign || incomingSign !== expectedSign) {
      return new Response('sign error', { status: 400, headers: corsHeaders })
    }

    const outTradeNo = payload.out_trade_no
    const tradeNo = payload.trade_no || null
    const tradeStatus = payload.trade_status

    if (!outTradeNo) return new Response('out_trade_no missing', { status: 400, headers: corsHeaders })

    const { data: order } = await supabase
      .from('billing_orders')
      .select('id, user_id, plan_cycle, status')
      .eq('out_trade_no', outTradeNo)
      .maybeSingle()

    if (!order) return new Response('order not found', { status: 404, headers: corsHeaders })

    if (order.status === 'paid') {
      return new Response('success', { status: 200, headers: corsHeaders })
    }

    if (tradeStatus !== 'TRADE_SUCCESS') {
      await supabase
        .from('billing_orders')
        .update({
          status: 'failed',
          provider_trade_no: tradeNo,
          notify_payload: payload,
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id)
      return new Response('success', { status: 200, headers: corsHeaders })
    }

    const nowIso = new Date().toISOString()

    const { data: profile } = await supabase
      .from('profiles')
      .select('subscription_end_at, subscription_plan')
      .eq('id', order.user_id)
      .single()

    const isLifetime = order.plan_cycle === 'lifetime'
    const alreadyLifetime = profile?.subscription_plan === 'lifetime'
    const currentEnd = profile?.subscription_end_at && new Date(profile.subscription_end_at) > new Date(nowIso)
      ? profile.subscription_end_at
      : nowIso
    const nextEnd = isLifetime || alreadyLifetime
      ? null
      : addMonths(currentEnd, order.plan_cycle === 'annual' ? 12 : 1)
    const nextPlan = alreadyLifetime ? 'lifetime' : (order.plan_cycle as 'monthly' | 'annual' | 'lifetime')

    await supabase
      .from('profiles')
      .update({
        tier: 'pro',
        billing_provider: 'zpay',
        billing_customer_id: payload.pid || null,
        billing_subscription_id: outTradeNo,
        subscription_status: 'active',
        subscription_plan: nextPlan,
        subscription_end_at: nextEnd,
        updated_at: nowIso,
      })
      .eq('id', order.user_id)

    await supabase
      .from('billing_orders')
      .update({
        status: 'paid',
        provider_trade_no: tradeNo,
        paid_at: nowIso,
        notify_payload: payload,
        updated_at: nowIso,
      })
      .eq('id', order.id)

    return new Response('success', { status: 200, headers: corsHeaders })
  } catch {
    return new Response('error', { status: 500, headers: corsHeaders })
  }
})
