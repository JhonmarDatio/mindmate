import React from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { LogOut, Menu, X, Home, BarChart3, Users, Smile, MessagesSquare, AlertTriangle, BookOpen, ShieldCheck, UserCog, Sprout } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import RiskAlerts from './RiskAlerts'

const Sidebar = ({ isOpen, setIsOpen, role = 'student' }) => {
  const navigate = useNavigate()
  const location = useLocation()
  const { logout } = useAuth()
  const [showLogoutModal, setShowLogoutModal] = React.useState(false)

  const handleLogout = async () => {
    setShowLogoutModal(false)
    navigate('/login', { replace: true })
    await logout()
  }

  const studentLinks = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Assessment', href: '/assessment', icon: BarChart3 },
    { label: 'Mood Tracker', href: '/mood-tracker', icon: Smile },
    { label: 'AI Chat', href: '/chat', icon: MessagesSquare },
    { label: 'Coping Strategies', href: '/coping-strategies', icon: BookOpen },
  ]

  const counselorLinks = [
    { label: 'Dashboard', href: '/counselor', icon: Home },
    { label: 'Student Records', href: '/counselor/assessments', icon: Users },
    { label: 'High-Risk Alerts', href: '/counselor/risk-monitoring', icon: AlertTriangle },
  ]

  const superadminLinks = [
    { label: 'Overview',         href: '/superadmin',       icon: ShieldCheck },
    { label: 'Manage Accounts',  href: '/superadmin/users', icon: UserCog },
    { label: 'System Analytics', href: '/superadmin/analytics', icon: BarChart3 },
  ]

  const links =
    role === 'student'
      ? studentLinks
      : role === 'counselor'
      ? counselorLinks
      : superadminLinks

  const portalLabel =
    role === 'student'
      ? 'Student Portal'
      : role === 'counselor'
      ? 'Counselor Portal'
      : 'Admin Portal'

  const hoverBg     = role === 'superadmin' ? 'hover:bg-gray-700' : 'hover:bg-teal-700'
  const borderColor = role === 'superadmin' ? 'border-gray-700/60' : 'border-teal-700/60'
  const mobileBtn   = role === 'superadmin' ? 'bg-gray-700' : 'bg-teal-600'
  const usesEmeraldTheme = role === 'student' || role === 'counselor'

  const isActive = (href) => location.pathname === href

  return (
    <>
      <div
        className={`fixed left-0 top-0 h-dvh w-64 max-w-full text-white shadow-lg transform transition-transform duration-300 z-40 overflow-hidden flex flex-col ${
          usesEmeraldTheme ? 'bg-gradient-to-b from-[#064e3b] via-[#075941] to-[#022c22]' : 'bg-gray-900'
        } ${isOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
        } lg:visible lg:translate-x-0`}
      >
        {usesEmeraldTheme && (
          <div className="pointer-events-none absolute bottom-20 left-0 text-emerald-300/20">
            <Sprout className="h-44 w-44 -rotate-12" strokeWidth={1} />
          </div>
        )}
        <div className="p-6 flex-1 overflow-y-auto">
          <div className="flex items-center gap-3 mb-8 flex-shrink-0">
            <div className="w-12 h-12 rounded-full overflow-hidden shadow-md flex-shrink-0">
              <img src="/gordon-college-logo.png" alt="MindMate Logo" className="w-full h-full object-cover" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-lg truncate">MindMate</h1>
              <p className="text-xs text-teal-200 truncate">{portalLabel}</p>
            </div>
          </div>

          <nav className="space-y-1">
            {links.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-lg transition-all duration-200 no-underline overflow-hidden ${
                  isActive(link.href)
                    ? `${usesEmeraldTheme ? 'bg-emerald-400/25 shadow-sm' : 'bg-gray-700'} text-white`
                    : `text-teal-100 ${hoverBg} hover:text-white`
                }`}
              >
                <link.icon className="w-4 h-4 flex-shrink-0" />
                <span className="text-sm truncate">{link.label}</span>
              </Link>
            ))}
          </nav>
        </div>

        <div className={`relative p-6 border-t ${borderColor} flex-shrink-0`}>
          <button
            onClick={() => setShowLogoutModal(true)}
            className="w-full flex items-center justify-center gap-2 bg-transparent border border-teal-600 hover:bg-red-600 hover:border-red-600 text-teal-100 hover:text-white font-medium py-2 px-4 rounded-xl transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
            <div className="text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <LogOut className="w-6 h-6 text-red-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Sign Out</h2>
              <p className="text-sm text-gray-600">Are you sure you want to sign out?</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
        aria-expanded={isOpen}
        className={`lg:hidden fixed top-3 z-50 p-2.5 ${isOpen ? 'left-[calc(min(100vw,16rem)-3.25rem)]' : 'left-4'} ${mobileBtn} text-white rounded-xl`}
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {isOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setIsOpen(false)} />
      )}
    </>
  )
}

const StudentLayout = ({ children, pageTitle }) => {
  const [sidebarOpen, setSidebarOpen] = React.useState(false)
  return (
    <div className="flex min-h-screen bg-[#f8fbfa]">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} role="student" />
      <main className="flex-1 w-full lg:ml-64">
        <div className="lg:hidden h-16"></div>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {pageTitle && (
            <div className="mb-6 border-b border-[#d7e9e4] pb-4">
              <h1 className="text-2xl font-bold tracking-tight text-[#064e3b]">{pageTitle}</h1>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  )
}

const CounselorLayout = ({ children, pageTitle }) => {
  const [sidebarOpen, setSidebarOpen] = React.useState(false)
  return (
    <div className="flex min-h-screen bg-[#f4f9f7]">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} role="counselor" />
      <RiskAlerts />
      <main className="min-w-0 flex-1 lg:ml-64">
        <div className="flex h-[68px] items-center border-b border-emerald-900/10 bg-white pl-[72px] pr-4 text-sm font-semibold text-emerald-900 lg:hidden">
          MindMate Counselor Portal
        </div>
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8 xl:px-8">
          {pageTitle && (
            <div className="mb-5 rounded-2xl border border-emerald-900/10 bg-[#e3f3ed] px-4 py-4 sm:px-6 sm:py-5">
              <h1 className="text-2xl font-bold tracking-tight text-emerald-950 sm:text-3xl">{pageTitle}</h1>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  )
}

const SuperAdminLayout = ({ children, pageTitle }) => {
  const [sidebarOpen, setSidebarOpen] = React.useState(false)
  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} role="superadmin" />
      <main className="flex-1 w-full lg:ml-64">
        <div className="lg:hidden h-16"></div>
        <div className="max-w-7xl mx-auto px-4 py-8">
          {pageTitle && <div className="mb-8"><h1 className="text-3xl font-bold text-gray-900">{pageTitle}</h1></div>}
          {children}
        </div>
      </main>
    </div>
  )
}

const AdminLayout = CounselorLayout

export { StudentLayout, CounselorLayout, AdminLayout, SuperAdminLayout, Sidebar }
