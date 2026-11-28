import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { sendPasswordReset } from '../utils/authUtils'
import AuthLayout, { AuthField, AuthButton, AuthAlert, MailIcon, AuthFooter, AuthLink } from '../components/AuthLayout'

const ForgotPasswordPage = () => {
  const [email, setEmail]     = useState('')
  const [sentTo, setSentTo]   = useState('')
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const address = email.trim()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(address)) {
      setError('Please enter a valid email address')
      return
    }

    setLoading(true)
    const result = await sendPasswordReset(address)
    setLoading(false)

    if (result.success) setSentTo(address)
    else setError(result.error || 'Unable to send reset instructions. Please try again.')
  }

  return (
    <AuthLayout
      title="FORGOT PASSWORD"
      subtitle="Enter your email and we'll send you a link to reset your password"
    >
      {error && <AuthAlert>{error}</AuthAlert>}

      {sentTo ? (
        <>
          <AuthAlert type="success">
            If an account exists for <strong>{sentTo}</strong>, a password reset link has been sent.
            Open the link on this device to set a new password. Check your Spam or Promotions
            folder if you don&apos;t see it.
          </AuthAlert>
          <AuthButton type="button" loading={loading} onClick={handleSubmit}>
            {loading ? 'Sending...' : 'RESEND LINK'}
          </AuthButton>
        </>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <AuthField
            icon={<MailIcon />}
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="email"
            placeholder="example@gmail.com"
            aria-label="Email address"
          />

          <AuthButton type="submit" loading={loading}>
            {loading ? 'Sending...' : <><span>SEND RESET LINK</span><ArrowRight size={17} /></>}
          </AuthButton>
        </form>
      )}

      <AuthFooter>
        Remembered your password?{' '}
        <AuthLink to="/login">Back to Login</AuthLink>
      </AuthFooter>
    </AuthLayout>
  )
}

export default ForgotPasswordPage
