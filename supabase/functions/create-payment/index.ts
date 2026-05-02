import { createClient } from 'npm:@supabase/supabase-js@2.49.8'
import md5 from 'npm:blueimp-md5@2.19.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

type BillingCycle = 'monthly' | 'annual'

function signPayload(params: Record<string, string>, key: string): string {
  const base = Object.keys(params)
    .filter((k) => k !== 'sign' && k !== 'sign_type' && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&')
  return md5(base + key)
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const zpayBase = Deno.env.get('ZPAY_BASE_URL') || 'https://z-pay.cn'
    const zpayPid = Deno.env.get('ZPAY_PID')
    const zpayKey = Deno.env.get('ZPAY_KEY')
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnon = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRole = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!zpayPid || !zpayKey || !supabaseUrl || !supabaseAnon || !serviceRole) {
      throw new Error('Missing ZPAY or Supabase env vars')
    }

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const userClient = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } },
    })
    const adminClient = createClient(supabaseUrl, serviceRole)

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser()

    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const { userId, billingCycle } = (await req.json()) as {
      userId: string
      billingCycle: BillingCycle
    }

    if (!userId || userId !== user.id) {
      return new Response(JSON.stringify({ error: 'userId mismatch' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const cycle = billingCycle === 'monthly' ? 'monthly' : 'annual'
    const money = cycle === 'monthly'
      ? Deno.env.get('ZPAY_MONTHLY_PRICE') || '4.99'
      : Deno.env.get('ZPAY_ANNUAL_PRICE') || '35.99'

    const outTradeNo = `ts_${cycle}_${Date.now()}_${crypto.randomUUID().slice(0, 8)}`
    const origin = req.headers.get('origin') || Deno.env.get('SITE_URL') || 'http://localhost:5173'

    const payload: Record<string, string> = {
      pid: zpayPid,
      type: Deno.env.get('ZPAY_DEFAULT_TYPE') || 'alipay',
      out_trade_no: outTradeNo,
      notify_url: `${supabaseUrl}/functions/v1/zpay-webhook`,
      return_url: `${origin}/?billing=success`,
      name: cycle === 'monthly' ? 'TrailSnap Pro Monthly' : 'TrailSnap Pro Annual',
      money,
      param: JSON.stringify({ user_id: userId, cycle }),
      sign_type: 'MD5',
    }
    payload.sign = signPayload(payload, zpayKey)

    await adminClient.from('billing_orders').insert({
      provider: 'zpay',
      user_id: userId,
      out_trade_no: outTradeNo,
      amount: Number(money),
      currency: 'CNY',
      plan_cycle: cycle,
      status: 'pending',
      payload,
    })

    const query = new URLSearchParams(payload).toString()
    const url = `${zpayBase}/submit.php?${query}`

    return new Response(JSON.stringify({ url, outTradeNo }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
