// Shared look for the public auth pages (Login, Forgot Password, Reset Password):
// background image, MindMate brand panel on large screens, and the white card.
import { Link } from 'react-router-dom'
import { Brain } from 'lucide-react'

const iconStyle = { width: '16px', height: '16px', flexShrink: 0 }

export const MailIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" style={iconStyle}>
    <rect x="2" y="4" width="20" height="16" rx="2"/>
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
  </svg>
)

export const LockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#9ca3af" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" style={iconStyle}>
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
  </svg>
)

const featureIcon = (children) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="2" strokeLinecap="round"
    strokeLinejoin="round" style={{ width: '20px', height: '20px' }}>
    {children}
  </svg>
)

const FEATURES = [
  { icon: featureIcon(<><path d="M12 2a9 9 0 1 0 9 9"/><path d="M12 6v6l4 2"/></>),
    title: 'Stress Assessment', desc: 'Understand your mental well-being' },
  { icon: featureIcon(<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>),
    title: 'Mood Tracking', desc: 'Track your progress over time' },
  { icon: featureIcon(<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>),
    title: 'AI Support Chat', desc: 'Talk to our AI assistant anytime' },
  { icon: featureIcon(<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></>),
    title: 'Coping Strategies', desc: 'Learn healthy ways to manage stress' },
]

/** Input row with a leading icon, styled like the login fields. */
export const AuthField = ({ icon, trailing, ...inputProps }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '10px',
    border: '1px solid #d1d5db', borderRadius: '10px', padding: '12px 14px', background: 'white' }}>
    {icon}
    <input {...inputProps}
      style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', fontSize: '13px',
        color: '#374151', background: 'transparent' }} />
    {trailing}
  </div>
)

/** Green pill button, same as the LOGIN button. */
export const AuthButton = ({ loading, children, ...props }) => (
  <button {...props} disabled={loading || props.disabled} style={{
    width: '100%', background: '#166534', color: 'white', border: 'none',
    borderRadius: '50px', padding: '14px', fontSize: '15px', fontWeight: '700',
    letterSpacing: '2px', cursor: loading ? 'not-allowed' : 'pointer',
    opacity: loading ? 0.7 : 1, display: 'flex', alignItems: 'center',
    justifyContent: 'center', gap: '8px', transition: 'background 0.2s',
  }}
  onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#14532d' }}
  onMouseLeave={e => { e.currentTarget.style.background = '#166534' }}
  >
    {children}
  </button>
)

/** Red (error) or green (success) message box. */
export const AuthAlert = ({ type = 'error', children }) => {
  const ok = type === 'success'
  return (
    <div role={ok ? 'status' : 'alert'} style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: '10px',
      background: ok ? '#f0fdf4' : '#fef2f2', border: `1px solid ${ok ? '#bbf7d0' : '#fecaca'}`,
      color: ok ? '#15803d' : '#dc2626', fontSize: '13px', lineHeight: 1.5 }}>
      {children}
    </div>
  )
}

const AuthLayout = ({ title, subtitle, children }) => (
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
    <div style={{ width: '100%', maxWidth: '1100px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>

      {/* ══ LEFT PANEL (large screens only) ══ */}
      <div className="hidden lg:flex" style={{ width: '520px', flexShrink: 0, flexDirection: 'column', paddingLeft: '40px', paddingRight: '32px' }}>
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

        <h1 style={{ fontSize: '62px', fontWeight: '800', lineHeight: 1.05, color: '#14532d', marginBottom: '20px' }}>
          Your <span style={{ fontWeight: '900' }}>Mental</span><br />
          Health <span style={{ color: '#16a34a', fontWeight: '900' }}>Matters</span>
        </h1>

        <p style={{ fontSize: '16px', color: '#1a5c38', lineHeight: 1.7, marginBottom: '36px', maxWidth: '340px', fontWeight: '600' }}>
          A comprehensive web application providing<br />mental health support through a smart system.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px 50px', maxWidth: '420px' }}>
          {FEATURES.map((f) => (
            <div key={f.title} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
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

        <p style={{ marginTop: '40px', fontSize: '24px', color: '#14532d', fontStyle: 'italic', fontFamily: 'Arial, sans-serif', fontWeight: '700' }}>
          You&apos;re not alone ♡
        </p>
      </div>

      {/* ══ RIGHT PANEL — Card ══ */}
      <div className="px-6 pt-10 pb-8 sm:px-11 sm:pt-14 sm:pb-12" style={{
        width: '100%',
        maxWidth: '400px',
        flexShrink: 0,
        background: 'rgba(255,255,255,0.97)',
        borderRadius: '20px',
        boxShadow: '0 8px 40px rgba(0,0,0,0.13)',
        boxSizing: 'border-box',
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
          <img src="/gordon-college-logo.png" alt="Gordon College"
            style={{ width: '90px', height: '90px', objectFit: 'contain' }} />
        </div>

        <h2 style={{ textAlign: 'center', fontSize: '25px', fontWeight: '900',
          color: '#111827', letterSpacing: '2px', margin: '0 0 6px' }}>
          {title}
        </h2>
        {subtitle && (
          <p style={{ textAlign: 'center', fontSize: '13px', color: '#6b7280', marginBottom: '24px', fontWeight: '600' }}>
            {subtitle}
          </p>
        )}

        {children}
      </div>
    </div>
  </div>
)

/** Small grey line under the card's form. */
export const AuthFooter = ({ children }) => (
  <p style={{ textAlign: 'center', fontSize: '13px', color: '#6b7280', marginTop: '20px', fontWeight: '600' }}>
    {children}
  </p>
)

/** Green link, same as "Create Account" on the login page. */
export const AuthLink = ({ to, onClick, children }) => (
  <Link to={to} onClick={onClick} style={{ color: '#15803d', fontWeight: '700', textDecoration: 'none' }}>
    {children}
  </Link>
)

export default AuthLayout
