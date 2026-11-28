import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { signIn, resendVerificationEmail } from '../utils/authUtils'
import { Brain, Eye, EyeOff, ArrowRight } from 'lucide-react'
import { AUTH_URL_ERROR, clearRecoveryPending } from '../supabaseClient'

const LINK_ERROR = AUTH_URL_ERROR
  ? 'That email link is invalid or has expired. Please request a new one.'
  : ''

const LoginPage = () => {
  const navigate = useNavigate()
  const [email, setEmail]     = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState(LINK_ERROR)
  const [showResendEmail, setShowResendEmail] = useState(false)
  const [resendingEmail, setResendingEmail]   = useState(false)
  const [showPassword, setShowPassword]       = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setShowResendEmail(false)
    setLoading(true)
    try {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(email)) { setError('Please enter a valid email address'); setLoading(false); return }
      if (!password || password.length < 6) { setError('Please enter a valid password'); setLoading(false); return }
      const authResult = await signIn(email, password)
      if (!authResult.success) {
        setError(authResult.error || 'Failed to sign in. Please check your credentials.')
        if (authResult.error?.includes('verify your email')) setShowResendEmail(true)
        setLoading(false)
        return
      }
      // A normal login ends any unfinished password reset in this tab.
      clearRecoveryPending()
      // App.jsx routes from the database-backed profile after AuthContext loads.
      navigate('/', { replace: true })
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleResendVerification = async () => {
    setResendingEmail(true)
    setError('')
    try {
      const result = await resendVerificationEmail(email)
      if (result.success) navigate('/verify-email', { state: { email } })
      else setError(result.error || 'Failed to resend verification email')
    } catch { setError('Failed to resend email. Please try again.') }
    finally { setResendingEmail(false) }
  }

  return (  
    <div className="px-4 py-6 sm:px-12" style={{
      minHeight: '100vh',
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundImage: "url('/background.png')",
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      boxSizing: 'border-box',
      fontFamily: 'Arial, sans-serif',
    }}>
      {/* Row wrapper */}
      <div style={{
        width: '100%',
        maxWidth: '1100px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0px',
      }}>

        {/* ══ LEFT PANEL (large screens only) ══ */}
        <div className="hidden lg:flex" style={{ width: '520px', flexShrink: 0, flexDirection: 'column', paddingLeft: '40px', paddingRight: '32px' }}>

          {/* Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '28px' }}>
            <div style={{
              width: '56px', height: '56px', borderRadius: '50%',
              background: '#166534', display: 'flex', alignItems: 'center',
              justifyContent: 'center', flexShrink: 0,
            }}>
              <Brain size={30} color="white" strokeWidth={1.8} />
            </div>
            <div>
              <p style={{ fontSize: '30px', fontWeight: '800', color: '#14532d', lineHeight: 1 }}>MindMate</p>
              <p style={{ fontSize: '13px', color: '#166534', marginTop: '4px', fontWeight: '600' }}>AI-Powered Mental Health Support System</p>
            </div>
          </div>

          {/* Headline */}
          <h1 style={{ fontSize: '62px', fontWeight: '800', lineHeight: 1.05, color: '#14532d', marginBottom: '20px' }}>
            Your <span style={{ fontWeight: '900' }}>Mental</span><br />
            Health <span style={{ color: '#16a34a', fontWeight: '900' }}>Matters</span>
          </h1>

          {/* Subtitle */}
          <p style={{ fontSize: '16px', color: '#1a5c38', lineHeight: 1.7, marginBottom: '36px', maxWidth: '340px', fontWeight: '600' }}>
            A comprehensive web application providing<br />mental health support through a smart system.
          </p>

          {/* 4 Features */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px 50px', maxWidth: '420px' }}>
            {[
              {
                icon: <svg viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:'20px',height:'20px'}}><path d="M12 2a9 9 0 1 0 9 9"/><path d="M12 6v6l4 2"/></svg>,
                title: 'Stress Assessment',
                desc: 'Understand your mental well-being',
              },
              {
                icon: <svg viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:'20px',height:'20px'}}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
                title: 'Mood Tracking',
                desc: 'Track your progress over time',
              },
              {
                icon: <svg viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:'20px',height:'20px'}}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
                title: 'AI Support Chat',
                desc: 'Talk to our AI assistant anytime',
              },
              {
                icon: <svg viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{width:'20px',height:'20px'}}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>,
                title: 'Coping Strategies',
                desc: 'Learn healthy ways to manage stress',
              },
            ].map((f, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <div style={{
                  width: '44px', height: '44px', borderRadius: '12px',
                  background: 'rgba(187,247,208,0.65)', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  {f.icon}
                </div>
                <div>
                  <p style={{ fontSize: '14px', fontWeight: '700', color: '#14532d', marginBottom: '2px' }}>{f.title}</p>
                  <p style={{ fontSize: '12px', color: '#166534', lineHeight: 1.5, fontWeight: '600' }}>{f.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Tagline */}
          <p style={{ marginTop: '40px', fontSize: '24px', color: '#14532d', fontStyle: 'italic', fontFamily: 'Arial, sans-serif', fontWeight: '700' }}>
            You're not alone ♡
          </p>
        </div>

        {/* ══ RIGHT PANEL — Login Card ══ */}
        <div className="px-6 pt-10 pb-8 sm:px-11 sm:pt-14 sm:pb-12" style={{
          width: '100%',
          maxWidth: '400px',
          flexShrink: 0,
          background: 'rgba(255,255,255,0.97)',
          borderRadius: '20px',
          boxShadow: '0 8px 40px rgba(0,0,0,0.13)',
          boxSizing: 'border-box',
        }}>

          {/* Gordon College Logo */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
            <img src="/gordon-college-logo.png" alt="Gordon College"
              style={{ width: '90px', height: '90px', objectFit: 'contain' }} />
          </div>

          {/* Title */}
          <h2 style={{ textAlign: 'center', fontSize: '25px', fontWeight: '900',
            color: '#111827', letterSpacing: '2px', margin: '0 0 6px' }}>
            USER LOGIN
          </h2>
          <p style={{ textAlign: 'center', fontSize: '13px', color: '#6b7280', marginBottom: '24px', fontWeight: '600' }}>
            Sign in to access your MindMate portal
          </p>

          {/* Error */}
          {error && (
            <div style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: '10px',
              background: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: '13px' }}>
              {error}
              {showResendEmail && (
                <button onClick={handleResendVerification} disabled={resendingEmail}
                  style={{ marginTop: '8px', width: '100%', background: '#dc2626', color: 'white',
                    border: 'none', borderRadius: '8px', padding: '8px', fontSize: '13px',
                    fontWeight: '600', cursor: 'pointer', opacity: resendingEmail ? 0.5 : 1 }}>
                  {resendingEmail ? 'Sending...' : 'Resend Verification Email'}
                </button>
              )}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

            {/* Email */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px',
              border: '1px solid #d1d5db', borderRadius: '10px', padding: '12px 14px', background: 'white' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8"
                strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px', flexShrink: 0 }}>
                <rect x="2" y="4" width="20" height="16" rx="2"/>
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
              </svg>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                required placeholder="example@gmail.com"
                style={{ flex: 1, border: 'none', outline: 'none', fontSize: '13px',
                  color: '#374151', background: 'transparent' }} />
            </div>

            {/* Password */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px',
              border: '1px solid #d1d5db', borderRadius: '10px', padding: '12px 14px', background: 'white' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8"
                strokeLinecap="round" strokeLinejoin="round" style={{ width: '16px', height: '16px', flexShrink: 0 }}>
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <input type={showPassword ? 'text' : 'password'} value={password}
                onChange={e => setPassword(e.target.value)} required placeholder="Password"
                style={{ flex: 1, border: 'none', outline: 'none', fontSize: '13px',
                  color: '#374151', background: 'transparent' }} />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: 0 }}>
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>

            {/* Forgot password */}
            <div style={{ textAlign: 'right' }}>
              <Link to="/forgot" style={{ fontSize: '13px', color: '#15803d', fontWeight: '500', textDecoration: 'none' }}>
                Forgot password?
              </Link>
            </div>

            {/* LOGIN button */}
            <button type="submit" disabled={loading} style={{
              width: '100%', background: '#166534', color: 'white', border: 'none',
              borderRadius: '50px', padding: '14px', fontSize: '15px', fontWeight: '700',
              letterSpacing: '2px', cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1, display: 'flex', alignItems: 'center',
              justifyContent: 'center', gap: '8px', transition: 'background 0.2s',
            }}
            onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#14532d' }}
            onMouseLeave={e => { e.currentTarget.style.background = '#166534' }}
            >
              {loading ? 'Signing in...' : <><span>LOGIN</span><ArrowRight size={17} /></>}
            </button>

          </form>

          {/* Register */}
          <p style={{ textAlign: 'center', fontSize: '13px', color: '#6b7280', marginTop: '20px', fontWeight: '600' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: '#15803d', fontWeight: '700', textDecoration: 'none' }}>
              Create Account
            </Link>
          </p>
        </div>
        {/* end right panel */}

      </div>
    </div>
  )
}

export default LoginPage
