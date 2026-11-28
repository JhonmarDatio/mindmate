// databaseUtils.js — Supabase edition
import { supabase } from '../supabaseClient'

// =======================
// ASSESSMENT
// =======================

export const submitAssessment = async (userId, score, percentage, stressLevel, consentStatus, domainScores = null) => {
  try {
    const { data, error } = await supabase
      .from('assessments')
      .insert({
        user_id: userId,
        score,
        percentage,
        stress_level: stressLevel,
        consent_status: consentStatus,
        domain_scores: domainScores,
      })
      .select()
      .single()

    if (error) return { success: false, error: error.message }
    return { success: true, assessment: data }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

export const getUserAssessments = async (userId) => {
  try {
    const { data, error } = await supabase
      .from('assessments')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) return { assessments: null, error: error.message }
    return { assessments: data, error: null }
  } catch (error) {
    return { assessments: null, error: error.message }
  }
}

export const getLatestAssessment = async (userId) => {
  try {
    const { data, error } = await supabase
      .from('assessments')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (error && error.code !== 'PGRST116') return { assessment: null, error: error.message }
    return { assessment: data || null, error: null }
  } catch (error) {
    return { assessment: null, error: error.message }
  }
}

// =======================
// MOOD TRACKING
// =======================

export const logMood = async (userId, moodScore, notes = '') => {
  try {
    const { data, error } = await supabase
      .from('mood_tracking')
      .insert({ user_id: userId, mood_score: moodScore, notes })
      .select()
      .single()

    if (error) return { success: false, error: error.message }
    return { success: true, mood: data }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

export const getUserMoodHistory = async (userId, days = 30) => {
  try {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const { data, error } = await supabase
      .from('mood_tracking')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', startDate.toISOString())
      .order('created_at', { ascending: true })

    if (error) return { moods: null, error: error.message }
    return { moods: data, error: null }
  } catch (error) {
    return { moods: null, error: error.message }
  }
}

// =======================
// CHAT
// =======================

// Chat logs are written only by the ai-chat Edge Function (no client INSERT policy).

export const getUserChatHistory = async (userId) => {
  try {
    const { data, error } = await supabase
      .from('chatbot_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })

    if (error) return { chats: null, error: error.message }
    return { chats: data, error: null }
  } catch (error) {
    return { chats: null, error: error.message }
  }
}

export const getChatSessions = async (userId) => {
  try {
    // Group chats by session_id, get the first message of each session as preview
    const { data, error } = await supabase
      .from('chatbot_logs')
      .select('session_id, message, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) return { sessions: [], error: error.message }

    // Deduplicate by session_id, keep the earliest message as title
    const sessionMap = new Map()
    ;(data || []).forEach((row) => {
      const sid = row.session_id || 'default'
      if (!sessionMap.has(sid)) {
        sessionMap.set(sid, {
          session_id: sid,
          preview: row.message?.slice(0, 50) || 'Chat',
          created_at: row.created_at,
        })
      }
    })

    const sessions = Array.from(sessionMap.values())
    return { sessions, error: null }
  } catch (error) {
    return { sessions: [], error: error.message }
  }
}

export const getSessionMessages = async (userId, sessionId) => {
  try {
    const { data, error } = await supabase
      .from('chatbot_logs')
      .select('*')
      .eq('user_id', userId)
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })

    if (error) return { chats: null, error: error.message }
    return { chats: data, error: null }
  } catch (error) {
    return { chats: null, error: error.message }
  }
}

export const getHighRiskMessages = async (limit = 50) => {
  try {
    // RLS lets staff read only risk-flagged chat logs
    const { data, error } = await supabase
      .from('chatbot_logs')
      .select('id, user_id, message, created_at')
      .eq('risk_flag', true)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) return { riskMessages: null, error: error.message }

    const userIds = [...new Set((data || []).map((c) => c.user_id))]
    const profileMap = {}
    if (userIds.length > 0) {
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, name, email')
        .in('id', userIds)
      ;(profilesData || []).forEach((p) => { profileMap[p.id] = p })
    }

    const riskMessages = (data || []).map((c) => ({
      ...c,
      student_name:  profileMap[c.user_id]?.name  || 'Unknown Student',
      student_email: profileMap[c.user_id]?.email || '',
    }))
    return { riskMessages, error: null }
  } catch (error) {
    return { riskMessages: null, error: error.message }
  }
}

// =======================
// COUNSELOR / ADMIN
// Uses SECURITY DEFINER RPCs (see supabase/migrations) so staff see every
// assessment, but non-consented ones come back without name/email/user_id.
// =======================

export const getAllAssessments = async (filterStressLevel = null, filterDate = null, latestOnly = false) => {
  try {
    const { data, error } = await supabase.rpc('staff_list_assessments', {
      p_stress_level: filterStressLevel || null,
      p_since: filterDate ? new Date(filterDate).toISOString() : null,
      p_latest_only: latestOnly,
    })

    if (error) return { assessments: null, error: error.message }
    return { assessments: data || [], error: null }
  } catch (error) {
    return { assessments: null, error: error.message }
  }
}

// Students whose LATEST assessment is Moderate or High
export const getHighRiskStudents = async () => {
  const { assessments, error } = await getAllAssessments(null, null, true)
  if (error) return { highRiskStudents: null, error }
  return {
    highRiskStudents: (assessments || []).filter((a) => ['High', 'Moderate'].includes(a.stress_level)),
    error: null,
  }
}

export const getDashboardStats = async () => {
  try {
    const { data, error } = await supabase.rpc('staff_dashboard_stats')
    if (error) return { stats: null, error: error.message }

    return {
      stats: {
        totalStudents:      data.totalStudents || 0,
        consentedCount:     data.consentedCount || 0,
        totalAssessments:   data.totalAssessments || 0,
        chatLogs:           data.chatLogs || 0,
        flaggedChats:       data.flaggedChats || 0,
        moodLogs:           data.moodLogs || 0,
        stressDistribution: { Low: 0, Mild: 0, Moderate: 0, High: 0, ...(data.stressDistribution || {}) },
      },
      error: null,
    }
  } catch (error) {
    return { stats: null, error: error.message }
  }
}

// =======================
// SUPER ADMIN
// =======================

export const getAllUsers = async () => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, email, role, consent_status, created_at')
      .order('created_at', { ascending: false })

    if (error) return { users: null, error: error.message }
    return { users: data, error: null }
  } catch (error) {
    return { users: null, error: error.message }
  }
}

export const updateUserRole = async (userId, newRole) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', userId)
      .select('id') // returns affected rows; empty array = RLS blocked it

    if (error) return { success: false, error: error.message }
    if (!data?.length) {
      return { success: false, error: 'Update blocked or record not found.' }
    }
    return { success: true, profile: data[0] }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

export const deleteUser = async (userId) => {
  try {
    // Needs the service role to remove the auth account too → Edge Function
    const { data, error } = await supabase.functions.invoke('admin-users', {
      body: { action: 'delete', userId },
    })
    if (error) {
      const body = await error.context?.json?.().catch(() => null)
      return { success: false, error: body?.error || error.message }
    }
    return { success: !!data?.success, error: data?.error }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

export const markInterventionDone = async (assessmentId) => {
  try {
    const { data, error } = await supabase.rpc('staff_mark_intervention_done', {
      p_assessment_id: assessmentId,
    })
    if (error) return { success: false, error: error.message }
    if (!data) return { success: false, error: 'Record not found.' }
    return { success: true }
  } catch (error) {
    return { success: false, error: error.message }
  }
}

export const getSystemAnalytics = async () => {
  try {
    // Daily usage for the last 30 days
    const since = new Date()
    since.setDate(since.getDate() - 29)
    since.setHours(0, 0, 0, 0)

    const [{ data: activity, error: activityError }, { data: history, error: historyError }] = await Promise.all([
      supabase.rpc('staff_activity_since', { p_since: since.toISOString() }),
      supabase.rpc('staff_stress_history'),
    ])
    if (activityError) return { usageData: [], interventionStats: null, error: activityError.message }
    if (historyError)  return { usageData: [], interventionStats: null, error: historyError.message }

    const toKey = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    const dayMap = {}
    for (let i = 0; i < 30; i++) {
      const d = new Date(since)
      d.setDate(since.getDate() + i)
      const key = toKey(d)
      dayMap[key] = { date: key, assessments: 0, moods: 0, chats: 0 }
    }

    const field = { assessment: 'assessments', mood: 'moods', chat: 'chats' }
    ;(activity || []).forEach((row) => {
      const day = dayMap[toKey(row.created_at)]
      if (day && field[row.kind]) day[field[row.kind]]++
    })

    // Intervention success rate: % of students whose latest assessment
    // improved compared to their previous one
    const userHistory = {}
    ;(history || []).forEach((a) => {
      if (!userHistory[a.student_key]) userHistory[a.student_key] = []
      userHistory[a.student_key].push(a.stress_level)
    })

    const LEVEL_NUM = { Low: 0, Mild: 1, Moderate: 2, High: 3 }
    let improved = 0, worsened = 0, unchanged = 0, singleOnly = 0

    Object.values(userHistory).forEach((levels) => {
      if (levels.length < 2) { singleOnly++; return }
      const prev = LEVEL_NUM[levels[levels.length - 2]] ?? 2
      const curr = LEVEL_NUM[levels[levels.length - 1]] ?? 2
      if (curr < prev) improved++
      else if (curr > prev) worsened++
      else unchanged++
    })

    const totalWithHistory = improved + worsened + unchanged
    const successRate = totalWithHistory > 0 ? Math.round((improved / totalWithHistory) * 100) : null

    return {
      usageData: Object.values(dayMap),
      interventionStats: { improved, worsened, unchanged, singleOnly, successRate },
      error: null,
    }
  } catch (error) {
    return { usageData: [], interventionStats: null, error: error.message }
  }
}
