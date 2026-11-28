import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, X } from 'lucide-react'
import { supabase } from '../supabaseClient'

// Live alerts for counselors.
// - Risk-flagged chats arrive through Supabase Realtime (RLS lets staff read them).
// - High assessments are polled through the staff RPC instead, because Realtime
//   follows RLS and staff cannot SELECT non-consented assessments directly —
//   anonymous High results would otherwise never raise an alert.
const POLL_MS = 60_000

export default function RiskAlerts() {
  const [alerts, setAlerts] = useState([])

  useEffect(() => {
    let active = true
    const seen = new Set()

    const push = (alert) => {
      if (!active || seen.has(alert.id)) return
      seen.add(alert.id)
      setAlerts((prev) => [alert, ...prev].slice(0, 4))
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try { new Notification('MindMate risk alert', { body: alert.text }) } catch { /* ignore */ }
      }
    }

    const channel = supabase
      .channel('counselor-risk-alerts')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chatbot_logs', filter: 'risk_flag=eq.true' },
        (payload) => push({
          id: `chat-${payload.new.id}`,
          text: 'A student sent an AI chat message that was flagged for risk.',
        }),
      )
      .subscribe()

    // Only alert on High assessments that arrive after the page was opened.
    let since = new Date().toISOString()
    const poll = async () => {
      const checkedAt = new Date().toISOString()
      const { data, error } = await supabase.rpc('staff_list_assessments', {
        p_stress_level: 'High',
        // 2-minute overlap absorbs clock differences; `seen` drops duplicates.
        p_since: new Date(Date.parse(since) - 120_000).toISOString(),
        p_latest_only: false,
      })
      if (error || !active) return
      since = checkedAt
      ;(data || []).forEach((a) => push({
        id: `assessment-${a.id}`,
        text: a.consent_status
          ? `A new assessment from ${a.student_name || 'a student'} came in with a High stress result.`
          : 'A new anonymous assessment came in with a High stress result.',
      }))
    }
    const timer = setInterval(poll, POLL_MS)

    return () => {
      active = false
      clearInterval(timer)
      supabase.removeChannel(channel)
    }
  }, [])

  const dismiss = (id) => setAlerts((prev) => prev.filter((a) => a.id !== id))

  const enableDesktop = () => {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }

  if (alerts.length === 0) return null

  return (
    <div className="fixed right-4 top-4 z-50 flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2" role="status" aria-live="assertive">
      {alerts.map((alert) => (
        <div key={alert.id} className="flex items-start gap-3 rounded-2xl border border-red-200 bg-white p-4 shadow-lg">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100">
            <AlertTriangle className="h-5 w-5 text-red-600" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-gray-900">Risk alert</p>
            <p className="mt-0.5 text-xs text-gray-600">{alert.text}</p>
            <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
              <Link
                to="/counselor/risk-monitoring"
                onClick={() => { dismiss(alert.id); enableDesktop() }}
                className="text-red-700 hover:underline"
              >
                Open High-Risk Alerts
              </Link>
              {typeof Notification !== 'undefined' && Notification.permission === 'default' && (
                <button type="button" onClick={enableDesktop} className="text-gray-500 hover:underline">
                  Enable desktop alerts
                </button>
              )}
            </div>
          </div>
          <button type="button" onClick={() => dismiss(alert.id)} aria-label="Dismiss alert" className="text-gray-400 hover:text-gray-600">
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  )
}
