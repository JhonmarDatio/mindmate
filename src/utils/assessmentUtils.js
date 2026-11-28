// assessmentUtils.js
// 7 Core Domains — 5 questions each (35 total question bank)
// Daily rotation: picks 3 per domain based on the current date
// Same day = same set. Different day = different set.

// ── QUESTION BANK ─────────────────────────────────────────────
const QUESTION_BANK = {
  stress: [
    "I feel overwhelmed by my responsibilities and tasks.",
    "I have difficulty managing my time and workload.",
    "I feel constant pressure that is hard to control.",
    "I feel like I have too much to handle at once.",
    "I find it hard to relax because of ongoing demands.",
  ],
  anxiety: [
    "I feel nervous, anxious, or on edge frequently.",
    "I experience panic attacks or sudden intense fear.",
    "I worry excessively about things that might go wrong.",
    "I feel restless or unable to calm my mind.",
    "I avoid situations because they make me anxious.",
  ],
  depression: [
    "I feel hopeless or empty about my future.",
    "I have lost interest in activities I used to enjoy.",
    "I feel unmotivated and have little energy to do things.",
    "I feel sad or down most of the time.",
    "I feel like nothing I do makes a difference.",
  ],
  emotional: [
    "I feel irritable, angry, or emotionally unstable.",
    "I feel disconnected from my body or surroundings.",
    "I struggle to manage or express my emotions in healthy ways.",
    "I feel emotionally drained after interacting with others.",
    "I have sudden mood swings that are hard to control.",
  ],
  academic: [
    "I feel anxious or stressed about my grades and academic performance.",
    "I have difficulty concentrating or focusing during class or study.",
    "I feel pressure to be perfect in my academic work.",
    "I feel behind in my studies and unable to catch up.",
    "I feel that academic expectations are too high for me.",
  ],
  social: [
    "I feel lonely or isolated from my peers and classmates.",
    "I have difficulty forming or maintaining meaningful relationships.",
    "I feel misunderstood or unsupported by the people around me.",
    "I avoid social situations because I feel uncomfortable.",
    "I feel like I don't belong in my social environment.",
  ],
  sleep: [
    "I have trouble falling or staying asleep due to worries.",
    "I feel tired or exhausted even after a full night of sleep.",
    "Poor sleep is affecting my mood and daily functioning.",
    "I wake up in the middle of the night and can't go back to sleep.",
    "I feel unrefreshed in the morning regardless of how long I slept.",
  ],
}

const DOMAIN_ORDER = ['stress', 'anxiety', 'depression', 'emotional', 'academic', 'social', 'sleep']

/**
 * Returns today's set of 3 questions per domain (21 total).
 * Uses the day-of-year as a seed so it rotates daily but is
 * consistent for everyone on the same day.
 */
export const getDailyQuestions = () => {
  const now = new Date()
  const start = new Date(now.getFullYear(), 0, 0)
  const dayOfYear = Math.floor((now - start) / 86400000) // 1–365

  return DOMAIN_ORDER.flatMap((domain) => {
    const pool = QUESTION_BANK[domain]
    // Pick 3 questions using the day as offset, cycling through the pool
    return [0, 1, 2].map((i) => ({
      text: pool[(dayOfYear + i) % pool.length],
      domain,
    }))
  })
}

// Static export for backward compat (uses today's questions)
export const ASSESSMENT_QUESTIONS_FULL = getDailyQuestions()
export const ASSESSMENT_QUESTIONS = ASSESSMENT_QUESTIONS_FULL.map((q) => q.text)

// ── SCORING ───────────────────────────────────────────────────
export const calculateScore = (answers) => {
  if (!Array.isArray(answers) || answers.length === 0) return 0
  return answers.reduce((sum, a) => sum + (a || 0), 0)
}

export const calculatePercentage = (score) => {
  const maxScore = ASSESSMENT_QUESTIONS.length * 3
  return Math.round((score / maxScore) * 100)
}

export const getStressLevel = (percentage) => {
  if (percentage <= 25) return 'Low'
  if (percentage <= 50) return 'Mild'
  if (percentage <= 75) return 'Moderate'
  return 'High'
}

// ── DOMAIN BREAKDOWN ─────────────────────────────────────────
export const getDomainBreakdown = (answers, questionsOverride = null) => {
  const questions = questionsOverride || getDailyQuestions()
  const domainScores = {}
  const domainCounts = {}

  questions.forEach((q, i) => {
    const score = answers[i] || 0
    if (!domainScores[q.domain]) {
      domainScores[q.domain] = 0
      domainCounts[q.domain] = 0
    }
    domainScores[q.domain] += score
    domainCounts[q.domain]++
  })

  const domains = Object.keys(domainScores).map((domain) => {
    const maxPossible = domainCounts[domain] * 3
    const pct = Math.round((domainScores[domain] / maxPossible) * 100)
    return {
      domain,
      score: domainScores[domain],
      max: maxPossible,
      percentage: pct,
      level: pct <= 25 ? 'Low' : pct <= 50 ? 'Mild' : pct <= 75 ? 'Moderate' : 'High',
    }
  })

  return domains.sort((a, b) => b.percentage - a.percentage)
}

// ── DOMAIN LABELS & ICONS ─────────────────────────────────────
export const DOMAIN_META = {
  stress:     { label: 'Stress',                color: 'orange' },
  anxiety:    { label: 'Anxiety',               color: 'yellow' },
  depression: { label: 'Depression',            color: 'purple' },
  emotional:  { label: 'Emotional Well-being',  color: 'pink'   },
  academic:   { label: 'Academic Pressure',     color: 'teal'   },
  social:     { label: 'Social Connectedness',  color: 'blue'   },
  sleep:      { label: 'Sleep Quality',         color: 'indigo' },
}

const LEVEL_COLORS = {
  Low:      { bar: 'bg-green-400',  text: 'text-green-700',  badge: 'bg-green-50 text-green-700 border-green-200' },
  Mild:     { bar: 'bg-yellow-400', text: 'text-yellow-700', badge: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  Moderate: { bar: 'bg-orange-400', text: 'text-orange-700', badge: 'bg-orange-50 text-orange-700 border-orange-200' },
  High:     { bar: 'bg-red-500',    text: 'text-red-700',    badge: 'bg-red-50 text-red-700 border-red-200' },
}
export const getLevelColors = (level) => LEVEL_COLORS[level] || LEVEL_COLORS.Low

// ── RECOMMENDATIONS per domain & level ───────────────────────
export const getDomainRecommendations = (domain, level) => {
  const recs = {
    stress: {
      Low:      ["Keep using your current time management strategies.", "Celebrate small wins to maintain motivation."],
      Mild:     ["Break large tasks into smaller steps.", "Try the Pomodoro technique (25 min work, 5 min break)."],
      Moderate: ["Create a weekly planner and stick to it.", "Talk to a trusted person about your workload."],
      High:     ["Speak with your guidance counselor about your stress load.", "Consider temporarily reducing non-essential commitments."],
    },
    anxiety: {
      Low:      ["Continue practicing calm breathing when you feel nervous.", "Maintain your healthy routines."],
      Mild:     ["Try the 5-4-3-2-1 grounding technique when anxious.", "Limit caffeine intake."],
      Moderate: ["Practice daily deep breathing or progressive muscle relaxation.", "Journal your worries to externalize them."],
      High:     ["Reach out to your school counselor for anxiety support.", "Consider professional mental health support."],
    },
    depression: {
      Low:      ["Keep engaging in activities that bring you joy.", "Maintain social connections and routines."],
      Mild:     ["Schedule one enjoyable activity per day.", "Talk to a friend or family member about how you feel."],
      Moderate: ["Try journaling your thoughts and feelings daily.", "Reach out to your school counselor for support."],
      High:     ["Please speak with a mental health professional as soon as possible.", "Contact NCMH Crisis Hotline 1553 if you need immediate support."],
    },
    emotional: {
      Low:      ["Continue checking in with your emotions daily.", "Practice gratitude journaling."],
      Mild:     ["Name your emotions when you feel them — it reduces their intensity.", "Take short breaks when feeling overwhelmed."],
      Moderate: ["Try journaling to process difficult emotions.", "Talk to someone you trust about how you feel."],
      High:     ["Seek support from your guidance counselor or a mental health professional.", "Practice grounding exercises daily."],
    },
    academic: {
      Low:      ["Keep up your study habits and celebrate your progress.", "Help a classmate — teaching reinforces learning."],
      Mild:     ["Review your study environment — minimize distractions.", "Use active recall instead of passive re-reading."],
      Moderate: ["Talk to your teacher or professor about your struggles.", "Break study sessions into shorter, focused blocks."],
      High:     ["Seek academic support or tutoring.", "Speak with your counselor about academic pressure."],
    },
    social: {
      Low:      ["Nurture your existing relationships.", "Reach out to a friend you haven't talked to in a while."],
      Mild:     ["Schedule regular time with friends or family.", "Join a club or group activity at school."],
      Moderate: ["Be open about how you're feeling with someone you trust.", "Consider peer support groups."],
      High:     ["Talk to your counselor about social difficulties.", "Remember: asking for help is a sign of strength."],
    },
    sleep: {
      Low:      ["Keep your consistent sleep schedule.", "Avoid screens 30 minutes before bed."],
      Mild:     ["Set a fixed bedtime and wake time.", "Try a short relaxation routine before sleeping."],
      Moderate: ["Avoid studying in bed — keep it for sleep only.", "Try a sleep meditation or white noise app."],
      High:     ["Talk to a health professional about your sleep difficulties.", "Avoid all screens at least 1 hour before bed."],
    },
  }
  return recs[domain]?.[level] || ["Take care of yourself and seek support when needed."]
}

// Maps stress level string to numeric value for chart plotting
export const stressLevelToNum = (level) => {
  const map = { Low: 1, Mild: 2, Moderate: 3, High: 4 }
  return map[level] ?? null
}

// ── MOOD MAPPING ──────────────────────────────────────────────
// Maps mood score (1-5) to a mental health category label
export const getMoodCategory = (score) => {
  const map = {
    1: { label: 'Very Distressed',  color: 'text-red-600',    bg: 'bg-red-50',    emoji: '😞', hint: 'You may be experiencing high stress or emotional distress.' },
    2: { label: 'Struggling',       color: 'text-orange-600', bg: 'bg-orange-50', emoji: '😟', hint: 'You seem to be having a difficult time. Consider talking to someone.' },
    3: { label: 'Neutral',          color: 'text-yellow-600', bg: 'bg-yellow-50', emoji: '😐', hint: 'You\'re getting by. Small self-care steps can help improve your mood.' },
    4: { label: 'Doing Well',       color: 'text-teal-600',   bg: 'bg-teal-50',   emoji: '😊', hint: 'You\'re in a good place. Keep up your healthy habits.' },
    5: { label: 'Thriving',         color: 'text-green-600',  bg: 'bg-green-50',  emoji: '😄', hint: 'You\'re feeling great! Share your positive energy with others.' },
  }
  return map[score] || map[3]
}

// Legacy exports (used by other pages)
export const getStressColor = (level) => {
  const colors = {
    Low:      'text-green-600 bg-green-50',
    Mild:     'text-yellow-600 bg-yellow-50',
    Moderate: 'text-orange-600 bg-orange-50',
    High:     'text-red-600 bg-red-50',
  }
  return colors[level] || 'text-gray-600 bg-gray-50'
}

export const getStressBgColor = (level) => {
  const colors = {
    Low:      'bg-green-100',
    Mild:     'bg-yellow-100',
    Moderate: 'bg-orange-100',
    High:     'bg-red-100',
  }
  return colors[level] || 'bg-gray-100'
}

export const getCopingStrategies = (level) => {
  const strategies = {
    Low: [
      { title: "Continue maintaining your healthy habits — you're doing great!", emoji: "✅" },
      { title: "Keep a regular sleep schedule of 7-9 hours to support your well-being.", emoji: "😴" },
      { title: "Stay connected with friends and family for emotional support.", emoji: "👥" },
      { title: "Engage in hobbies and activities you enjoy regularly.", emoji: "🎯" },
      { title: "Practice gratitude by noting 3 things you're thankful for each day.", emoji: "🙏" },
      { title: "Maintain a balanced diet with fruits, vegetables, and plenty of water.", emoji: "🥗" },
      { title: "Exercise for at least 30 minutes daily - walk, dance, or play sports.", emoji: "🏃" },
      { title: "Set healthy boundaries between study time and relaxation time.", emoji: "⚖️" },
    ],
    Mild: [
      { title: "Take short 5-10 minute breaks during study sessions to refresh your mind.", emoji: "⏸️" },
      { title: "Practice deep breathing exercises (inhale 4 sec, hold 4, exhale 4).", emoji: "🌬️" },
      { title: "Limit screen time to 1 hour before bedtime for better sleep quality.", emoji: "📱" },
      { title: "Organize your tasks with a to-do list and prioritize important items.", emoji: "📋" },
      { title: "Spend 20-30 minutes outdoors or engage in light physical activity daily.", emoji: "🚶" },
      { title: "Try the Pomodoro Technique: 25 minutes focus + 5 minutes break.", emoji: "⏱️" },
      { title: "Listen to calming music or nature sounds while studying or relaxing.", emoji: "🎵" },
      { title: "Practice progressive muscle relaxation before sleep.", emoji: "💤" },
      { title: "Stay hydrated - drink at least 8 glasses of water daily.", emoji: "💧" },
      { title: "Connect with a friend or classmate when feeling overwhelmed.", emoji: "🤝" },
      { title: "Use positive self-talk and affirmations to boost your confidence.", emoji: "💭" },
      { title: "Set realistic daily goals and celebrate small achievements.", emoji: "🎉" },
    ],
    Moderate: [
      { title: "Schedule regular self-care breaks and engage in relaxing activities.", emoji: "💆" },
      { title: "Try journaling daily to process your emotions and identify patterns.", emoji: "📔" },
      { title: "Establish a consistent workout routine - even 20 minutes of movement helps.", emoji: "🏃" },
      { title: "Talk to someone you trust about how you're feeling (friend, family, mentor).", emoji: "💬" },
      { title: "Consider reaching out to your school counselor for additional support.", emoji: "🤝" },
      { title: "Practice box breathing: inhale 4 sec, hold 4, exhale 4, hold 4.", emoji: "🌬️" },
      { title: "Break large projects into smaller, manageable tasks with specific deadlines.", emoji: "📝" },
      { title: "Try guided meditation using apps like Headspace, Calm, or Insight Timer.", emoji: "🧘" },
      { title: "Identify and challenge negative thought patterns - reframe them positively.", emoji: "🧠" },
      { title: "Create a consistent sleep routine - same bedtime and wake time daily.", emoji: "⏰" },
      { title: "Reduce caffeine intake, especially in the afternoon and evening.", emoji: "☕" },
      { title: "Join a study group or peer support network for academic help.", emoji: "👥" },
      { title: "Practice saying 'no' to additional commitments when feeling overwhelmed.", emoji: "🚫" },
      { title: "Engage in physical activities you enjoy - sports, dancing, yoga, or jogging.", emoji: "⚽" },
      { title: "Create a calm, organized study environment - quiet, well-lit, and clutter-free.", emoji: "🏠" },
      { title: "Use a worry journal - write down anxious thoughts then set them aside.", emoji: "📖" },
      { title: "Connect with campus support services or student wellness programs.", emoji: "🏫" },
    ],
    High: [
      { title: "🚨 URGENT: Schedule a face-to-face consultation with your school counselor immediately.", emoji: "🆘" },
      { title: "Contact a mental health professional or therapist for professional support.", emoji: "👨‍⚕️" },
      { title: "Call NCMH Crisis Hotline 1553 or Hopeline 0917-558-4673 if you're in acute distress.", emoji: "☎️" },
      { title: "Practice immediate grounding: name 5 things you see, 4 you hear, 3 you touch, 2 you smell, 1 you taste.", emoji: "🌍" },
      { title: "Reach out to trusted friends or family for immediate emotional support.", emoji: "❤️" },
      { title: "Break overwhelming tasks into micro-goals - focus on just the next small step.", emoji: "📋" },
      { title: "Practice the 4-7-8 breathing technique: inhale 4 sec, hold 7, exhale 8.", emoji: "🌬️" },
      { title: "Limit caffeine and sugar intake - these can increase anxiety and stress levels.", emoji: "☕" },
      { title: "Prioritize 7-9 hours of sleep - create a calming bedtime routine.", emoji: "😴" },
      { title: "Temporarily reduce non-essential commitments - focus on your mental health first.", emoji: "⚖️" },
      { title: "Avoid isolation - spend time with supportive friends or family members.", emoji: "👥" },
      { title: "Consider on-campus counseling services or therapy (many schools offer free sessions).", emoji: "🏫" },
      { title: "Practice self-compassion - you're doing your best in a difficult situation.", emoji: "💚" },
      { title: "Engage in physical movement - even a 10-minute walk can help regulate emotions.", emoji: "🚶" },
      { title: "Identify one small task you can accomplish today to regain a sense of control.", emoji: "✅" },
      { title: "Remove temporary stressors - take a break from social media if needed.", emoji: "📱" },
      { title: "Create a safety plan with emergency contacts readily available.", emoji: "📞" },
      { title: "Remember: Asking for help is a sign of strength, not weakness.", emoji: "💪" },
      { title: "Explore campus mental health resources, support groups, and peer counseling.", emoji: "🤲" },
      { title: "Practice radical acceptance - acknowledge difficult emotions without judgment.", emoji: "🧘" },
    ],
  }
  return strategies[level] || []
}
