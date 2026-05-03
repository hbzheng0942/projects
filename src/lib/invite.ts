import { supabase } from './supabase'

interface ClaimInviteResult {
  ok: boolean
  error?: string
  trial_end_at?: string
  trial_start_at?: string
  code?: string
}

const INVITE_ERROR_COPY: Record<string, string> = {
  not_authenticated: 'Please sign in first.',
  missing_code: 'Invite code is required.',
  invalid_code: 'Invalid invite code.',
  code_inactive: 'This invite code is inactive.',
  code_expired: 'This invite code has expired.',
  code_exhausted: 'This invite code has reached its usage limit.',
  invite_already_used: 'This account has already used an invite code.',
  already_lifetime: 'Lifetime members do not need invite trials.',
}

export async function claimInviteCode(code: string): Promise<ClaimInviteResult> {
  const normalized = code.trim()
  if (!normalized) {
    return { ok: false, error: 'Invite code is required.' }
  }

  const { data, error } = await supabase.rpc('claim_invite_code', { p_code: normalized })
  if (error) {
    throw new Error(error.message || 'Failed to claim invite code.')
  }

  const result = (data ?? {}) as ClaimInviteResult
  if (!result.ok) {
    return {
      ...result,
      error: INVITE_ERROR_COPY[result.error ?? ''] ?? 'Unable to claim this invite code.',
    }
  }

  return result
}
