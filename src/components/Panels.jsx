// ============================================================
//  SEO INTELLIGENCE — ALL PANEL COMPONENTS
// ============================================================
import { useState } from 'react'
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts'
import { useSearchStore, useVaultStore } from '../store'
import { exportPDF, downloadFile, toMarkdown, toJSON, toCSV, writeToObsidian } from '../utils/export'

// ── ANALYSIS PANEL ───────────────────────────────────────────
export function AnalysisPanel({ analysis }) {
  if (!analysis) return null
  const { summary, momentumScore, trendClass, contentGaps, dominantAngles, intentMap, keyInsight } = analysis

  const trendColor = {
    rising:    'var(--rising)',
    peaking:   'var(--peaking)',
    fading:    'var(--fading)',
    evergreen: 'var(--evergreen)',
  }[trendClass] || 'var(--text-2)'

  const intentData = intentMap ? [
    { intent: 'INFO',  value: intentMap.informational || 0 },
    { intent: 'COMM',  value: intentMap.commercial    || 0 },
    { intent: 'NAV',   value: intentMap.navigational  || 0 },
    { intent: 'TRANS', value: intentMap.transactional || 0 },
  ] : []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {keyInsight && (
        <div style={{ border: '2px solid var(--accent)', padding: '16px 20px', background: 'var(--accent-dim)' }}>
          <div className="label" style={{ marginBottom: '6px' }}>Key Insight</div>
          <div style={{ fontSize: '15px', fontWeight: 500 }}>{keyInsight}</div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div className="card" style={{ padding: '20px' }}>
          <div className="label" style={{ marginBottom: '12px' }}>Trend Momentum</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '12px' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '64px', color: trendColor, lineHeight: 1 }}>
              {momentumScore}
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', marginBottom: '4px' }}>OUT OF 100</div>
              <span className={`tag ${trendClass}`}>{(trendClass || '').toUpperCase()}</span>
            </div>
          </div>
          <div style={{ height: '4px', background: 'var(--bg-3)' }}>
            <div style={{ height: '100%', width: `${momentumScore || 0}%`, background: trendColor, transition: 'width 0.5s ease' }} />
          </div>
        </div>

        {intentData.length > 0 && (
          <div className="card" style={{ padding: '20px' }}>
            <div className="label" style={{ marginBottom: '12px' }}>Search Intent Mix</div>
            <ResponsiveContainer width="100%" height={140}>
              <RadarChart data={intentData}>
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis dataKey="intent" tick={{ fill: 'var(--text-2)', fontSize: 10, fontFamily: 'Space Mono' }} />
                <Radar dataKey="value" fill="var(--accent)" fillOpacity={0.2} stroke="var(--accent)" strokeWidth={1.5} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="card" style={{ padding: '20px' }}>
        <div className="label" style={{ marginBottom: '8px' }}>Landscape Overview</div>
        <div style={{ fontSize: '14px', lineHeight: 1.7, color: 'var(--text-2)' }}>{summary}</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {contentGaps?.length > 0 && (
          <div className="card" style={{ padding: '20px' }}>
            <div className="label" style={{ marginBottom: '12px' }}>Content Gaps Detected</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {contentGaps.map((g, i) => (
                <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontSize: '10px', paddingTop: '2px' }}>◈</span>
                  <span style={{ fontSize: '13px', lineHeight: 1.4 }}>{g}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {dominantAngles?.length > 0 && (
          <div className="card" style={{ padding: '20px' }}>
            <div className="label" style={{ marginBottom: '12px' }}>Dominant Angles</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {dominantAngles.map((a, i) => (
                <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                  <span style={{ color: 'var(--warn)', fontFamily: 'var(--font-mono)', fontSize: '10px', paddingTop: '2px' }}>◧</span>
                  <span style={{ fontSize: '13px', lineHeight: 1.4 }}>{a}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── KEYWORDS PANEL ───────────────────────────────────────────
export function KeywordsPanel({ keywords }) {
  if (!keywords) return null

  const intentColor = {
    informational: 'var(--info)',
    commercial:    'var(--warn)',
    navigational:  'var(--accent)',
    transactional: 'var(--rising)',
  }
  const diffColor = { low: 'var(--rising)', medium: 'var(--warn)', high: 'var(--fading)' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {keywords.clusters?.map((cluster, ci) => (
        <div key={ci} className="card" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div className="label">{cluster.intent}</div>
            <div style={{ height: '1px', flex: 1, background: intentColor[cluster.intent] || 'var(--border)', opacity: 0.4 }} />
            <div style={{ width: '8px', height: '8px', background: intentColor[cluster.intent] || 'var(--border)' }} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {cluster.keywords?.map((kw, ki) => (
              <div key={ki} style={{
                border: '1px solid var(--border)', padding: '6px 12px',
                display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg)',
              }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>{kw.kw}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: diffColor[kw.difficulty] || 'var(--text-3)' }}>{kw.difficulty}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)' }}>{kw.type}</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      {keywords.questions?.length > 0 && (
        <div className="card" style={{ padding: '20px' }}>
          <div className="label" style={{ marginBottom: '16px' }}>Questions People Ask</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {keywords.questions.map((q, i) => (
              <div key={i} style={{ padding: '10px 14px', border: '1px solid var(--border)', fontSize: '13px', display: 'flex', gap: '12px', alignItems: 'center' }}>
                <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)', fontSize: '10px' }}>?</span>
                {q}
              </div>
            ))}
          </div>
        </div>
      )}

      {keywords.relatedEntities?.length > 0 && (
        <div className="card" style={{ padding: '20px' }}>
          <div className="label" style={{ marginBottom: '12px' }}>Related Entities</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {keywords.relatedEntities.map((e, i) => (
              <span key={i} style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '4px 10px', border: '1px solid var(--accent)', color: 'var(--accent)' }}>{e}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── GAPS PANEL ───────────────────────────────────────────────
export function GapsPanel({ gaps }) {
  if (!gaps) return null
  const oppColor = { high: 'var(--rising)', medium: 'var(--warn)', low: 'var(--fading)' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {gaps.recommendation && (
        <div style={{ border: '2px solid var(--accent)', padding: '20px', background: 'var(--accent-dim)' }}>
          <div className="label" style={{ marginBottom: '8px' }}>Top Recommendation</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', lineHeight: 1.2 }}>{gaps.recommendation}</div>
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {gaps.gaps?.map((g, i) => (
          <div key={i} className="card" style={{ padding: '20px', borderLeft: `4px solid ${oppColor[g.opportunity] || 'var(--border)'}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', flex: 1 }}>{g.angle}</div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: oppColor[g.opportunity], border: `1px solid ${oppColor[g.opportunity]}`, padding: '2px 8px' }}>
                {(g.opportunity || '').toUpperCase()} OPP
              </span>
            </div>
            <div style={{ fontSize: '13px', color: 'var(--text-2)', lineHeight: 1.5 }}>{g.rationale}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── EXPORT BAR ───────────────────────────────────────────────
export function ExportBar() {
  const { query } = useSearchStore()
  const { searches, obsidianPath } = useVaultStore()
  const [busy, setBusy] = useState(null)
  const session = searches[0]

  async function handleExport(fmt) {
    if (!session) return
    setBusy(fmt)
    try {
      const slug = (session.query || 'research').replace(/\s+/g, '-').slice(0, 40)
      if      (fmt === 'pdf')      await exportPDF(session)
      else if (fmt === 'md')       downloadFile(toMarkdown(session), `${slug}.md`, 'text/markdown')
      else if (fmt === 'json')     downloadFile(toJSON(session), `${slug}.json`, 'application/json')
      else if (fmt === 'csv')      downloadFile(toCSV(session.results || []), `${slug}.csv`, 'text/csv')
      else if (fmt === 'obsidian') {
        const p = await writeToObsidian(session, obsidianPath)
        alert('Saved to Obsidian:\n' + p)
      }
    } catch (err) {
      alert('Export error: ' + err.message)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div style={{ display: 'flex', gap: '4px' }}>
      {[['pdf','↓ PDF'],['md','↓ MD'],['json','↓ JSON'],['csv','↓ CSV'],['obsidian','◫ OBS']].map(([id, label]) => (
        <button key={id} onClick={() => handleExport(id)} disabled={!session || busy === id}
          style={{ padding: '6px 10px', fontSize: '9px', border: '1px solid var(--border)' }}
          title={`Export as ${id.toUpperCase()}`}>
          {busy === id ? '...' : label}
        </button>
      ))}
    </div>
  )
}

// ── FILTER BAR ───────────────────────────────────────────────
export function FilterBar() {
  const { filters, setFilters } = useVaultStore()
  const [wl, setWl] = useState(filters.whitelist?.join(', ') || '')
  const [bl, setBl] = useState(filters.blacklist?.join(', ') || '')

  function apply() {
    setFilters({
      ...filters,
      whitelist: wl.split(',').map(s => s.trim()).filter(Boolean),
      blacklist: bl.split(',').map(s => s.trim()).filter(Boolean),
    })
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto auto', gap: '8px', marginBottom: '12px', padding: '12px', border: '1px solid var(--border)', background: 'var(--bg-2)' }}>
      <div>
        <div className="label" style={{ marginBottom: '4px' }}>Whitelist domains</div>
        <input value={wl} onChange={e => setWl(e.target.value)} placeholder="reddit.com, medium.com" style={{ fontSize: '12px', padding: '6px 10px' }} />
      </div>
      <div>
        <div className="label" style={{ marginBottom: '4px' }}>Blacklist domains</div>
        <input value={bl} onChange={e => setBl(e.target.value)} placeholder="pinterest.com, quora.com" style={{ fontSize: '12px', padding: '6px 10px' }} />
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end' }}>
        <button onClick={apply} className="primary" style={{ padding: '6px 14px', fontSize: '10px' }}>APPLY</button>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end' }}>
        <button onClick={() => { setWl(''); setBl(''); setFilters({ whitelist: [], blacklist: [], dateRange: '', types: [] }) }}
          style={{ padding: '6px 14px', fontSize: '10px' }}>CLEAR</button>
      </div>
    </div>
  )
}
