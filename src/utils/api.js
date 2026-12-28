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
      'anthropic-dangerous-direct-browser-access': 'true',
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
      'anthropic-dangerous-direct-browser-access': 'true',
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

// ── SERPER PAGE-LEVEL DEEP CRAWL ────────────────────────────
// Serper supports pagination via `start`.
// We'll use this to simulate Google page 2/3 style crawling.
export async function searchSerperDeep(query, tab = 'search', pages = 3) {
  const maxPages = Math.max(1, Math.min(pages, 5))
  const all = []

  for (let p = 0; p < maxPages; p++) {
    const start = p * 20
    const num = 20

    const endpoint = tab === 'news'
      ? 'https://google.serper.dev/news'
      : 'https://google.serper.dev/search'

    // Keep conservative: Serper pagination is primarily for the search endpoint.
    // For non-news tabs, we’ll use `search` endpoint and rely on normal Serper parsing.
    const body = {
      q: query,
      num,
      start,
      ...(tab === 'videos' ? { type: 'video' } : {}),
    }


    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': SERPER_KEY,
      },
      body: JSON.stringify(body),
    })

    if (!res.ok) throw new Error(`SerperDeep API error: ${res.status}`)
    const data = await res.json()

    if (tab === 'news') {
      all.push(...(data.news || []))
    } else {
      all.push(...(data.organic || []))
    }
  }

  return all
}

// ── HACKER NEWS (via Serper restricted site search) ───────
export async function searchHackerNews(query, limit = 10) {
  const bodyQuery = `site:news.ycombinator.com ${query}`
  const res = await searchSerper(bodyQuery, { site: undefined, type: undefined })
  const organic = res?.organic || []
  return organic
    .slice(0, limit)
    .map(r => ({
      title: r.title,
      link: r.link,
      snippet: r.snippet,
    }))
}

// ── TWITTER/X (via Serper restricted site search) ──────────
export async function searchTwitterTrends(query, limit = 10) {
  const bodyQuery = `(${query}) (site:twitter.com OR site:x.com)`
  const res = await searchSerper(bodyQuery)
  const organic = res?.organic || []
  return organic.slice(0, limit).map(r => ({
    title: r.title,
    link: r.link,
    snippet: r.snippet,
    date: null,
  }))
}

// ── DARKWEB DISCOVERY (via Serper operators) ───────────────
// Note: We are not crawling/onion-routing; we’re only using search indexing
// to discover `.onion` / dark web related landing pages.
export async function searchDarkwebDiscovery(query, limit = 10) {
  const q1 = `(${query}) site:.onion`
  const q2 = `(${query}) onion`
  const q3 = `(${query}) ("dark web" OR tor hidden service OR .onion)`

  const [r1, r2, r3] = await Promise.allSettled([
    searchSerper(q1),
    searchSerper(q2),
    searchSerper(q3),
  ])

  const list = []
  const push = (data) => {
    ;(data?.organic || []).forEach(r => list.push(r))
  }
  if (r1.status === 'fulfilled') push(r1.value)
  if (r2.status === 'fulfilled') push(r2.value)
  if (r3.status === 'fulfilled') push(r3.value)

  // De-dupe by link
  const seen = new Set()
  const unique = []
  for (const r of list) {
    const link = r.link
    if (!link || seen.has(link)) continue
    seen.add(link)
    unique.push(r)
    if (unique.length >= limit) break
  }

  return unique.map(r => ({
    title: r.title,
    link: r.link,
    snippet: r.snippet,
  }))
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

// ── SOURCE GEOLOCATION — deterministic source-origin resolver ─────────────
// This is intentionally local and free: it estimates the publishing/source
// location from platform, domain, and country-code TLD signals.
const GEO_BY_HOST = {
  'reddit.com': { city: 'San Francisco', region: 'California', country: 'United States', lat: 37.7749, lng: -122.4194, confidence: 'platform' },
  'youtube.com': { city: 'San Bruno', region: 'California', country: 'United States', lat: 37.6282, lng: -122.4269, confidence: 'platform' },
  'youtu.be': { city: 'San Bruno', region: 'California', country: 'United States', lat: 37.6282, lng: -122.4269, confidence: 'platform' },
  'medium.com': { city: 'San Francisco', region: 'California', country: 'United States', lat: 37.7749, lng: -122.4194, confidence: 'platform' },
  'substack.com': { city: 'San Francisco', region: 'California', country: 'United States', lat: 37.7749, lng: -122.4194, confidence: 'platform' },
  'linkedin.com': { city: 'Sunnyvale', region: 'California', country: 'United States', lat: 37.3688, lng: -122.0363, confidence: 'platform' },
  'twitter.com': { city: 'San Francisco', region: 'California', country: 'United States', lat: 37.7749, lng: -122.4194, confidence: 'platform' },
  'x.com': { city: 'San Francisco', region: 'California', country: 'United States', lat: 37.7749, lng: -122.4194, confidence: 'platform' },
  'github.com': { city: 'San Francisco', region: 'California', country: 'United States', lat: 37.7749, lng: -122.4194, confidence: 'platform' },
  'wikipedia.org': { city: 'San Francisco', region: 'California', country: 'United States', lat: 37.7749, lng: -122.4194, confidence: 'platform' },
  'bbc.com': { city: 'London', region: 'England', country: 'United Kingdom', lat: 51.5074, lng: -0.1278, confidence: 'publisher' },
  'bbc.co.uk': { city: 'London', region: 'England', country: 'United Kingdom', lat: 51.5074, lng: -0.1278, confidence: 'publisher' },
  'theguardian.com': { city: 'London', region: 'England', country: 'United Kingdom', lat: 51.5074, lng: -0.1278, confidence: 'publisher' },
  'reuters.com': { city: 'London', region: 'England', country: 'United Kingdom', lat: 51.5074, lng: -0.1278, confidence: 'publisher' },
  'apnews.com': { city: 'New York', region: 'New York', country: 'United States', lat: 40.7128, lng: -74.006, confidence: 'publisher' },
  'nytimes.com': { city: 'New York', region: 'New York', country: 'United States', lat: 40.7128, lng: -74.006, confidence: 'publisher' },
  'washingtonpost.com': { city: 'Washington', region: 'District of Columbia', country: 'United States', lat: 38.9072, lng: -77.0369, confidence: 'publisher' },
  'cnn.com': { city: 'Atlanta', region: 'Georgia', country: 'United States', lat: 33.749, lng: -84.388, confidence: 'publisher' },
  'forbes.com': { city: 'Jersey City', region: 'New Jersey', country: 'United States', lat: 40.7178, lng: -74.0431, confidence: 'publisher' },
  'techcrunch.com': { city: 'San Francisco', region: 'California', country: 'United States', lat: 37.7749, lng: -122.4194, confidence: 'publisher' },
  'wired.com': { city: 'San Francisco', region: 'California', country: 'United States', lat: 37.7749, lng: -122.4194, confidence: 'publisher' },
}

const GEO_BY_TLD = {
  us: { city: 'Washington', region: 'District of Columbia', country: 'United States', lat: 38.9072, lng: -77.0369, confidence: 'tld' },
  uk: { city: 'London', region: 'England', country: 'United Kingdom', lat: 51.5074, lng: -0.1278, confidence: 'tld' },
  ca: { city: 'Toronto', region: 'Ontario', country: 'Canada', lat: 43.6532, lng: -79.3832, confidence: 'tld' },
  au: { city: 'Sydney', region: 'New South Wales', country: 'Australia', lat: -33.8688, lng: 151.2093, confidence: 'tld' },
  de: { city: 'Berlin', region: 'Berlin', country: 'Germany', lat: 52.52, lng: 13.405, confidence: 'tld' },
  fr: { city: 'Paris', region: 'Ile-de-France', country: 'France', lat: 48.8566, lng: 2.3522, confidence: 'tld' },
  it: { city: 'Rome', region: 'Lazio', country: 'Italy', lat: 41.9028, lng: 12.4964, confidence: 'tld' },
  es: { city: 'Madrid', region: 'Madrid', country: 'Spain', lat: 40.4168, lng: -3.7038, confidence: 'tld' },
  nl: { city: 'Amsterdam', region: 'North Holland', country: 'Netherlands', lat: 52.3676, lng: 4.9041, confidence: 'tld' },
  se: { city: 'Stockholm', region: 'Stockholm', country: 'Sweden', lat: 59.3293, lng: 18.0686, confidence: 'tld' },
  no: { city: 'Oslo', region: 'Oslo', country: 'Norway', lat: 59.9139, lng: 10.7522, confidence: 'tld' },
  dk: { city: 'Copenhagen', region: 'Capital Region', country: 'Denmark', lat: 55.6761, lng: 12.5683, confidence: 'tld' },
  fi: { city: 'Helsinki', region: 'Uusimaa', country: 'Finland', lat: 60.1699, lng: 24.9384, confidence: 'tld' },
  in: { city: 'New Delhi', region: 'Delhi', country: 'India', lat: 28.6139, lng: 77.209, confidence: 'tld' },
  jp: { city: 'Tokyo', region: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, confidence: 'tld' },
  cn: { city: 'Beijing', region: 'Beijing', country: 'China', lat: 39.9042, lng: 116.4074, confidence: 'tld' },
  kr: { city: 'Seoul', region: 'Seoul', country: 'South Korea', lat: 37.5665, lng: 126.978, confidence: 'tld' },
  br: { city: 'Sao Paulo', region: 'Sao Paulo', country: 'Brazil', lat: -23.5558, lng: -46.6396, confidence: 'tld' },
  mx: { city: 'Mexico City', region: 'CDMX', country: 'Mexico', lat: 19.4326, lng: -99.1332, confidence: 'tld' },
  za: { city: 'Johannesburg', region: 'Gauteng', country: 'South Africa', lat: -26.2041, lng: 28.0473, confidence: 'tld' },
  ng: { city: 'Lagos', region: 'Lagos', country: 'Nigeria', lat: 6.5244, lng: 3.3792, confidence: 'tld' },
  gh: { city: 'Accra', region: 'Greater Accra', country: 'Ghana', lat: 5.6037, lng: -0.187, confidence: 'tld' },
}

const DEFAULT_GEO = {
  city: 'New York',
  region: 'New York',
  country: 'United States',
  lat: 40.7128,
  lng: -74.006,
  confidence: 'default',
}

export function resolveSourceGeo(results = []) {
  return results.map((result, index) => {
    if (result.geo?.lat != null && result.geo?.lng != null) return result

    const host = getHostname(result.link)
    const geo = resolveHostGeo(host, result.source)
    return {
      ...result,
      geo: {
        ...geo,
        host,
        // Spread duplicate pings from the same city so markers remain clickable.
        lat: geo.lat + offsetForIndex(index, 0.18),
        lng: geo.lng + offsetForIndex(index + 7, 0.28),
      },
    }
  })
}

export async function resolveSourceIpGeo(results = []) {
  const heuristicResults = resolveSourceGeo(results)
  const hosts = Array.from(new Set(
    heuristicResults
      .map(result => result.geo?.host || getHostname(result.link))
      .filter(Boolean)
  ))

  if (!hosts.length) return heuristicResults

  try {
    const { invoke } = await import('@tauri-apps/api/core')
    const resolved = await invoke('resolve_ip_geolocation', { hosts })
    const byHost = Object.fromEntries((resolved || []).map(item => [item.host, item]))

    return heuristicResults.map((result, index) => {
      const host = result.geo?.host || getHostname(result.link)
      const ipGeo = byHost[host]
      if (!ipGeo || ipGeo.status !== 'success' || ipGeo.lat == null || ipGeo.lng == null) {
        return {
          ...result,
          geo: {
            ...result.geo,
            ip: ipGeo?.ip || result.geo?.ip,
            ipStatus: ipGeo?.status || 'unavailable',
            ipMessage: ipGeo?.message || 'Native IP geolocation unavailable; using source estimate.',
            ipConfidence: ipGeo?.confidence || 'fallback',
          },
        }
      }

      return {
        ...result,
        geo: {
          ...result.geo,
          city: ipGeo.city || result.geo?.city,
          region: ipGeo.region || result.geo?.region,
          country: ipGeo.country || result.geo?.country,
          lat: ipGeo.lat + offsetForIndex(index, 0.08),
          lng: ipGeo.lng + offsetForIndex(index + 11, 0.12),
          host,
          ip: ipGeo.ip,
          isp: ipGeo.isp,
          org: ipGeo.org,
          asn: ipGeo.asn,
          reverse: ipGeo.reverse,
          proxy: ipGeo.proxy,
          hosting: ipGeo.hosting,
          confidence: 'dns-ip',
          ipStatus: ipGeo.status,
          ipMessage: ipGeo.message,
          ipConfidence: ipGeo.confidence,
        },
      }
    })
  } catch (err) {
    console.warn('Native IP geolocation unavailable:', err)
    return heuristicResults.map(result => ({
      ...result,
      geo: {
        ...result.geo,
        ipStatus: 'unavailable',
        ipMessage: err?.message || String(err),
        ipConfidence: 'fallback',
      },
    }))
  }
}

function resolveHostGeo(host, source) {
  if (source === 'reddit') return GEO_BY_HOST['reddit.com']
  if (source === 'youtube') return GEO_BY_HOST['youtube.com']

  const known = Object.entries(GEO_BY_HOST).find(([domain]) =>
    host === domain || host.endsWith(`.${domain}`)
  )
  if (known) return known[1]

  const parts = host.split('.').filter(Boolean)
  const tld = parts.at(-1)
  const secondLevel = parts.at(-2)
  if (GEO_BY_TLD[tld]) return GEO_BY_TLD[tld]
  if (tld === 'uk' && secondLevel === 'co') return GEO_BY_TLD.uk
  if (tld === 'au' && secondLevel === 'com') return GEO_BY_TLD.au

  return DEFAULT_GEO
}

function getHostname(url = '') {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return ''
  }
}

function offsetForIndex(index, scale) {
  const wave = Math.sin(index * 12.9898) * 43758.5453
  return (wave - Math.floor(wave) - 0.5) * scale
}

// ============================================================
//  PHASE 2 API ADDITIONS
// ============================================================
const DATAFORSEO_LOGIN = import.meta.env.VITE_DATAFORSEO_LOGIN
const DATAFORSEO_PASS  = import.meta.env.VITE_DATAFORSEO_PASSWORD
const SERPAPI_KEY      = import.meta.env.VITE_SERPAPI_KEY

// ── DATAFORSEO — Real Keyword Volume + Difficulty + CPC ─────
export async function getKeywordMetrics(keywords) {
  if (!DATAFORSEO_LOGIN || !DATAFORSEO_PASS) return null
  const auth = btoa(`${DATAFORSEO_LOGIN}:${DATAFORSEO_PASS}`)
  const body = [{
    keywords: keywords.slice(0, 100),
    language_code: 'en',
    location_code: 2840, // US
  }]
  try {
    const res = await fetch('https://api.dataforseo.com/v3/keywords_data/google_ads/search_volume/live', {
      method: 'POST',
      headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`DataForSEO error: ${res.status}`)
    const data = await res.json()
    const items = data.tasks?.[0]?.result || []
    // Return as map: keyword -> metrics
    return Object.fromEntries(items.map(item => [
      item.keyword,
      {
        volume:     item.search_volume || 0,
        cpc:        item.cpc || 0,
        competition: item.competition || 0,
        trend:      item.monthly_searches || [],
      }
    ]))
  } catch (e) {
    console.warn('DataForSEO unavailable:', e.message)
    return null
  }
}

export async function getKeywordDifficulty(keywords) {
  if (!DATAFORSEO_LOGIN || !DATAFORSEO_PASS) return null
  const auth = btoa(`${DATAFORSEO_LOGIN}:${DATAFORSEO_PASS}`)
  const body = [{
    keywords: keywords.slice(0, 100),
    language_code: 'en',
    location_code: 2840,
  }]
  try {
    const res = await fetch('https://api.dataforseo.com/v3/dataforseo_labs/google/bulk_keyword_difficulty/live', {
      method: 'POST',
      headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`DataForSEO KD error: ${res.status}`)
    const data = await res.json()
    const items = data.tasks?.[0]?.result?.[0]?.items || []
    return Object.fromEntries(items.map(i => [i.keyword, { difficulty: i.keyword_difficulty || 0 }]))
  } catch (e) {
    console.warn('DataForSEO KD unavailable:', e.message)
    return null
  }
}

export async function getBacklinkData(urls) {
  if (!DATAFORSEO_LOGIN || !DATAFORSEO_PASS) return null
  const auth = btoa(`${DATAFORSEO_LOGIN}:${DATAFORSEO_PASS}`)
  const body = urls.slice(0, 10).map(url => ({ target: url, limit: 1 }))
  try {
    const res = await fetch('https://api.dataforseo.com/v3/backlinks/summary/live', {
      method: 'POST',
      headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`DataForSEO backlinks error: ${res.status}`)
    const data = await res.json()
    const results = data.tasks || []
    return Object.fromEntries(results.map((t, i) => [
      urls[i],
      {
        backlinks:   t.result?.[0]?.backlinks || 0,
        domainRank:  t.result?.[0]?.rank || 0,
        referringDomains: t.result?.[0]?.referring_domains || 0,
      }
    ]))
  } catch (e) {
    console.warn('DataForSEO backlinks unavailable:', e.message)
    return null
  }
}

// ── SERPAPI — Deep SERP Features ────────────────────────────
export async function getSerpFeatures(query) {
  if (!SERPAPI_KEY) return null
  try {
    const url = new URL('https://serpapi.com/search')
    url.searchParams.set('q', query)
    url.searchParams.set('api_key', SERPAPI_KEY)
    url.searchParams.set('engine', 'google')
    url.searchParams.set('num', '20')
    const res = await fetch(url)
    if (!res.ok) throw new Error(`SerpAPI error: ${res.status}`)
    const data = await res.json()
    return {
      featuredSnippet:  data.answer_box || null,
      knowledgeGraph:   data.knowledge_graph || null,
      localResults:     data.local_results?.places || [],
      relatedSearches:  data.related_searches || [],
      peopleAlsoAsk:    data.related_questions || [],
      shoppingResults:  data.shopping_results || [],
      topStories:       data.top_stories || [],
      organicCount:     data.organic_results?.length || 0,
    }
  } catch (e) {
    console.warn('SerpAPI unavailable:', e.message)
    return null
  }
}

// ── COMPETITOR URL ANALYZER ──────────────────────────────────
export async function analyzeCompetitorURL(url, query) {
  // Fetch page via a CORS proxy (public for dev; replace with your own in prod)
  let pageText = ''
  try {
    const proxy = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`
    const res = await fetch(proxy)
    const data = await res.json()
    // Strip HTML tags, get raw text
    const div = document.createElement('div')
    div.innerHTML = data.contents || ''
    pageText = div.innerText?.slice(0, 6000) || ''
  } catch {
    pageText = `[Could not fetch page content for ${url}]`
  }

  const system = `You are an SEO competitive analyst. Analyze this competitor page against a target query.
Return ONLY valid JSON:
{
  "wordCount": number,
  "mainTopic": "string",
  "headings": ["h1", "h2s..."],
  "keywordDensity": "low|medium|high",
  "topicsOWNED": ["topics they cover well"],
  "topicsMISSING": ["topics they don't cover — your opportunities"],
  "contentType": "guide|listicle|news|product|review|tool",
  "readabilityScore": "beginner|intermediate|expert",
  "estimatedDA": "low|medium|high",
  "attackPlan": "1-2 sentence strategy to outrank this page"
}`

  const raw = await callClaudeDeep([{
    role: 'user',
    content: `Query: "${query}"\nCompetitor URL: ${url}\n\nPage content:\n${pageText}`
  }], system)

  try {
    return JSON.parse(raw.replace(/```json|```/g, '').trim())
  } catch {
    return null
  }
}

// ── TOPIC COMPARISON ─────────────────────────────────────────
export async function compareTopics(topicA, topicB) {
  const system = `You are an SEO strategist. Compare two topics side by side.
Return ONLY valid JSON:
{
  "winner": "A|B|tie",
  "winnerReason": "string",
  "topicA": {
    "estimatedVolume": "low|medium|high",
    "competition": "low|medium|high",
    "trend": "rising|stable|declining",
    "bestContentType": "string",
    "targetAudience": "string",
    "timeToRank": "weeks|months|years"
  },
  "topicB": {
    "estimatedVolume": "low|medium|high",
    "competition": "low|medium|high",
    "trend": "rising|stable|declining",
    "bestContentType": "string",
    "targetAudience": "string",
    "timeToRank": "weeks|months|years"
  },
  "overlap": ["shared keywords or themes"],
  "recommendation": "Which to pursue first and why"
}`

  const raw = await callClaudeDeep([{
    role: 'user',
    content: `Compare these two topics for SEO opportunity:\nTopic A: "${topicA}"\nTopic B: "${topicB}"`
  }], system)

  try {
    return JSON.parse(raw.replace(/```json|```/g, '').trim())
  } catch {
    return null
  }
}

// ── PASSIVE MONITOR — Velocity Check ────────────────────────
export async function checkTopicVelocity(topic, previousScore) {
  // Run a lightweight search + re-score momentum
  try {
    const res = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-KEY': SERPER_KEY },
      body: JSON.stringify({ q: topic, num: 5 }),
    })
    if (!res.ok) throw new Error(`Serper API error: ${res.status}`)
    const data = await res.json()
    const results = data.organic || []

    const system = `Return ONLY valid JSON: { "momentumScore": 0-100, "velocitySignal": "spiking|rising|stable|declining|dead", "reason": "one sentence" }`
    const raw = await callClaude([{
      role: 'user',
      content: `Topic: "${topic}"\nPrevious score: ${previousScore ?? 'unknown'}\nCurrent top results:\n${results.map(r => `- ${r.title}: ${r.snippet}`).join('\n')}`
    }], system, 300)

    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim())
    return {
      ...parsed,
      checkedAt: new Date().toISOString(),
      delta: previousScore != null ? parsed.momentumScore - previousScore : 0,
    }
  } catch (e) {
    return { momentumScore: previousScore ?? 50, velocitySignal: 'stable', reason: 'Check failed', checkedAt: new Date().toISOString(), delta: 0 }
  }
}
