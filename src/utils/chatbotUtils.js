// chatbotUtils.js
// The AI reply, risk classification and chat logging all happen in the
// `ai-chat` Supabase Edge Function so the AI API key never reaches the browser.
// This file keeps an instant local crisis check and an offline fallback.

import { supabase } from '../supabaseClient'

// ── LOCAL CRISIS CHECK (instant UI warning only) ─────────────
const CRISIS_KEYWORDS = [
  'want to die', 'want to end my life', 'end my life', 'end it all',
  'kill myself', 'killing myself', 'harm myself', 'hurt myself', 'cut myself',
  'suicide', 'suicidal', 'self harm', 'self-harm', 'better off dead',
  'no reason to live', 'no point living', 'tired of living',
  'ayoko na mabuhay', 'ayoko nang mabuhay', 'gusto ko nang mamatay', 'gusto ko ng mamatay',
  'magpakamatay', 'magpapakamatay', 'papatayin ko sarili ko', 'patayin ang sarili',
  'saktan ang sarili', 'sasaktan ko sarili ko', 'wala na akong dahilan para mabuhay',
  'gusto ko maubos',
]

export const detectCrisis = (message) => {
  const lower = message.toLowerCase()
  return CRISIS_KEYWORDS.some((k) => lower.includes(k))
}

// ── CRISIS RESOURCES (Philippines) ───────────────────────────
const CRISIS_RESOURCES = [
  { name: 'NCMH Crisis Hotline',  number: '1553 / 0917-899-8727',           description: 'Libre, 24/7' },
  { name: 'In Touch Crisis Line', number: '(02) 8893-7603 / 0917-800-1123', description: '24/7 emotional support' },
  { name: 'Hopeline Philippines', number: '(02) 8804-4673 / 0917-558-4673', description: '24/7 suicide prevention' },
  { name: 'Your School Counselor', number: 'Guidance office',               description: 'Immediate school support' },
]

export const HOTLINE_INFO = CRISIS_RESOURCES

// ── OFFLINE FALLBACK (AI service unreachable) ────────────────
const FALLBACK = {
  crisis:
    'Nag-aalala ako sa sinabi mo. Ang kaligtasan mo ang pinakamahalaga ngayon. Pakiusap, tumawag sa NCMH Crisis Hotline (1553) o lumapit sa guidance counselor o sa taong pinagkakatiwalaan mo. Hindi ka nag-iisa.',
  unavailable:
    "Sorry, I can't connect to MindMate's AI right now. Please try again in a moment. If you need someone to talk to now, the Gordon College guidance office and the NCMH Crisis Hotline (1553) are always there for you.",
}

// ── MAIN EXPORT — used by ChatPage ───────────────────────────
// Returns { response, riskFlag, isCrisis, resources, error? }
export const processChatMessage = async (userMessage, conversationHistory = [], sessionId = null) => {
  const localCrisis = detectCrisis(userMessage)

  try {
    const { data, error } = await supabase.functions.invoke('ai-chat', {
      body: {
        mode: 'chat',
        userMessage,
        sessionId,
        conversationHistory: conversationHistory
          .filter((m) => m.id !== 'welcome')
          .slice(-10)
          .map((m) => ({ role: m.role, content: m.content })),
      },
    })

    if (error) {
      // Only rate-limit / validation errors (400, 429) carry a message meant
      // for the student. Anything else (401, 500, network) uses the fallback.
      const status = error.context?.status
      const body = (status === 400 || status === 429)
        ? await error.context.json().catch(() => null)
        : null
      if (body?.message || body?.error) {
        return {
          response: body.message || body.error,
          riskFlag: localCrisis,
          isCrisis: localCrisis,
          resources: localCrisis ? CRISIS_RESOURCES : null,
          error: body.error,
          saved: false,
        }
      }
      throw error
    }

    return {
      response:  data.response,
      riskFlag:  !!data.riskFlag || localCrisis,
      isCrisis:  !!data.isCrisis || localCrisis,
      resources: data.resources || (localCrisis ? CRISIS_RESOURCES : null),
      saved: data.saved !== false,
    }
  } catch (err) {
    console.error('AI chat unavailable:', err)
    return {
      response:  localCrisis ? FALLBACK.crisis : FALLBACK.unavailable,
      riskFlag:  localCrisis,
      isCrisis:  localCrisis,
      resources: localCrisis ? CRISIS_RESOURCES : null,
      error: 'unavailable',
      saved: false,
    }
  }
}
