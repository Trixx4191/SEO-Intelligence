// ============================================================
//  COMPETITOR ANALYZER PAGE
// ============================================================
import { useState } from 'react'
import { analyzeCompetitorURL } from '../utils/api'

export default function CompetitorPage() {
  const [url, setUrl]         = useState('')
  const [query, setQuery]     = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult]   = useState(null)
  const [error, setError]     = useState(null)
  const [history, setHistory] = useState([])

  async function analyze() {
    if (!url.trim() || !query.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const data = await analyzeCompetitorURL(url.trim(), query.trim())
      if (!data) throw new Error('Analysis returned no data')
      setResult({ ...data, url, query, analyzedAt: new Date().toISOString() })
      setHistory(h => [{ ...data, url, query, analyzedAt: new Date().toISOString() }, ...h].slice(0, 20))
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const oppColor   = { high: 'var(--rising)', medium: 'var(--warn)', low: 'var(--fading)' }
  const trendColor = { rising: 'var(--rising)', stable: 'var(--info)', declining: 'var(--fading)' }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '20px 24px', borderBottom: '2px solid var(--border)' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px', marginBottom: '16px' }}>
          COMPETITOR ANALYZER
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr auto', gap: '8px' }}>
          <div>
            <div className="label" style={{ marginBottom: '4px' }}>Competitor URL</div>
            <input
              value={url}
              onChange={e => setUrl(e.target.value)}
              placeholder="https://competitor.com/their-article"
              onKeyDown={e => e.key === 'Enter' && analyze()}
              style={{ fontSize: '13px' }}
            />
          </div>
          <div>
            <div className="label" style={{ marginBottom: '4px' }}>Your Target Query</div>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="the keyword you want to rank for"
              onKeyDown={e => e.key === 'Enter' && analyze()}
              style={{ fontSize: '13px' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button
              onClick={analyze}
              disabled={loading || !url.trim() || !query.trim()}
              className="primary"
              style={{ padding: '10px 24px', fontSize: '11px', whiteSpace: 'nowrap' }}
            >
              {loading ? 'ANALYZING...' : 'ANALYZE'}
            </button>
          </div>
        </div>
        {loading && <div className="loading-bar" style={{ marginTop: '12px' }} />}
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '24px', display: 'grid', gridTemplateColumns: result ? '1fr 300px' : '1fr', gap: '24px' }}>

        {/* Error */}
        {error && (
          <div style={{ border: '2px solid var(--danger)', padding: '16px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--danger)' }}>
            ✗ {error}
          </div>
        )}

        {/* Empty state */}
        {!result && !loading && !error && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.4, flexDirection: 'column', gap: '16px' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '64px', color: 'var(--accent)' }}>◧</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)', textAlign: 'center', lineHeight: 2 }}>
              PASTE A COMPETITOR URL + YOUR TARGET KEYWORD<br />
              GET A FULL BREAKDOWN OF WHAT THEY OWN AND WHAT'S MISSING
            </div>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Attack plan — the money card */}
            <div style={{ border: '2px solid var(--accent)', padding: '20px', background: 'var(--accent-dim)' }}>
              <div className="label" style={{ marginBottom: '8px' }}>Your Attack Plan</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '20px', lineHeight: 1.3 }}>
                {result.attackPlan}
              </div>
            </div>

            {/* Stats row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
              {[
                { label: 'Word Count',    value: result.wordCount?.toLocaleString() || '—' },
                { label: 'Content Type',  value: result.contentType || '—' },
                { label: 'Readability',   value: result.readabilityScore || '—' },
                { label: 'Domain Strength', value: result.estimatedDA || '—' },
              ].map(({ label, value }) => (
                <div key={label} className="card" style={{ padding: '16px', textAlign: 'center' }}>
                  <div className="label" style={{ marginBottom: '8px' }}>{label}</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: 'var(--accent)' }}>{value}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              {/* Topics they OWN */}
              <div className="card" style={{ padding: '20px' }}>
                <div className="label" style={{ marginBottom: '12px', color: 'var(--fading)' }}>⚠ They Own These Topics</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {result.topicsOWNED?.map((t, i) => (
                    <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                      <span style={{ color: 'var(--fading)', fontSize: '10px', paddingTop: '3px' }}>✕</span>
                      <span style={{ fontSize: '13px', lineHeight: 1.4 }}>{t}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Topics MISSING — your opportunity */}
              <div className="card" style={{ padding: '20px', borderColor: 'var(--accent)' }}>
                <div className="label" style={{ marginBottom: '12px', color: 'var(--rising)' }}>◈ Their Gaps — Your Opportunity</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {result.topicsMISSING?.map((t, i) => (
                    <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                      <span style={{ color: 'var(--rising)', fontSize: '10px', paddingTop: '3px' }}>◈</span>
                      <span style={{ fontSize: '13px', lineHeight: 1.4 }}>{t}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Headings */}
            {result.headings?.length > 0 && (
              <div className="card" style={{ padding: '20px' }}>
                <div className="label" style={{ marginBottom: '12px' }}>Their Heading Structure</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {result.headings.map((h, i) => (
                    <div key={i} style={{
                      fontFamily: 'var(--font-mono)', fontSize: '12px',
                      paddingLeft: i === 0 ? '0' : '16px',
                      color: i === 0 ? 'var(--text)' : 'var(--text-2)',
                      borderLeft: i > 0 ? '2px solid var(--border)' : 'none',
                      paddingTop: '2px', paddingBottom: '2px',
                    }}>
                      {h}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* History sidebar */}
        {result && history.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div className="label" style={{ marginBottom: '4px' }}>Recent Analyses</div>
            {history.map((h, i) => (
              <div
                key={i}
                className="card"
                style={{ padding: '12px', cursor: 'pointer', fontSize: '12px' }}
                onClick={() => setResult(h)}
              >
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', marginBottom: '4px' }}>
                  {new Date(h.analyzedAt).toLocaleTimeString()}
                </div>
                <div style={{ fontWeight: 600, marginBottom: '2px' }} className="truncate">{h.query}</div>
                <div style={{ color: 'var(--text-2)', fontSize: '11px' }} className="truncate">{h.url}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
