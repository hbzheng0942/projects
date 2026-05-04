const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  const siteUrl = Deno.env.get('SITE_URL') || 'http://localhost:5173'
  const url = Deno.env.get('ZPAY_MEMBER_PORTAL_URL') || `${siteUrl}/account/billing`
  return new Response(JSON.stringify({ url }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
