import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { supabase, isRecoveryPending, RECOVERY_EVENT } from './supabaseClient'
import LoadingSpinner from './components/LoadingSpinner'

// Public pages (small, loaded eagerly)
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import EmailVerificationPage from './pages/EmailVerificationPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'

// Role pages are code-split so students never download admin/chart code they don't use
const StudentDashboard      = lazy(() => import('./pages/StudentDashboard'))
const AssessmentPage        = lazy(() => import('./pages/AssessmentPage'))
const AssessmentResultPage  = lazy(() => import('./pages/AssessmentResultPage'))
const MoodTrackerPage       = lazy(() => import('./pages/MoodTrackerPage'))
const ChatPage              = lazy(() => import('./pages/ChatPage'))
const CopingStrategiesPage  = lazy(() => import('./pages/CopingStrategiesPage'))

const AdminDashboard          = lazy(() => import('./pages/AdminDashboard'))
const AdminAssessmentsPage    = lazy(() => import('./pages/AdminAssessmentsPage'))
const AdminRiskMonitoringPage = lazy(() => import('./pages/AdminRiskMonitoringPage'))
const AdminAnalyticsPage      = lazy(() => import('./pages/AdminAnalyticsPage'))

const SuperAdminDashboard = lazy(() => import('./pages/SuperAdminDashboard'))
const SuperAdminUsersPage = lazy(() => import('./pages/SuperAdminUsersPage'))

const HOME_BY_ROLE = { student: '/', counselor: '/counselor', superadmin: '/superadmin' }

// Protected Route Component
const ProtectedRoute = ({ children, requiredRole = null }) => {
  const { isAuthenticated, loading, profile } = useAuth()

  // Wait for the session AND the DB role before deciding anything
  if (loading) return <LoadingSpinner />
  if (!isAuthenticated) return <Navigate to="/login" replace />

  // Trust only the DB-loaded profile role — never JWT user_metadata
  const role = profile?.role
  if (requiredRole && role !== requiredRole) {
    return <Navigate to={HOME_BY_ROLE[role] || '/login'} replace />
  }

  return <Suspense fallback={<LoadingSpinner />}>{children}</Suspense>
}

const protect = (role, Page) => (
  <ProtectedRoute requiredRole={role}>
    <Page />
  </ProtectedRoute>
)

// While a password-reset link is being used, keep the user on /reset-password.
// The recovery session must not work as a normal login.
const RecoveryGuard = () => {
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    const goToReset = async () => {
      if (!isRecoveryPending() || window.location.pathname === '/reset-password') return
      // Wait until Supabase has read the token from the link's URL hash.
      // Navigating earlier would drop the hash and lose the recovery session.
      await supabase.auth.getSession()
      if (active && isRecoveryPending() && window.location.pathname !== '/reset-password') {
        navigate('/reset-password', { replace: true })
      }
    }
    goToReset()
    window.addEventListener(RECOVERY_EVENT, goToReset)
    return () => {
      active = false
      window.removeEventListener(RECOVERY_EVENT, goToReset)
    }
  }, [location.pathname, navigate])

  return null
}

const App = () => {
  return (
    <Router>
      <AuthProvider>
        <RecoveryGuard />
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<EmailVerificationPage />} />
          <Route path="/forgot" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Student Routes */}
          <Route path="/"                  element={protect('student', StudentDashboard)} />
          <Route path="/assessment"        element={protect('student', AssessmentPage)} />
          <Route path="/assessment-result" element={protect('student', AssessmentResultPage)} />
          <Route path="/mood-tracker"      element={protect('student', MoodTrackerPage)} />
          <Route path="/chat"              element={protect('student', ChatPage)} />
          <Route path="/coping-strategies" element={protect('student', CopingStrategiesPage)} />

          {/* Counselor Routes */}
          <Route path="/counselor"                 element={protect('counselor', AdminDashboard)} />
          <Route path="/counselor/assessments"     element={protect('counselor', AdminAssessmentsPage)} />
          <Route path="/counselor/risk-monitoring" element={protect('counselor', AdminRiskMonitoringPage)} />

          {/* Legacy /admin redirects → /counselor */}
          <Route path="/admin" element={<Navigate to="/counselor" replace />} />
          <Route path="/admin/assessments" element={<Navigate to="/counselor/assessments" replace />} />
          <Route path="/admin/risk-monitoring" element={<Navigate to="/counselor/risk-monitoring" replace />} />

          {/* Super Admin Routes */}
          <Route path="/superadmin"           element={protect('superadmin', SuperAdminDashboard)} />
          <Route path="/superadmin/users"     element={protect('superadmin', SuperAdminUsersPage)} />
          <Route path="/superadmin/analytics" element={protect('superadmin', AdminAnalyticsPage)} />

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App
