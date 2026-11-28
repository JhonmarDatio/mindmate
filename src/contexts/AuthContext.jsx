import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { supabase } from '../supabaseClient'

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null)
  const [profile, setProfile] = useState(null)
  // loading stays true until we know the session AND the real role from the DB,
  // so counselors/superadmins are never routed as students while it loads.
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const loadedUserId = useRef(null)

  const fetchProfile = async (authUser) => {
    const { data, error: profileError } = await supabase
      .from('profiles')
      .select('id, name, role, consent_status, email')
      .eq('id', authUser.id)
      .single()

    if (profileError || !data) {
      // No profile row (e.g. account removed) or DB unreachable
      return { profile: null, error: profileError?.message || 'Profile not found' }
    }

    const role = data.role || 'student'
    return {
      profile: {
        ...data,
        role,
        email: data.email || authUser.email,
        user_metadata: { name: data.name || authUser.user_metadata?.name || '', role },
      },
      error: null,
    }
  }

  useEffect(() => {
    let mounted = true

    const loadUser = async (authUser, { force = false } = {}) => {
      if (!force && loadedUserId.current === authUser.id) return
      loadedUserId.current = authUser.id
      setUser(authUser)
      setLoading(true)

      const { profile: p, error: profileError } = await fetchProfile(authUser)
      if (!mounted) return

      if (!p) {
        setError(profileError)
        setProfile(null)
        setUser(null)
        loadedUserId.current = null
        await supabase.auth.signOut()
      } else {
        setError(null)
        setProfile(p)
      }
      setLoading(false)
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return

      // Never await Supabase calls directly inside this callback (can deadlock);
      // defer to the next tick instead.
      if (event === 'SIGNED_OUT' || !session?.user) {
        loadedUserId.current = null
        setUser(null)
        setProfile(null)
        setLoading(false)
        return
      }

      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
        // Mark as loading synchronously so a redirect right after login
        // waits for the profile instead of bouncing back to /login.
        if (loadedUserId.current !== session.user.id) setLoading(true)
        setTimeout(() => loadUser(session.user), 0)
      } else if (event === 'USER_UPDATED') {
        setTimeout(() => loadUser(session.user, { force: true }), 0)
      } else if (event === 'TOKEN_REFRESHED') {
        setUser(session.user)
      }
    })

    // Safety net — if auth never responds, stop the spinner
    const safetyTimeout = setTimeout(() => {
      if (mounted) setLoading(false)
    }, 8000)

    return () => {
      mounted = false
      clearTimeout(safetyTimeout)
      subscription.unsubscribe()
    }
  }, [])

  const logout = async () => {
    try {
      loadedUserId.current = null
      setUser(null)
      setProfile(null)
      setError(null)
      await supabase.auth.signOut()
    } catch (err) {
      console.error('Logout error:', err)
    }
  }

  const value = {
    user,
    profile,
    loading,
    error,
    isAuthenticated: !!user && !!profile,
    isStudent:    profile?.role === 'student',
    isCounselor:  profile?.role === 'counselor',
    isAdmin:      profile?.role === 'superadmin',
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
