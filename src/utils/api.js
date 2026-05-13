// ============================================================
//  SEO INTELLIGENCE — API SERVICE LAYER
//  All external API calls live here. Keys pulled from .env
// ============================================================

const ANTHROPIC_KEY  = import.meta.env.VITE_ANTHROPIC_API_KEY
const SERPER_KEY     = import.meta.env.VITE_SERPER_API_KEY
const REDDIT_ID      = import.meta.env.VITE_REDDIT_CLIENT_ID
const REDDIT_SECRET  = import.meta.env.VITE_REDDIT_CLIENT_SECRET
const YOUTUBE_KEY    = import.meta.env.VITE_YOUTUBE_API_KEY

// ── CLAUDE — Core AI Brain ──────────────────────────────────
export async function callClaude(messages, systemPrompt, maxTokens = 1000) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001', // Haiku for speed/cost on bulk tasks
      max_tokens: maxTokens,
      system: systemPrompt,
      messages,
    }),
  })
  if (!res.ok) throw new Error(`Claude API error: ${res.status}`)
  const data = await res.json()
  return data.content[0].text
}

export async function callClaudeDeep(messages, systemPrompt) {
  // Sonnet for deep analysis tasks
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': ANTHROPIC_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      system: systemPrompt,
      messages,
    }),
  })
  if (!res.ok) throw new Error(`Claude API error: ${res.status}`)
  const data = await res.json()
  return data.content[0].text
}

// ── SERPER — Google Search Results ─────────────────────────
export async function searchSerper(query, filters = {}) {
  const body = {
    q: query,
    num: 20,
    ...(filters.site && { site: filters.site }),
    ...(filters.dateRange && { tbs: filters.dateRange }),
    ...(filters.type && { type: filters.type }),
  }

  const res = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-KEY': SERPER_KEY,
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Serper API error: ${res.status}`)
  return res.json()
}

export async function searchSerperNews(query) {
  const res = await fetch('https://google.serper.dev/news', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-KEY': SERPER_KEY,
    },
    body: JSON.stringify({ q: query, num: 15 }),
  })
  if (!res.ok) throw new Error(`Serper News API error: ${res.status}`)
  return res.json()
}

export async function getRelatedQueries(query) {
  const res = await fetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-KEY': SERPER_KEY,
    },
    body: JSON.stringify({ q: query, num: 10 }),
  })
  if (!res.ok) throw new Error(`Serper API error: ${res.status}`)
  const data = await res.json()
  return {
    relatedSearches: data.relatedSearches || [],
    peopleAlsoAsk:   data.peopleAlsoAsk   || [],
  }
}

// ── REDDIT — Forum Signals ──────────────────────────────────
let redditToken = null
let redditTokenExpiry = 0

async function getRedditToken() {
  if (redditToken && Date.now() < redditTokenExpiry) return redditToken

  const res = await fetch('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: {
      'Authorization': 'Basic ' + btoa(`${REDDIT_ID}:${REDDIT_SECRET}`),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })
  if (!res.ok) throw new Error(`Reddit auth error: ${res.status}`)
  const data = await res.json()
  redditToken = data.access_token
  redditTokenExpiry = Date.now() + (data.expires_in * 1000) - 60000
  return redditToken
}

export async function searchReddit(query, limit = 15) {
  const token = await getRedditToken()
  const res = await fetch(
    `https://oauth.reddit.com/search?q=${encodeURIComponent(query)}&limit=${limit}&sort=relevance&t=month`,
    {
      headers: {
        'Authorization': `Bearer ${token}`,
        'User-Agent': 'SEOIntelligence/0.1',
      },
    }
  )
  if (!res.ok) throw new Error(`Reddit search error: ${res.status}`)
  const data = await res.json()
  return data.data?.children?.map(c => c.data) || []
}

// ── YOUTUBE — Video Content Signals ────────────────────────
export async function searchYouTube(query, maxResults = 10) {
  const url = new URL('https://www.googleapis.com/youtube/v3/search')
  url.searchParams.set('part', 'snippet')
  url.searchParams.set('q', query)
  url.searchParams.set('maxResults', maxResults)
  url.searchParams.set('type', 'video')
  url.searchParams.set('order', 'relevance')
  url.searchParams.set('key', YOUTUBE_KEY)

  const res = await fetch(url)
  if (!res.ok) throw new Error(`YouTube API error: ${res.status}`)
  const data = await res.json()
  return data.items || []
}

// ── GOOGLE TRENDS — Momentum via pytrends RSS ───────────────
// Note: Direct Trends API is unofficial. We use the RSS feed
// for realtime trending topics and supplement with Serper signals.
export async function getTrendingTopics(geo = 'US') {
  // RSS endpoint — returns XML, we parse it
  const url = `https://trends.google.com/trends/trendingsearches/daily/rss?geo=${geo}`
  try {
    const res = await fetch(url)
    const text = await res.text()
    const parser = new DOMParser()
    const xml = parser.parseFromString(text, 'text/xml')
    const items = xml.querySelectorAll('item')
    return Array.from(items).slice(0, 20).map(item => ({
      title:       item.querySelector('title')?.textContent,
      traffic:     item.querySelector('approx_traffic')?.textContent,
      description: item.querySelector('description')?.textContent,
      link:        item.querySelector('link')?.textContent,
    }))
  } catch {
    return []
  }
}

// ── CLAUDE ANALYSIS FUNCTIONS ───────────────────────────────

export async function analyzeResults(query, results) {
  const system = `You are an expert SEO intelligence analyst. 
Analyze search results and return ONLY valid JSON — no markdown, no preamble.
The JSON must match this exact shape:
{
  "summary": "2-3 sentence overview of the landscape",
  "momentumScore": 0-100,
  "trendClass": "rising|peaking|fading|evergreen",
  "contentGaps": ["gap1", "gap2", "gap3"],
  "dominantAngles": ["angle1", "angle2"],
  "intentMap": { "informational": 0-100, "commercial": 0-100, "navigational": 0-100, "transactional": 0-100 },
  "keyInsight": "The single most important finding in one sentence"
}`

  const userMsg = `Query: "${query}"
  
Results to analyze:
${results.slice(0, 15).map((r, i) => `${i+1}. [${r.type}] ${r.title} — ${r.snippet}`).join('\n')}`

  const raw = await callClaudeDeep([{ role: 'user', content: userMsg }], system)

  try {
    return JSON.parse(raw.replace(/```json|```/g, '').trim())
  } catch {
    return null
  }
}

export async function generateKeywordCluster(seed) {
  const system = `You are an SEO keyword researcher. Return ONLY valid JSON — no markdown, no extra text.
Shape:
{
  "clusters": [
    {
      "intent": "informational|commercial|navigational|transactional",
      "keywords": [
        { "kw": "keyword phrase", "difficulty": "low|medium|high", "type": "head|body|longtail" }
      ]
    }
  ],
  "questions": ["question1", "question2", "question3", "question4", "question5"],
  "relatedEntities": ["entity1", "entity2", "entity3"]
}`

  const raw = await callClaude(
    [{ role: 'user', content: `Generate a comprehensive keyword cluster for: "${seed}"` }],
    system,
    1500
  )

  try {
    return JSON.parse(raw.replace(/```json|```/g, '').trim())
  } catch {
    return null
  }
}

export async function summarizeSource(title, snippet, url) {
  const system = `You are a research analyst. Given a search result, provide a crisp 1-2 sentence summary and classify the content type.
Return ONLY valid JSON: { "summary": "...", "type": "news|blog|forum|academic|video|social|commercial", "quality": "high|medium|low" }`

  const raw = await callClaude(
    [{ role: 'user', content: `Title: ${title}\nURL: ${url}\nSnippet: ${snippet}` }],
    system,
    200
  )

  try {
    return JSON.parse(raw.replace(/```json|```/g, '').trim())
  } catch {
    return { summary: snippet, type: 'blog', quality: 'medium' }
  }
}

export async function detectContentGap(query, topResults) {
  const system = `You are a content strategist identifying SEO opportunities.
Return ONLY valid JSON:
{
  "gaps": [
    { "angle": "...", "opportunity": "high|medium|low", "rationale": "..." }
  ],
  "recommendation": "The #1 content piece to create right now"
}`

  const context = topResults.slice(0, 10).map(r => `- ${r.title}: ${r.snippet}`).join('\n')
  const raw = await callClaudeDeep(
    [{ role: 'user', content: `Topic: "${query}"\n\nExisting content:\n${context}\n\nWhat's missing?` }],
    system
  )

  try {
    return JSON.parse(raw.replace(/```json|```/g, '').trim())
  } catch {
    return null
  }
}
