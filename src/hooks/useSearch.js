// ============================================================
//  SEO INTELLIGENCE — SEARCH ORCHESTRATOR
//  Coordinates all API calls for a deep research session
// ============================================================
import {
  searchSerper, searchSerperNews, getRelatedQueries,
  searchReddit, searchYouTube,
  searchSerperDeep, searchHackerNews, searchTwitterTrends, searchDarkwebDiscovery,
  analyzeResults, generateKeywordCluster, summarizeSource, detectContentGap,
  resolveSourceIpGeo,
} from '../utils/api'

import { useSearchStore, useVaultStore } from '../store'

export function useSearch() {
  const {
    setSearching, setProgress, setResults, setAnalysis,
    setKeywords, setGaps, setError, clearSearch,
  } = useSearchStore()
  const { saveSearch, filters } = useVaultStore()

  async function runSearch(query) {
    if (!query.trim()) return
    clearSearch()
    setSearching(true)
    setError(null)

    const allResults = []
    const errors     = []

    try {
      // ── Phase 1: Parallel source crawl ──────────────────
      setProgress('Crawling Google search results...')
      const [webData, newsData, relatedData] = await Promise.allSettled([
        searchSerper(query, { dateRange: filters.dateRange }),
        searchSerperNews(query),
        getRelatedQueries(query),
      ])

      if (webData.status === 'fulfilled') {
        const organic = webData.value.organic || []
        organic.forEach(r => allResults.push({
          ...r,
          source: 'google',
          type:   classifyURL(r.link),
        }))
      } else {
        errors.push('Google search: ' + webData.reason?.message)
      }

      if (newsData.status === 'fulfilled') {
        const news = newsData.value.news || []
        news.forEach(r => allResults.push({ ...r, source: 'google-news', type: 'news' }))
      }

      // Store related queries for display
      const related = relatedData.status === 'fulfilled' ? relatedData.value : { relatedSearches: [], peopleAlsoAsk: [] }

      // ── Phase 2: Community + social signals ──────────────
      setProgress('Scanning community + social signals...')

      const [
        redditPostsSettled,
        hnSettled,
        twitterSettled,
        darkwebSettled,
      ] = await Promise.allSettled([
        searchReddit(query, 15),
        searchHackerNews(query, 10),
        searchTwitterTrends(query, 10),
        searchDarkwebDiscovery(query, 10),
      ])

      if (redditPostsSettled.status === 'fulfilled') {
        redditPostsSettled.value.slice(0, 10).forEach(post => allResults.push({
          title:   post.title,
          link:    `https://reddit.com${post.permalink}`,
          snippet: post.selftext?.slice(0, 200) || post.title,
          source:  'reddit',
          type:    'forum',
          score:   post.score,
          date:    new Date(post.created_utc * 1000).toLocaleDateString(),
        }))
      } else {
        errors.push('Reddit: ' + redditPostsSettled.reason?.message)
      }

      if (hnSettled.status === 'fulfilled') {
        hnSettled.value.forEach(item => allResults.push({
          title:   item.title,
          link:    item.link || '',
          snippet: item.snippet || item.title,
          source:  'hackernews',
          type:    'forum',
        }))
      } else {
        errors.push('HackerNews: ' + hnSettled.reason?.message)
      }

      if (twitterSettled.status === 'fulfilled') {
        twitterSettled.value.forEach(t => allResults.push({
          title:   t.title,
          link:    t.link,
          snippet: t.snippet,
          source:  'twitter',
          type:    'social',
          date:    t.date,
        }))
      } else {
        errors.push('Twitter/X: ' + twitterSettled.reason?.message)
      }

      if (darkwebSettled.status === 'fulfilled') {
        darkwebSettled.value.forEach(d => allResults.push({
          title:   d.title,
          link:    d.link,
          snippet: d.snippet,
          source:  'darkweb',
          type:    'darkweb',
        }))
      } else {
        errors.push('Darkweb discovery: ' + darkwebSettled.reason?.message)
      }

      // ── Phase 3: YouTube signals ─────────────────────────
      setProgress('Scanning YouTube for video content signals...')
      try {
        const videos = await searchYouTube(query, 8)
        videos.forEach(v => allResults.push({
          title:   v.snippet.title,
          link:    `https://youtube.com/watch?v=${v.id.videoId}`,
          snippet: v.snippet.description,
          source:  'youtube',
          type:    'video',
          date:    new Date(v.snippet.publishedAt).toLocaleDateString(),
          thumbnail: v.snippet.thumbnails?.default?.url,
        }))
      } catch (e) {
        errors.push('YouTube: ' + e.message)
      }


      setProgress(`Found ${allResults.length} sources — running AI analysis...`)

      // ── Phase 4: AI bulk summarization (batch style) ─────
      // Apply domain filters first to reduce downstream cost.
      const filtered = applyFilters(allResults, filters)

      // Summarize top 20 filtered results in parallel (keep cost low)
      const toSummarize = filtered.slice(0, 20)
      const summaries = await Promise.allSettled(
        toSummarize.map(r => summarizeSource(r.title, r.snippet || '', r.link))
      )

      // Merge summaries back into the filtered array deterministically
      summaries.forEach((result, i) => {
        const target = toSummarize[i]
        if (result.status === 'fulfilled' && result.value && target?.link) {
          const t = filtered.find(x => x.link === target.link)
          if (t) {
            t.aiSummary = result.value.summary
            t.quality   = result.value.quality
            if (!t.type || t.type === 'web') t.type = result.value.type
          }
        }
      })

      // Sort a bit to prefer higher-signal sources for downstream summarization/analysis
      const filteredSorted = [...filtered].sort((a, b) => {
        const aq = a.qualityRank ?? 0
        const bq = b.qualityRank ?? 0
        return bq - aq
      })


      setProgress('Resolving source DNS/IP geolocation...')
      const geolocated = await resolveSourceIpGeo(filteredSorted)
      setResults({ results: geolocated, related, query })


      // ── Phase 5: Deep AI analysis ────────────────────────
      setProgress('Running deep SEO analysis...')
      const [analysisResult, keywordsResult, gapsResult] = await Promise.allSettled([
        analyzeResults(query, filtered),
        generateKeywordCluster(query),
        detectContentGap(query, filtered),
      ])

      if (analysisResult.status === 'fulfilled') setAnalysis(analysisResult.value)
      if (keywordsResult.status === 'fulfilled') setKeywords(keywordsResult.value)
      if (gapsResult.status === 'fulfilled')     setGaps(gapsResult.value)

      setProgress('')

      // ── Auto-save to vault ───────────────────────────────
      const session = {
        query,
        results:  geolocated,
        analysis: analysisResult.value,
        keywords: keywordsResult.value,
        gaps:     gapsResult.value,
        related,
        errors,
      }
      saveSearch(session)

    } catch (err) {
      setError(err.message)
      console.error('Search orchestration error:', err)
    } finally {
      setSearching(false)
      setProgress('')
    }
  }

  return { runSearch }
}

// ── Helpers ──────────────────────────────────────────────────
function classifyURL(url = '') {
  if (!url) return 'web'
  const u = url.toLowerCase()

  // Darkweb / onion domains
  if (u.includes('.onion') || u.includes('tor hidden') || u.includes('dark web')) return 'darkweb'

  if (u.includes('reddit.com'))                 return 'forum'
  if (u.includes('youtube.com'))                return 'video'
  if (u.includes('.edu') || u.includes('scholar')) return 'academic'
  if (u.includes('medium.com') || u.includes('substack')) return 'blog'
  if (u.includes('twitter.com') || u.includes('linkedin.com')) return 'social'
  if (u.includes('amazon') || u.includes('shop') || u.includes('store')) return 'commercial'
  return 'blog'
}


function applyFilters(results, filters) {
  return results.filter(r => { // eslint-disable-line
    const url = r.link?.toLowerCase() || ''

    // Whitelist: if set, only allow these domains
    if (filters.whitelist?.length) {
      const allowed = filters.whitelist.some(d => url.includes(d.toLowerCase()))
      if (!allowed) return false
    }

    // Blacklist: exclude these domains
    if (filters.blacklist?.length) {
      const blocked = filters.blacklist.some(d => url.includes(d.toLowerCase()))
      if (blocked) return false
    }

    // Type filter
    if (filters.types?.length) {
      if (!filters.types.includes(r.type)) return false
    }

    return true
  })
}
