import Stripe from 'npm:stripe@16.12.0'
import { createClient } from 'npm:@supabase/supabase-js@2.49.8'

const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY')
const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')
const supabaseUrl = Deno.env.get('SUPABASE_URL')
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

if (!stripeSecret || !webhookSecret || !supabaseUrl || !serviceRoleKey) {
  throw new Error('Missing required Stripe/Supabase env vars for webhook')
}

const stripe = new Stripe(stripeSecret)
const supabase = createClient(supabaseUrl, serviceRoleKey)

const ACTIVE_STATUSES = new Set(['active', 'trialing'])

Deno.serve(async (req) => {
  try {
    const body = await req.text()
    const sig = req.headers.get('stripe-signature')
    if (!sig) return new Response('Missing stripe-signature header', { status: 400 })

    const event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret)

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        const userId = session.metadata?.user_id
        const subscriptionId =
          typeof session.subscription === 'string' ? session.subscription : session.subscription?.id
        if (!userId || !subscriptionId) break

        const subscription = await stripe.subscriptions.retrieve(subscriptionId)

        await supabase
          .from('profiles')
          .update({
            tier: 'pro',
            stripe_customer_id:
              typeof session.customer === 'string' ? session.customer : session.customer?.id,
            stripe_subscription_id: subscription.id,
            subscription_status: subscription.status,
            subscription_end_at: new Date(subscription.current_period_end * 1000).toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId)
        break
      }

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription

        const { data: profileBySub } = await supabase
          .from('profiles')
          .select('id')
          .eq('stripe_subscription_id', subscription.id)
          .maybeSingle()

        let profileId = profileBySub?.id ?? null

        if (!profileId && subscription.customer) {
          const customerId =
            typeof subscription.customer === 'string'
              ? subscription.customer
              : subscription.customer.id
          const { data: profileByCustomer } = await supabase
            .from('profiles')
            .select('id')
            .eq('stripe_customer_id', customerId)
            .maybeSingle()
          profileId = profileByCustomer?.id ?? null
        }

        if (!profileId) break

        const isActive = ACTIVE_STATUSES.has(subscription.status)

        await supabase
          .from('profiles')
          .update({
            tier: isActive ? 'pro' : 'free',
            subscription_status: subscription.status,
            subscription_end_at: subscription.current_period_end
              ? new Date(subscription.current_period_end * 1000).toISOString()
              : null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', profileId)
        break
      }

      default:
        break
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown webhook error'
    return new Response(message, { status: 400 })
  }
})
