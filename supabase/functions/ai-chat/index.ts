// MindMate AI Edge Function
// All AI calls go through here so the UnRouter API key never reaches the browser.
//
// Modes (POST body `mode`):
//   chat                  – student chat reply + risk classification, saved to chatbot_logs
//   student_suggestions   – coping strategies for the caller's own assessment (cached)
//   counselor_suggestions – intervention recommendations for staff (cached)
//
// Provider: Groq (OpenAI-compatible), called directly — no third-party router.
// The key secret keeps its old name for compatibility.
// Secrets: UNROUTER_API_KEY (required: the Groq key), AI_API_URL / AI_MODEL / AI_RISK_MODEL (optional overrides)

import { adminClient, corsHeaders, getCaller, json } from '../_shared/common.ts'

const UNROUTER_API_URL = Deno.env.get('AI_API_URL') || 'https://api.groq.com/openai/v1/chat/completions'
const AI_MODEL = Deno.env.get('AI_MODEL') || 'openai/gpt-oss-120b'
// Small, fast model for the one-word risk classification
const AI_RISK_MODEL = Deno.env.get('AI_RISK_MODEL') || 'openai/gpt-oss-20b'

// gpt-oss models "think" before answering and those thinking tokens count
// toward max_tokens, so keep reasoning short and give extra token headroom.
// (Only gpt-oss: other reasoning models on Groq accept different reasoning_effort values.)
const isReasoningModel = (model: string) => /gpt-oss/i.test(model)
const REASONING_HEADROOM = 600

const CHAT_LIMIT_PER_HOUR = 30
const MAX_MESSAGE_LENGTH = 2000

// ── CRISIS DETECTION ───────────────────────────────────────────
// High: explicit self-harm / suicidal intent → crisis mode immediately.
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

// Moderate: significant distress, not immediate danger → flag for counselor.
const DISTRESS_KEYWORDS = [
  'hopeless', 'worthless', 'nobody cares', 'no one cares', 'cant go on', "can't go on",
  'depressed', 'panic attack', 'breakdown', 'overwhelmed', 'give up',
  'wala akong kwenta', 'walang pakialam', 'pagod na pagod na ako', 'suko na ako',
  'hindi ko na kaya', 'di ko na kaya', 'walang nagmamahal',
]

const CRISIS_RESOURCES = [
  { name: 'NCMH Crisis Hotline', number: '1553 / 0917-899-8727', description: 'Libre, 24/7' },
  { name: 'In Touch Crisis Line', number: '(02) 8893-7603 / 0917-800-1123', description: '24/7 emotional support' },
  { name: 'Hopeline Philippines', number: '(02) 8804-4673 / 0917-558-4673', description: '24/7 suicide prevention' },
  { name: 'Your School Counselor', number: 'Guidance office', description: 'Immediate school support' },
]

const CRISIS_RESPONSE = {
  tagalog:
    'Nag-aalala ako sa sinabi mo, at salamat na sinabi mo ito sa akin. Ang kaligtasan mo ang pinakamahalaga ngayon. Pakiusap, tumawag ka agad sa NCMH Crisis Hotline (1553) o makipag-usap sa taong pinagkakatiwalaan mo o sa guidance counselor. Hindi mo kailangang harapin ito nang mag-isa.',
  english:
    "I'm really concerned about what you shared, and I'm glad you told me. Your safety matters most right now. Please call the NCMH Crisis Hotline (1553) or reach out to someone you trust or your guidance counselor right away. You don't have to go through this alone.",
}

const AI_UNAVAILABLE_RESPONSE = {
  tagalog:
    'Pasensya na, hindi ako makakonekta sa AI ngayon. Subukan mo ulit mamaya. Kung kailangan mo ng makakausap ngayon, nandiyan ang Gordon College guidance office at ang NCMH Crisis Hotline (1553).',
  english:
    "Sorry, I can't connect to MindMate's AI right now. Please try again in a moment. If you need someone to talk to now, the Gordon College guidance office and the NCMH Crisis Hotline (1553) are always there for you.",
}

const hasAny = (text: string, list: string[]) => {
  const lower = text.toLowerCase()
  return list.some((k) => lower.includes(k))
}

// ── LANGUAGE DETECTION ─────────────────────────────────────────
const TAGALOG_WORDS = new Set([
  'ako', 'ikaw', 'siya', 'kami', 'kayo', 'sila', 'ang', 'ng', 'sa', 'para', 'ay', 'ko', 'mo',
  'niya', 'natin', 'namin', 'nila', 'mga', 'kumusta', 'salamat', 'hindi', 'oo', 'opo', 'po',
  'paano', 'bakit', 'ano', 'saan', 'kailan', 'sino', 'gusto', 'ayaw', 'kasi', 'pero', 'kaya',
  'dahil', 'kung', 'pag', 'na', 'pa', 'ba', 'naman', 'lang', 'din', 'rin', 'yung', 'yun', 'ito',
  'dito', 'pakiramdam', 'problema', 'hirap', 'pagod', 'takot', 'lungkot', 'nalulungkot', 'ayoko',
])

function detectLanguage(message: string): 'tagalog' | 'english' {
  const words = message.toLowerCase().match(/[a-zñ']+/g) || []
  if (words.length === 0) return 'english'
  const hits = words.filter((w) => TAGALOG_WORDS.has(w)).length
  return hits / words.length >= 0.25 ? 'tagalog' : 'english'
}

// ── PROMPTS ────────────────────────────────────────────────────
function chatSystemPrompt(language: 'tagalog' | 'english'): string {
  const lang = language === 'tagalog'
    ? 'Respond in natural, conversational Filipino/Taglish that students use.'
    : 'Respond in natural, conversational English.'

  return `You are MindMate, a compassionate AI mental health companion for Filipino college students at Gordon College.
${lang}

Your role:
- Give empathetic, non-judgmental support about mental health and emotional well-being.
- Help with stress, anxiety, low mood, sleep, burnout, academic pressure, family expectations, relationships and loneliness.
- Offer specific, practical, evidence-based coping steps the student can try today, and briefly explain why they help.
- Acknowledge the student's feelings first, then offer support. Address what they actually said.
- Keep replies warm and readable: 4-8 sentences, using short paragraphs or a few bullet points when listing steps.

Boundaries:
- You are a support tool, not a doctor. Never diagnose or recommend medication.
- Encourage talking to the Gordon College guidance office for ongoing or serious concerns.
- If the topic is unrelated to well-being (homework answers, coding, trivia, politics), gently redirect to how they are feeling.
- If there is any sign of self-harm or suicidal thoughts, express concern, validate them, and give the NCMH Crisis Hotline 1553 and Hopeline 0917-558-4673.`
}

const RISK_SYSTEM_PROMPT = `You are a mental health risk classifier for messages from college students (English, Filipino or Taglish).
Reply with ONLY a JSON object, no markdown: {"risk":"high"} or {"risk":"moderate"} or {"risk":"low"}
- high: self-harm, suicidal ideation, wanting to die, plans to hurt self or others, immediate danger
- moderate: significant distress, hopelessness, feeling worthless, not coping, panic
- low: everyday stress, general questions, mild worries`

const STUDENT_SUGGESTIONS_PROMPT = `You are a compassionate mental health counselor helping Filipino college students. Based on assessment results, give personalized, practical coping strategies.

Guidelines:
1. Warm, supportive, non-judgmental, simple language.
2. Specific and actionable — things a student can start today.
3. Consider Filipino student context (academic pressure, family expectations, commuting, finances).
4. Mix immediate relief, daily habits, social support and professional help.
5. For High stress, put talking to the guidance counselor and the NCMH hotline (1553) first.
6. Each suggestion is ONE sentence. No emojis.
7. All 10 must be clearly different from each other — no two about the same technique
   (e.g. not two breathing exercises). Cover the student's weakest domains first.
8. If "previously given suggestions" are listed, do NOT repeat or rephrase them —
   offer new ideas, though you may build on one ("Now that you journal, try...").

Return ONLY a JSON array of exactly 10 strings, for example:
["Suggestion one.", "Suggestion two."]`

const COUNSELOR_SUGGESTIONS_PROMPT = `You are an experienced school counselor advising a guidance counselor at a Philippine college who is reviewing a student's mental health screening result.

Give exactly 10 distinct, professional, evidence-based next steps: observations, recommended interventions (e.g. CBT-based techniques, psychoeducation, safety planning), referral considerations and follow-up timing.
For High results, start with risk assessment and safety planning. Use Philippine resources (NCMH Crisis Hotline 1553), not US hotlines.
This is a screening tool, not a diagnosis — phrase recommendations accordingly.

Return ONLY a JSON array of strings, one recommendation per item.`

// ── AI CALL ────────────────────────────────────────────────────
type Msg = { role: 'system' | 'user' | 'assistant'; content: string }

async function callAI(messages: Msg[], maxTokens: number, temperature: number, timeoutMs: number, model = AI_MODEL): Promise<string> {
  const apiKey = Deno.env.get('UNROUTER_API_KEY')
  if (!apiKey) throw new Error('UNROUTER_API_KEY is not set')
  if (!UNROUTER_API_URL) throw new Error('AI_API_URL is not set')

  const reasoning = isReasoningModel(model)
  const payload: Record<string, unknown> = {
    model,
    messages,
    max_tokens: reasoning ? maxTokens + REASONING_HEADROOM : maxTokens,
    temperature,
  }
  if (reasoning) {
    payload.reasoning_effort = 'low'      // short thinking → faster, cheaper, fits the token budget
    payload.include_reasoning = false     // only the final answer comes back in `content`
  }

  const res = await fetch(UNROUTER_API_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`AI service error ${res.status}: ${await res.text()}`)

  const data = await res.json()
  const text = data.choices?.[0]?.message?.content?.trim()
  if (!text) throw new Error('Empty AI response')
  return text
}

function parseStringArray(text: string): string[] {
  const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()
  try {
    const parsed = JSON.parse(cleaned)
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => (typeof item === 'string' ? item : item?.title || ''))
        .map((s: string) => s.trim())
        .filter(Boolean)
    }
  } catch { /* fall through to line parsing */ }

  return cleaned
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim())
    .filter((l) => l.length > 3)
}

async function classifyRisk(message: string): Promise<'high' | 'moderate' | 'low'> {
  try {
    const raw = await callAI(
      [{ role: 'system', content: RISK_SYSTEM_PROMPT }, { role: 'user', content: message }],
      20, 0, 10_000, AI_RISK_MODEL,
    )
    const risk = JSON.parse(raw.replace(/```(?:json)?/g, '').trim()).risk
    return risk === 'high' || risk === 'moderate' ? risk : 'low'
  } catch {
    return 'low'
  }
}

// ── DOMAIN SCORES → TEXT ───────────────────────────────────────
const levelFor = (pct: number) => (pct <= 25 ? 'Low' : pct <= 50 ? 'Mild' : pct <= 75 ? 'Moderate' : 'High')

function describeAssessment(a: { stress_level: string; percentage: number; domain_scores: Record<string, unknown> | null }) {
  let text = `Overall stress level: ${a.stress_level}\nOverall score: ${a.percentage}%`
  if (a.domain_scores && typeof a.domain_scores === 'object') {
    text += '\n\nDomain breakdown:'
    for (const [domain, value] of Object.entries(a.domain_scores)) {
      const pct = typeof value === 'number' ? value : Number((value as { percentage?: number })?.percentage ?? 0)
      text += `\n- ${domain}: ${levelFor(pct)} (${pct}%)`
    }
  }
  return text
}

// ── HANDLERS ───────────────────────────────────────────────────
async function handleChat(body: Record<string, unknown>, userId: string) {
  const userMessage = typeof body.userMessage === 'string' ? body.userMessage.trim() : ''
  const sessionId = typeof body.sessionId === 'string' ? body.sessionId.slice(0, 100) : null
  const history = Array.isArray(body.conversationHistory) ? body.conversationHistory : []

  if (!userMessage) return json({ error: 'userMessage is required' }, 400)
  if (userMessage.length > MAX_MESSAGE_LENGTH) {
    return json({ error: `Message is too long (max ${MAX_MESSAGE_LENGTH} characters).` }, 400)
  }

  const admin = adminClient()

  // Rate limit
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const { count } = await admin
    .from('chatbot_logs')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .gte('created_at', since)
  if ((count ?? 0) >= CHAT_LIMIT_PER_HOUR) {
    return json({
      error: 'rate_limited',
      message: 'Medyo marami ka nang naipadalang mensahe ngayong oras. Subukan ulit mamaya. Kung kailangan mo ng agarang tulong, tumawag sa NCMH 1553.',
    }, 429)
  }

  const language = detectLanguage(userMessage)
  let response: string
  let risk: 'high' | 'moderate' | 'low'

  if (hasAny(userMessage, CRISIS_KEYWORDS)) {
    response = CRISIS_RESPONSE[language]
    risk = 'high'
  } else {
    const messages: Msg[] = [
      { role: 'system', content: chatSystemPrompt(language) },
      ...history.slice(-10)
        .filter((m: { content?: unknown }) => typeof m?.content === 'string')
        .map((m: { role?: string; content: string }) => ({
          role: (m.role === 'user' ? 'user' : 'assistant') as Msg['role'],
          content: m.content.slice(0, MAX_MESSAGE_LENGTH),
        })),
      { role: 'user', content: userMessage },
    ]

    // Reply and risk classification run in parallel. If the AI is down we
    // still answer and still save the message, so counselors never miss it.
    const [reply, classified] = await Promise.all([
      callAI(messages, 800, 0.7, 30_000).catch((err) => {
        console.error('AI reply failed:', err)
        return null
      }),
      classifyRisk(userMessage),
    ])
    response = reply ?? AI_UNAVAILABLE_RESPONSE[language]
    risk = classified === 'low' && hasAny(userMessage, DISTRESS_KEYWORDS) ? 'moderate' : classified
  }

  const riskFlag = risk !== 'low'
  const isCrisis = risk === 'high'

  const { error: logError } = await admin.from('chatbot_logs').insert({
    user_id: userId,
    message: userMessage,
    response,
    risk_flag: riskFlag,
    session_id: sessionId,
  })
  if (logError) console.error('chatbot_logs insert failed:', logError.message)

  return json({
    response, riskFlag, isCrisis, riskLevel: risk,
    resources: isCrisis ? CRISIS_RESOURCES : null,
    saved: !logError,
  })
}

async function handleSuggestions(body: Record<string, unknown>, caller: { id: string; role: string }, audience: 'student' | 'counselor') {
  const assessmentId = typeof body.assessmentId === 'string' ? body.assessmentId : ''
  if (!assessmentId) return json({ error: 'assessmentId is required' }, 400)

  const isStaff = caller.role === 'counselor' || caller.role === 'superadmin'
  if (audience === 'counselor' && !isStaff) return json({ error: 'Forbidden' }, 403)

  const admin = adminClient()
  const { data: a, error } = await admin
    .from('assessments')
    .select('id, user_id, stress_level, percentage, domain_scores, ai_suggestions, created_at')
    .eq('id', assessmentId)
    .single()

  if (error || !a) return json({ error: 'Assessment not found' }, 404)
  if (audience === 'student' && a.user_id !== caller.id) return json({ error: 'Forbidden' }, 403)

  // Cache lookup: student strategies live on the assessment row; counselor
  // notes live in a staff-only table the student cannot read.
  let cached: unknown = null
  if (audience === 'student') {
    cached = a.ai_suggestions
  } else {
    const { data: note } = await admin
      .from('assessment_counselor_notes')
      .select('suggestions')
      .eq('assessment_id', a.id)
      .maybeSingle()
    cached = note?.suggestions
  }
  // Only staff may force a regenerate; otherwise every refresh is a paid AI call.
  const refresh = body.refresh === true && isStaff
  // Old lists had 6-8 items → regenerate once. 9 is accepted so a rare
  // de-duplicated list of 9 does not trigger a paid AI call on every visit.
  const cacheIsComplete = Array.isArray(cached) && cached.length >= (audience === 'student' ? 9 : 1)
  if (cacheIsComplete && !refresh) {
    return json({ suggestions: cached, cached: true })
  }

  let context = describeAssessment(a)

  // Students: show the AI what this student already got, so a new assessment
  // brings new ideas instead of the same list again.
  if (audience === 'student') {
    const { data: previous } = await admin
      .from('assessments')
      .select('stress_level, percentage, ai_suggestions, created_at')
      .eq('user_id', a.user_id)
      .lt('created_at', a.created_at)
      .order('created_at', { ascending: false })
      .limit(2)

    if (previous && previous.length > 0) {
      const last = previous[0]
      const NL = String.fromCharCode(10)
      context += `${NL}${NL}Previous result: ${last.stress_level} (${last.percentage}%) - `
        + (a.percentage < last.percentage ? 'improving.' : a.percentage > last.percentage ? 'getting worse.' : 'about the same.')

      const given = [...new Set(previous.flatMap((p) => (Array.isArray(p.ai_suggestions) ? p.ai_suggestions : [])))]
      if (given.length > 0) {
        context += `${NL}${NL}Previously given suggestions (do not repeat or rephrase):${NL}`
          + given.map((g) => `- ${g}`).join(NL)
      }
    }
  }

  const text = await callAI(
    [
      { role: 'system', content: audience === 'student' ? STUDENT_SUGGESTIONS_PROMPT : COUNSELOR_SUGGESTIONS_PROMPT },
      { role: 'user', content: context },
    ],
    1500, audience === 'student' ? 0.9 : 0.6, 40_000,
  )
  // Drop exact/near duplicates the model may still produce, then keep 10
  const seenText = new Set<string>()
  const suggestions = parseStringArray(text)
    .filter((t) => {
      const key = t.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim()
      if (seenText.has(key)) return false
      seenText.add(key)
      return true
    })
    .slice(0, 10)
  if (suggestions.length === 0) throw new Error('Could not parse suggestions')

  if (audience === 'student') {
    await admin.from('assessments').update({ ai_suggestions: suggestions }).eq('id', a.id)
  } else {
    await admin.from('assessment_counselor_notes').upsert({ assessment_id: a.id, suggestions })
  }
  return json({ suggestions, cached: false })
}

// ── ENTRY ──────────────────────────────────────────────────────
Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const caller = await getCaller(request)
    if (!caller) return json({ error: 'Unauthorized' }, 401)

    const body = await request.json().catch(() => ({}))
    const mode = body.mode || 'chat'

    if (mode === 'chat') return await handleChat(body, caller.user.id)
    if (mode === 'student_suggestions') return await handleSuggestions(body, { id: caller.user.id, role: caller.role }, 'student')
    if (mode === 'counselor_suggestions') return await handleSuggestions(body, { id: caller.user.id, role: caller.role }, 'counselor')

    return json({ error: 'Unknown mode' }, 400)
  } catch (error) {
    console.error('ai-chat error:', error)
    return json({ error: 'Failed to process request' }, 500)
  }
})
