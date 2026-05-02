import { supabase } from './supabase'

export type BillingCycle = 'monthly' | 'annual'

function getPriceId(billingCycle: BillingCycle): string {
  const monthly = import.meta.env.VITE_STRIPE_MONTHLY_PRICE_ID as string | undefined
  const annual = import.meta.env.VITE_STRIPE_ANNUAL_PRICE_ID as string | undefined
  const value = billingCycle === 'annual' ? annual : monthly
  if (!value) {
    throw new Error(
      `Missing Stripe price ID env var for ${billingCycle}. Set VITE_STRIPE_${billingCycle === 'annual' ? 'ANNUAL' : 'MONTHLY'}_PRICE_ID.`,
    )
  }
  return value
}

export async function createCheckoutSession(opts: {
  userId: string
  billingCycle: BillingCycle
}): Promise<string> {
  const priceId = getPriceId(opts.billingCycle)
  const { data, error } = await supabase.functions.invoke('create-checkout', {
    body: {
      userId: opts.userId,
      priceId,
    },
  })
  if (error) throw new Error(error.message || 'Failed to create checkout session')
  if (!data?.url) throw new Error('Checkout URL missing from response')
  return data.url as string
}

export async function createCustomerPortalSession(userId: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke('create-customer-portal', {
    body: { userId },
  })
  if (error) throw new Error(error.message || 'Failed to create customer portal session')
  if (!data?.url) throw new Error('Customer portal URL missing from response')
  return data.url as string
}
