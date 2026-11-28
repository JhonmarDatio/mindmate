// MindMate related-reading search for the Coping Strategies guides.
// Signed-in users only, so the Tavily quota cannot be drained by anyone
// holding the public anon key.
//
// POST { guideId }   Secrets: TAVILY_API_KEY (optional; keyless mode otherwise)

import { corsHeaders, getCaller } from '../_shared/common.ts'

const queries = new Map([
  ['grounding', 'grounding techniques mindfulness exercises calm anxiety for students young adults'],
  ['journaling', 'journaling mental health benefits expressive writing reduce stress anxiety students'],
  ['study-breaks', 'healthy study breaks techniques improve focus concentration prevent burnout students'],
  ['asking-for-support', 'how to ask for help mental health support talking about stress anxiety students young people'],
])

const domains = ['who.int', 'nhs.uk', 'unicef.org', 'nimh.nih.gov', 'mentalhealth.gov', 'cdc.gov', 'samhsa.gov', 'apa.org']
type Article = { title: string; url: string; source: string }

function json(body: { articles: Article[] } | { error: string }, status = 200) {
  return Response.json(body, { status, headers: corsHeaders })
}

async function search(query: string): Promise<Article[]> {
  const apiKey = Deno.env.get('TAVILY_API_KEY')
  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : { 'X-Tavily-Access-Mode': 'keyless' }),
    },
    body: JSON.stringify({
      query,
      search_depth: 'advanced',
      include_domains: domains,
      include_domains_mode: 'restrict',
      max_results: 10,
      safe_search: true,
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new Error(`Tavily search failed: ${response.status}`)

  const { results } = await response.json() as { results: { title: string; url: string }[] }

  // Shuffle for variety between visits
  const shuffled = [...(results || [])].sort(() => Math.random() - 0.5)

  const articles = new Map<string, Article>()
  for (const { title, url } of shuffled) {
    const link = URL.canParse(url) ? new URL(url) : null
    if (link?.protocol !== 'https:' || link.username || link.password || !title?.trim()) continue
    const source = domains.find((domain) => link.hostname === domain || link.hostname.endsWith(`.${domain}`))
    if (!source) continue

    link.hash = ''
    articles.set(link.href, { title: title.trim(), url: link.href, source })
    if (articles.size === 3) break
  }
  return [...articles.values()]
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const caller = await getCaller(request)
    if (!caller) return json({ error: 'Sign-in required' }, 401)

    const body = await request.json().catch(() => null)
    const query = queries.get(body?.guideId)
    if (!query) return json({ error: 'Unknown guide' }, 400)

    return json({ articles: await search(query) })
  } catch (error) {
    console.error('coping-resources error:', error)
    return json({ error: 'Related reading is temporarily unavailable' }, 503)
  }
})
