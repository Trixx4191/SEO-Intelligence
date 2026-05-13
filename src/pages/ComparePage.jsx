// ============================================================
//  TOPIC COMPARISON PAGE — Side-by-side SEO battle
// ============================================================
import { useState } from 'react'
import { compareTopics } from '../utils/api'
import { useSearch } from '../hooks/useSearch'
import { useUIStore } from '../store'

export default function ComparePage() {
  const [topicA, setTopicA] = useState('')
  const [topicB, setTopicB] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult]   = useState(null)
  const [error, setError]     = useState(null)
  const { runSearch }         = useSearch()
  const { setPanel }          = useUIStore()

  async function compare() {
    if (!topicA.trim() || !topicB.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const data = await compareTopics(topicA.trim(), topicB.trim())
      if (!data) throw new Error('Comparison failed')
      setResult(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const trendColor  = { rising: 'var(--rising)', stable: 'var(--info)', declining: 'var(--fading)' }
  const volColor    = { high: 'var(--rising)', medium: 'var(--warn)', low: 'var(--fading)' }
  const compColor   = { low: 'var(--rising)', medium: 'var(--warn)', high: 'var(--fading)' }
  const timeColor   = { weeks: 'var(--rising)', months: 'var(--warn)', years: 'var(--fading)' }

  function TopicColumn({ label, data, topic }) {
    if (!data) return null
    const isWinner = result?.winner === label || result?.winner === 'tie'
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Header */}
        <div style={{
          padding: '20px',
          border: `2px solid ${isWinner && result?.winner !== 'tie' ? 'var(--accent)' : 'var(--border)'}`,
          background: isWinner && result?.winner !== 'tie' ? 'var(--accent-dim)' : 'var(--bg-2)',
          textAlign: 'center',
        }}>
          <div className="label" style={{ marginBottom: '6px' }}>TOPIC {label}</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', lineHeight: 1.2 }}>{topic}</div>
          {result?.winner === label && (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--accent)', marginTop: '8px' }}>
              ◈ WINNER
            </div>
          )}
        </div>

        {/* Metrics */}
        {[
          { label: 'Search Volume',  value: data.estimatedVolume, color: volColor[data.estimatedVolume] },
          { label: 'Competition',    value: data.competition,     color: compColor[data.competition] },
          { label: 'Trend',          value: data.trend,           color: trendColor[data.trend] },
          { label: 'Time to Rank',   value: data.timeToRank,      color: timeColor[data.timeToRank] },
        ].map(({ label, value, color }) => (
          <div key={label} className="card" style={{ padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="label">{label}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: color || 'var(--text)', textTransform: 'uppercase' }}>
              {value || '—'}
            </span>
          </div>
        ))}

        {/* Best content type */}
        <div className="card" style={{ padding: '16px' }}>
          <div className="label" style={{ marginBottom: '6px' }}>Best Content Format</div>
          <div style={{ fontSize: '13px' }}>{data.bestContentType}</div>
        </div>

        {/* Target audience */}
        <div className="card" style={{ padding: '16px' }}>
          <div className="label" style={{ marginBottom: '6px' }}>Target Audience</div>
          <div style={{ fontSize: '13px' }}>{data.targetAudience}</div>
        </div>

        {/* Research button */}
        <button
          onClick={() => { runSearch(topic); setPanel('search') }}
          className="primary"
          style={{ padding: '12px', fontSize: '11px' }}
        >
          DEEP RESEARCH THIS TOPIC →
        </button>
      </div>
    )
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '20px 24px', borderBottom: '2px solid var(--border)' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px', marginBottom: '16px' }}>
          TOPIC COMPARISON
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr auto', gap: '8px', alignItems: 'flex-end' }}>
          <div>
            <div className="label" style={{ marginBottom: '4px' }}>Topic A</div>
            <input value={topicA} onChange={e => setTopicA(e.target.value)}
              placeholder="first topic or keyword..."
              onKeyDown={e => e.key === 'Enter' && compare()}
              style={{ fontSize: '14px' }} />
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', color: 'var(--text-3)', paddingBottom: '8px', textAlign: 'center', paddingLeft: '8px', paddingRight: '8px' }}>
            VS
          </div>
          <div>
            <div className="label" style={{ marginBottom: '4px' }}>Topic B</div>
            <input value={topicB} onChange={e => setTopicB(e.target.value)}
              placeholder="second topic or keyword..."
              onKeyDown={e => e.key === 'Enter' && compare()}
              style={{ fontSize: '14px' }} />
          </div>
          <button
            onClick={compare}
            disabled={loading || !topicA.trim() || !topicB.trim()}
            className="primary"
            style={{ padding: '10px 24px', fontSize: '11px' }}
          >
            {loading ? 'COMPARING...' : 'COMPARE'}
          </button>
        </div>
        {loading && <div className="loading-bar" style={{ marginTop: '12px' }} />}
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
        {error && (
          <div style={{ border: '2px solid var(--danger)', padding: '16px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--danger)', marginBottom: '16px' }}>
            ✗ {error}
          </div>
        )}

        {!result && !loading && (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.4, flexDirection: 'column', gap: '16px' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '64px', color: 'var(--accent)' }}>⚡</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)', textAlign: 'center', lineHeight: 2 }}>
              ENTER TWO TOPICS TO BATTLE-TEST THEM<br/>
              VOLUME · COMPETITION · TREND · TIME TO RANK
            </div>
          </div>
        )}

        {result && (
          <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Winner banner */}
            <div style={{
              padding: '20px 24px',
              border: '2px solid var(--accent)',
              background: 'var(--accent-dim)',
            }}>
              <div className="label" style={{ marginBottom: '8px' }}>
                {result.winner === 'tie' ? 'VERDICT — TIE' : `VERDICT — TOPIC ${result.winner} WINS`}
              </div>
              <div style={{ fontSize: '14px', lineHeight: 1.6 }}>{result.recommendation}</div>
            </div>

            {/* Side by side */}
            <div style={{ display: 'flex', gap: '24px' }}>
              <TopicColumn label="A" data={result.topicA} topic={topicA} />

              {/* Overlap column */}
              {result.overlap?.length > 0 && (
                <div style={{ width: '200px', flexShrink: 0 }}>
                  <div className="label" style={{ marginBottom: '12px', textAlign: 'center' }}>OVERLAP</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {result.overlap.map((o, i) => (
                      <div key={i} style={{
                        padding: '8px 12px', border: '1px solid var(--border)',
                        fontFamily: 'var(--font-mono)', fontSize: '11px',
                        textAlign: 'center', color: 'var(--text-2)',
                        background: 'var(--bg-2)',
                      }}>{o}</div>
                    ))}
                  </div>
                </div>
              )}

              <TopicColumn label="B" data={result.topicB} topic={topicB} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
