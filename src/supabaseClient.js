import { createClient } from '@supabase/supabase-js'

// Initialize Supabase client
// Update these with your Supabase credentials
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn('Supabase credentials not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env file')
}

// ── Password-recovery detection ──────────────────────────────
// Read the email-link markers BEFORE the client is created: the client clears the
// URL hash once it turns it into a session. A reset link can land on any page
// (Supabase falls back to the Site URL when /reset-password is not an allowed
// Redirect URL), so this flag lets the app send the user to /reset-password
// instead of treating the recovery session as a normal login.
export const RECOVERY_FLAG = 'mm_password_recovery'
export const RECOVERY_EVENT = 'mm-password-recovery'

const setRecoveryPending = () => {
  try { sessionStorage.setItem(RECOVERY_FLAG, '1') } catch { /* storage blocked */ }
}

export const isRecoveryPending = () => {
  try { return sessionStorage.getItem(RECOVERY_FLAG) === '1' } catch { return false }
}

export const clearRecoveryPending = () => {
  try { sessionStorage.removeItem(RECOVERY_FLAG) } catch { /* storage blocked */ }
}

const urlHash  = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.hash.replace(/^#/, ''))
const urlQuery = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)

if (urlHash.get('type') === 'recovery' || urlQuery.get('type') === 'recovery') setRecoveryPending()

// Message from an expired or already-used email link (e.g. otp_expired)
export const AUTH_URL_ERROR =
  urlHash.get('error_description') || urlQuery.get('error_description') || null

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Recovery sessions can also arrive only through the auth event
supabase.auth.onAuthStateChange((event) => {
  if (event === 'PASSWORD_RECOVERY') {
    setRecoveryPending()
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(RECOVERY_EVENT))
  }
})

export default supabase
