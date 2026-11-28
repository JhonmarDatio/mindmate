import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, CheckCircle, ArrowRight } from 'lucide-react'
import { supabase, AUTH_URL_ERROR, isRecoveryPending, clearRecoveryPending } from '../supabaseClient'
import { updatePassword, signOut } from '../utils/authUtils'
import PasswordStrengthIndicator from '../components/PasswordStrengthIndicator'
import AuthLayout, { AuthField, AuthButton, AuthAlert, LockIcon, AuthFooter, AuthLink } from '../components/AuthLayout'

const EXPIRED_MESSAGE =
  'This reset link is invalid or has expired. Links work only once and expire after a short time. Please request a new one.'

// Link from a custom email template: /reset-password?token_hash=...&type=recovery
const readTokenHash = () => {
  const q = new URLSearchParams(window.location.search)
  return q.get('type') === 'recovery' ? q.get('token_hash') : null
}

const ResetPasswordPage = () => {
  const navigate = useNavigate()
  const tokenHash = useRef(readTokenHash())

  // checking → ready | invalid ; ready → success
  const [status, setStatus] = useState(tokenHash.current ? 'ready' : 'checking')
  const [linkError, setLinkError] = useState(AUTH_URL_ERROR ? EXPIRED_MESSAGE : '')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Wait for the recovery session that the email link creates
  useEffect(() => {
    if (tokenHash.current) return undefined
    if (AUTH_URL_ERROR) { setStatus('invalid'); return undefined }

    let done = false
    const ready = () => { if (!done) { done = true; setStatus('ready') } }
    const invalid = () => {
      if (done) return
      done = true
      clearRecoveryPending()
      setLinkError(EXPIRED_MESSAGE)
      setStatus('invalid')
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session && (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN' || event === 'INITIAL_SESSION')) ready()
    })

    // getSession() resolves after the client has finished reading the link in the URL
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) ready()
      else setTimeout(invalid, 1500) // small grace period for a late PASSWORD_RECOVERY event
    })

    const timer = setTimeout(invalid, 10000)

    return () => { clearTimeout(timer); subscription.unsubscribe() }
  }, [])

  // After success, go to login
  useEffect(() => {
    if (status !== 'success') return undefined
    const t = setTimeout(() => navigate('/login', { replace: true }), 3000)
    return () => clearTimeout(t)
  }, [status, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) return setError('Passwords do not match')
    if (password.length < 8) return setError('Password must be at least 8 characters long')
    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
      return setError('Password must contain uppercase, lowercase, and numbers')
    }

    setLoading(true)
    try {
      // token_hash links are verified only now, so email scanners that open
      // the link first cannot use up the one-time token.
      if (tokenHash.current) {
        const { error: otpError } = await supabase.auth.verifyOtp({ token_hash: tokenHash.current, type: 'recovery' })
        if (otpError) {
          setLinkError(EXPIRED_MESSAGE)
          setStatus('invalid')
          return
        }
        tokenHash.current = null
        window.history.replaceState(window.history.state, '', '/reset-password')
      }

      const result = await updatePassword(password)
      if (!result.success) {
        setError(result.error || 'Failed to update password')
        return
      }

      // End the recovery session so the user signs in fresh with the new password.
      clearRecoveryPending()
      await signOut()
      setStatus('success')
    } catch (err) {
      console.error('Password reset error:', err)
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const backToLogin = async (e) => {
    e.preventDefault()
    const hadRecovery = isRecoveryPending()
    clearRecoveryPending()
    if (hadRecovery) await signOut()
    navigate('/login', { replace: true })
  }

  const eyeButton = (shown, toggle) => (
    <button type="button" onClick={toggle} aria-label={shown ? 'Hide password' : 'Show password'}
      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}>
      {shown ? <EyeOff size={15} /> : <Eye size={15} />}
    </button>
  )

  if (status === 'success') {
    return (
      <AuthLayout title="PASSWORD UPDATED" subtitle="You can now log in with your new password">
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
          <CheckCircle size={56} color="#16a34a" />
        </div>
        <AuthAlert type="success">Your password has been changed. Redirecting to login in 3 seconds...</AuthAlert>
        <AuthButton type="button" onClick={() => navigate('/login', { replace: true })}>
          <span>GO TO LOGIN</span><ArrowRight size={17} />
        </AuthButton>
      </AuthLayout>
    )
  }

  if (status === 'invalid') {
    return (
      <AuthLayout title="LINK EXPIRED" subtitle="We couldn't verify your reset link">
        <AuthAlert>{linkError || EXPIRED_MESSAGE}</AuthAlert>
        <AuthButton type="button" onClick={() => navigate('/forgot', { replace: true })}>
          <span>REQUEST NEW LINK</span><ArrowRight size={17} />
        </AuthButton>
        <AuthFooter>
          <AuthLink to="/login">Back to Login</AuthLink>
        </AuthFooter>
      </AuthLayout>
    )
  }

  if (status === 'checking') {
    return (
      <AuthLayout title="RESET PASSWORD" subtitle="Verifying your reset link...">
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0' }}>
          <div className="animate-spin" style={{ width: '32px', height: '32px', borderRadius: '50%',
            border: '3px solid #bbf7d0', borderTopColor: '#166534' }} />
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="RESET PASSWORD" subtitle="Create a new password for your MindMate account">
      {error && <AuthAlert>{error}</AuthAlert>}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <AuthField
            icon={<LockIcon />}
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            autoComplete="new-password"
            placeholder="New password"
            aria-label="New password"
            trailing={eyeButton(showPassword, () => setShowPassword(!showPassword))}
          />
          <PasswordStrengthIndicator password={password} />
        </div>

        <AuthField
          icon={<LockIcon />}
          type={showConfirmPassword ? 'text' : 'password'}
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
          required
          autoComplete="new-password"
          placeholder="Confirm new password"
          aria-label="Confirm new password"
          trailing={eyeButton(showConfirmPassword, () => setShowConfirmPassword(!showConfirmPassword))}
        />

        <AuthButton type="submit" loading={loading}>
          {loading ? 'Updating...' : <><span>UPDATE PASSWORD</span><ArrowRight size={17} /></>}
        </AuthButton>
      </form>

      <AuthFooter>
        Remembered your password?{' '}
        <AuthLink to="/login" onClick={backToLogin}>Back to Login</AuthLink>
      </AuthFooter>
    </AuthLayout>
  )
}

export default ResetPasswordPage
