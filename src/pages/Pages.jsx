// ============================================================
//  REMAINING PAGES — Vault · Trends · Watchlist · Settings
// ============================================================
import { useState } from 'react'
import { useVaultStore, useSearchStore, useUIStore } from '../store'
import { getTrendingTopics } from '../utils/api'
import { exportPDF, downloadFile, toMarkdown, toJSON, writeToObsidian } from '../utils/export'
import { useSearch } from '../hooks/useSearch'


// ── VAULT PAGE ───────────────────────────────────────────────
export function VaultPage() {
  const { searches, deleteSearch, clearAll, obsidianPath } = useVaultStore()
  const { setQuery, setResults, setAnalysis, setKeywords, setGaps } = useSearchStore()
  const { setPanel, setTab } = useUIStore()
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState('')

  const filtered = searches.filter(s =>
    !filter || s.query?.toLowerCase().includes(filter.toLowerCase())
  )

  function loadSession(session) {
    setQuery(session.query)
    setResults({ results: session.results || [], related: session.related || {}, query: session.query })
    setAnalysis(session.analysis)
    setKeywords(session.keywords)
    setGaps(session.gaps)
    setPanel('search')
    setTab('results')
  }

  async function exportSession(session, fmt) {
    try {
      if (fmt === 'pdf')      await exportPDF(session)
      else if (fmt === 'md')  downloadFile(toMarkdown(session), `${session.query.replace(/\s+/g,'-')}.md`)
      else if (fmt === 'json') downloadFile(toJSON(session), `${session.query.replace(/\s+/g,'-')}.json`)
      else if (fmt === 'obsidian') {
        const p = await writeToObsidian(session, obsidianPath)
        alert('Saved: ' + p)
      }
    } catch (e) { alert('Export error: ' + e.message) }
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '20px 24px', borderBottom: '2px solid var(--border)', display: 'flex', gap: '16px', alignItems: 'center' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px' }}>RESEARCH VAULT</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)' }}>
          {searches.length} SESSIONS STORED
        </div>
        <div style={{ flex: 1 }}>
          <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="filter by query..." style={{ fontSize: '12px', padding: '8px 12px' }} />
        </div>
        {searches.length > 0 && (
          <button className="danger" onClick={() => { if(confirm('Clear all research history?')) clearAll() }} style={{ padding: '8px 14px', fontSize: '10px' }}>
            CLEAR ALL
          </button>
        )}
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px', opacity: 0.4 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '48px', marginBottom: '16px' }}>◫</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)' }}>
              {searches.length === 0 ? 'NO RESEARCH SAVED YET' : 'NO MATCHES'}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filtered.map((session, i) => {
              const trend = session.analysis?.trendClass
              const score = session.analysis?.momentumScore
              return (
                <div key={session.id} className="card" style={{ padding: '16px', display: 'flex', gap: '16px', alignItems: 'center' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, marginBottom: '4px', fontSize: '14px' }} className="truncate">{session.query}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', display: 'flex', gap: '12px' }}>
                      <span>{new Date(session.savedAt).toLocaleDateString()}</span>
                      <span>{session.results?.length || 0} sources</span>
                      {trend && <span className={`tag ${trend}`}>{trend}</span>}
                      {score !== undefined && <span>{score}/100</span>}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button onClick={() => loadSession(session)} style={{ padding: '6px 12px', fontSize: '9px' }}>LOAD</button>
                    {['pdf','md','json','obsidian'].map(fmt => (
                      <button key={fmt} onClick={() => exportSession(session, fmt)} style={{ padding: '6px 10px', fontSize: '9px' }}>
                        {fmt === 'obsidian' ? '◫' : `↓${fmt.toUpperCase()}`}
                      </button>
                    ))}
                    <button className="danger" onClick={() => deleteSearch(session.id)} style={{ padding: '6px 10px', fontSize: '9px' }}>✕</button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

// ── TRENDS PAGE ──────────────────────────────────────────────
export function TrendsPage() {
  const [trends, setTrends]   = useState([])
  const [loading, setLoading] = useState(false)
  const [geo, setGeo]         = useState('US')
  const { setQuery, setResults } = useSearchStore()
  const { setPanel } = useUIStore()

  async function loadTrends() {
    setLoading(true)
    try {
      const data = await getTrendingTopics(geo)
      setTrends(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  async function searchTrend(topic) {
    setQuery(topic)
    setPanel('search')

    // Trigger search immediately (the previous dispatchEvent had no listener)
    // eslint-disable-next-line react-hooks/rules-of-hooks
    const { runSearch } = useSearch()
    await runSearch(topic)
  }


  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '20px 24px', borderBottom: '2px solid var(--border)', display: 'flex', gap: '16px', alignItems: 'center' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px' }}>LIVE TRENDS</div>
        <select value={geo} onChange={e => setGeo(e.target.value)} style={{ width: 'auto', padding: '8px 12px', fontSize: '12px' }}>
          <option value="US">United States</option>
          <option value="GB">United Kingdom</option>
          <option value="GH">Ghana</option>
          <option value="NG">Nigeria</option>
          <option value="ZA">South Africa</option>
          <option value="KE">Kenya</option>
          <option value="AU">Australia</option>
          <option value="CA">Canada</option>
          <option value="IN">India</option>
        </select>
        <button onClick={loadTrends} className="primary" disabled={loading} style={{ padding: '8px 20px', fontSize: '11px' }}>
          {loading ? 'LOADING...' : 'FETCH TRENDS'}
        </button>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
        {loading && <div style={{ textAlign: 'center', padding: '80px' }}><div className="loading-bar" style={{ maxWidth: '300px', margin: '0 auto' }} /></div>}

        {!loading && trends.length === 0 && (
          <div style={{ textAlign: 'center', padding: '80px', opacity: 0.4 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '48px', marginBottom: '16px' }}>◈</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)' }}>
              SELECT A REGION AND FETCH LIVE TRENDS
            </div>
          </div>
        )}

        {trends.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
            {trends.map((t, i) => (
              <div key={i} className="card" style={{ padding: '16px', cursor: 'pointer' }} onClick={() => searchTrend(t.title)}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', color: 'var(--text-3)', lineHeight: 1 }}>
                    {String(i+1).padStart(2,'0')}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '4px' }}>{t.title}</div>
                    {t.traffic && (
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--rising)' }}>
                        {t.traffic} searches
                      </div>
                    )}
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--accent)', border: '1px solid var(--accent)', padding: '2px 6px' }}>
                    SEARCH →
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ── WATCHLIST PAGE ───────────────────────────────────────────
export function WatchlistPage() {
  const { watchlist, addToWatchlist, removeFromWatchlist } = useVaultStore()
  const { setQuery } = useSearchStore()
  const { setPanel } = useUIStore()
  const [newTopic, setNewTopic] = useState('')

  function addTopic() {
    if (newTopic.trim()) {
      addToWatchlist(newTopic.trim())
      setNewTopic('')
    }
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '20px 24px', borderBottom: '2px solid var(--border)', display: 'flex', gap: '16px', alignItems: 'center' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px' }}>WATCHLIST</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)' }}>PASSIVE TOPIC MONITOR</div>
        <div style={{ flex: 1, display: 'flex', gap: '8px' }}>
          <input value={newTopic} onChange={e => setNewTopic(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addTopic()}
            placeholder="add topic to watch..." style={{ fontSize: '12px', padding: '8px 12px' }} />
          <button onClick={addTopic} className="primary" style={{ padding: '8px 16px', fontSize: '10px', whiteSpace: 'nowrap' }}>+ ADD</button>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
        {watchlist.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px', opacity: 0.4 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '48px', marginBottom: '16px' }}>◎</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)', lineHeight: 2 }}>
              ADD TOPICS TO MONITOR<br />
              RUN A SEARCH AND CLICK "WATCH" TO TRACK A QUERY
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {watchlist.map((w, i) => (
              <div key={i} className="card" style={{ padding: '16px', display: 'flex', gap: '16px', alignItems: 'center' }}>
                <div style={{ color: 'var(--accent)', fontSize: '18px' }}>◎</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '14px' }}>{w.topic}</div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)' }}>
                    Added {new Date(w.addedAt).toLocaleDateString()}
                    {w.lastChecked && ` · Last checked ${new Date(w.lastChecked).toLocaleDateString()}`}
                  </div>
                </div>
                <button
                  onClick={() => { setQuery(w.topic); setPanel('search') }}
                  style={{ padding: '6px 14px', fontSize: '9px' }}
                >
                  RESEARCH NOW
                </button>
                <button className="danger" onClick={() => removeFromWatchlist(w.topic)} style={{ padding: '6px 10px', fontSize: '9px' }}>✕</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ── SETTINGS PAGE ────────────────────────────────────────────
export function SettingsPage() {
  const { obsidianPath, setObsidianPath } = useVaultStore()
  const [path, setPath] = useState(obsidianPath)
  const [saved, setSaved] = useState(false)

  const envKeys = [
    { key: 'VITE_ANTHROPIC_API_KEY',    label: 'Anthropic API Key',       url: 'https://platform.anthropic.com',  phase: 1 },
    { key: 'VITE_SERPER_API_KEY',       label: 'Serper.dev API Key',      url: 'https://serper.dev',              phase: 1 },
    { key: 'VITE_REDDIT_CLIENT_ID',     label: 'Reddit Client ID',        url: 'https://reddit.com/prefs/apps',   phase: 1 },
    { key: 'VITE_REDDIT_CLIENT_SECRET', label: 'Reddit Client Secret',    url: 'https://reddit.com/prefs/apps',   phase: 1 },
    { key: 'VITE_YOUTUBE_API_KEY',      label: 'YouTube API Key',         url: 'https://console.cloud.google.com', phase: 1 },
    { key: 'VITE_DATAFORSEO_LOGIN',     label: 'DataForSEO Login (email)',url: 'https://dataforseo.com',          phase: 2 },
    { key: 'VITE_DATAFORSEO_PASSWORD',  label: 'DataForSEO Password',     url: 'https://dataforseo.com',          phase: 2 },
    { key: 'VITE_SERPAPI_KEY',          label: 'SerpAPI Key',             url: 'https://serpapi.com',             phase: 2 },
  ]

  function savePath() {
    setObsidianPath(path)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div style={{ height: '100%', overflow: 'auto' }}>
      <div style={{ padding: '20px 24px', borderBottom: '2px solid var(--border)' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px' }}>SETTINGS</div>
      </div>

      <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '720px' }}>

        {/* API Keys Status */}
        <div className="card" style={{ padding: '20px' }}>
          <div className="label" style={{ marginBottom: '16px' }}>API Keys (.env file)</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)', marginBottom: '16px', lineHeight: 1.8 }}>
            Keys are loaded from your <code style={{ color: 'var(--accent)', background: 'var(--bg-3)', padding: '1px 6px' }}>.env</code> file.
            Edit that file and restart the app to update keys. Never commit .env to git.
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {envKeys.map(({ key, label, url, phase }) => {
              const val = import.meta.env[key]
              const set = val && !val.includes('your_') && val.length > 10
              return (
                <div key={key} style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '10px 14px', border: '1px solid var(--border)', background: 'var(--bg)' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: set ? 'var(--rising)' : 'var(--fading)', flexShrink: 0 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', fontWeight: 500, display: 'flex', gap: '8px', alignItems: 'center' }}>
                      {label}
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', padding: '1px 6px', border: `1px solid ${phase === 2 ? 'var(--accent)' : 'var(--border)'}`, color: phase === 2 ? 'var(--accent)' : 'var(--text-3)' }}>
                        P{phase}
                      </span>
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)' }}>{key}</div>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: set ? 'var(--rising)' : 'var(--fading)' }}>
                    {set ? '● CONFIGURED' : '○ NOT SET'}
                  </div>
                  {!set && (
                    <a href={url} target="_blank" rel="noopener noreferrer" style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--info)', textDecoration: 'none' }}>
                      GET KEY →
                    </a>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* Obsidian Path */}
        <div className="card" style={{ padding: '20px' }}>
          <div className="label" style={{ marginBottom: '8px' }}>Obsidian Vault Path</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)', marginBottom: '12px' }}>
            Full path to your Obsidian vault folder. Research will be saved to a "SEO Intelligence" subfolder inside it.
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input value={path} onChange={e => setPath(e.target.value)}
              placeholder="/Users/you/Documents/MyVault"
              style={{ fontSize: '13px', fontFamily: 'var(--font-mono)' }} />
            <button onClick={savePath} className={saved ? '' : 'primary'} style={{ padding: '10px 20px', fontSize: '10px', whiteSpace: 'nowrap', color: saved ? 'var(--rising)' : undefined }}>
              {saved ? '✓ SAVED' : 'SAVE'}
            </button>
          </div>
        </div>

        {/* Model info */}
        <div className="card" style={{ padding: '20px' }}>
          <div className="label" style={{ marginBottom: '12px' }}>Model Configuration</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {[
              { label: 'Bulk summarization', model: 'Claude Haiku 4.5', cost: '$1/$5 per MTok', use: 'Fast, cheap, used for 50+ result summaries' },
              { label: 'Deep analysis', model: 'Claude Sonnet 4.6', cost: '$3/$15 per MTok', use: 'Trend analysis, gap detection, keyword clusters' },
            ].map(({ label, model, cost, use }) => (
              <div key={label} style={{ padding: '12px', border: '1px solid var(--border)', background: 'var(--bg)' }}>
                <div style={{ display: 'flex', gap: '12px', marginBottom: '4px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-2)' }}>{label}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--accent)' }}>{model}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', marginLeft: 'auto' }}>{cost}</span>
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-2)' }}>{use}</div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
