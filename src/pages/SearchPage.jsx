import { useState } from 'react'
import { useSearchStore, useUIStore, useVaultStore } from '../store'
import { useSearch } from '../hooks/useSearch'
import ResultCard   from '../components/ResultCard'
import AnalysisPanel from '../components/AnalysisPanel'
import KeywordsPanel from '../components/KeywordsPanel'
import GapsPanel     from '../components/GapsPanel'
import ExportBar     from '../components/ExportBar'
import FilterBar     from '../components/FilterBar'

const TABS = [
  { id: 'results',  label: 'RESULTS'  },
  { id: 'analysis', label: 'ANALYSIS' },
  { id: 'keywords', label: 'KEYWORDS' },
  { id: 'gaps',     label: 'GAPS'     },
]

export default function SearchPage() {
  const { query, setQuery, isSearching, progress, results, analysis, keywords, gaps, error } = useSearchStore()
  const { activeTab, setTab } = useUIStore()
  const { watchlist, addToWatchlist } = useVaultStore()
  const { runSearch } = useSearch()
  const [localQuery, setLocalQuery] = useState(query)
  const [showFilters, setShowFilters] = useState(false)

  function handleSubmit(e) {
    e?.preventDefault()
    if (localQuery.trim()) {
      setQuery(localQuery)
      runSearch(localQuery)
    }
  }

  const isWatching = watchlist.some(w => w.topic === localQuery)
  const resultCount = results?.results?.length || 0

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>

      {/* ── Search Header ── */}
      <div style={{
        padding: '20px 24px 0',
        borderBottom: '2px solid var(--border)',
        background: 'var(--bg)',
      }}>
        {/* Big query input */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <span style={{
              position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)',
              fontFamily: 'var(--font-display)', fontSize: '28px', color: 'var(--accent)',
              lineHeight: 1, pointerEvents: 'none',
            }}>⌕</span>
            <input
              value={localQuery}
              onChange={e => setLocalQuery(e.target.value)}
              placeholder="enter keyword · phrase · name · statement..."
              style={{
                fontSize: '16px',
                padding: '14px 14px 14px 48px',
                border: '2px solid var(--border)',
                fontFamily: 'var(--font-body)',
                background: 'var(--bg-2)',
                letterSpacing: '0.01em',
              }}
              disabled={isSearching}
              autoFocus
            />
          </div>
          <button
            type="submit"
            className="primary"
            disabled={isSearching || !localQuery.trim()}
            style={{ padding: '14px 28px', fontSize: '13px', whiteSpace: 'nowrap' }}
          >
            {isSearching ? 'CRAWLING...' : 'DEEP SEARCH'}
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(f => !f)}
            style={{ padding: '14px 16px', fontSize: '11px' }}
            title="Filters"
          >
            ◧ FILTER
          </button>
          {results && localQuery && (
            <button
              type="button"
              onClick={() => addToWatchlist(localQuery)}
              disabled={isWatching}
              style={{ padding: '14px 16px', fontSize: '11px', color: isWatching ? 'var(--accent)' : undefined }}
              title={isWatching ? 'Already watching' : 'Add to watchlist'}
            >
              {isWatching ? '◎ WATCHING' : '◎ WATCH'}
            </button>
          )}
        </form>

        {/* Filter panel */}
        {showFilters && <FilterBar />}

        {/* Loading bar */}
        {isSearching && (
          <div>
            <div className="loading-bar" style={{ marginBottom: '4px' }} />
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-2)', paddingBottom: '8px' }}>
              {progress || 'Initializing deep crawl...'}
            </div>
          </div>
        )}

        {/* Tabs (only when we have results) */}
        {results && (
          <div style={{ display: 'flex', gap: 0, marginBottom: '-2px' }}>
            {TABS.map(tab => {
              const active = activeTab === tab.id
              const hasData = tab.id === 'results' ? resultCount > 0
                : tab.id === 'analysis' ? !!analysis
                : tab.id === 'keywords' ? !!keywords
                : !!gaps
              return (
                <button
                  key={tab.id}
                  onClick={() => setTab(tab.id)}
                  style={{
                    padding: '10px 20px',
                    border: 'none',
                    borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
                    background: 'transparent',
                    color: active ? 'var(--accent)' : hasData ? 'var(--text-2)' : 'var(--text-3)',
                    fontSize: '11px',
                    letterSpacing: '0.12em',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  {tab.label}
                  {tab.id === 'results' && resultCount > 0 && (
                    <span style={{ marginLeft: '6px', color: 'var(--text-3)' }}>{resultCount}</span>
                  )}
                </button>
              )
            })}

            {/* Export bar right-aligned */}
            {results && (
              <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
                <ExportBar />
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Content Area ── */}
      <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>

        {/* Error */}
        {error && (
          <div style={{
            border: '2px solid var(--danger)', padding: '16px',
            fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--danger)',
            marginBottom: '16px',
          }}>
            ✗ {error}
          </div>
        )}

        {/* Empty state */}
        {!results && !isSearching && (
          <EmptyState />
        )}

        {/* Results */}
        {results && activeTab === 'results' && (
          <div className="fade-in">
            {/* Related queries */}
            {results.related?.relatedSearches?.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <div className="label" style={{ marginBottom: '8px' }}>Related Searches</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {results.related.relatedSearches.slice(0, 8).map((r, i) => (
                    <button
                      key={i}
                      onClick={() => { setLocalQuery(r.query); setQuery(r.query); runSearch(r.query) }}
                      style={{ fontSize: '11px', padding: '4px 10px' }}
                    >
                      {r.query}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Result cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {results.results.map((r, i) => (
                <ResultCard key={i} result={r} index={i} />
              ))}
            </div>
          </div>
        )}

        {/* Analysis */}
        {results && activeTab === 'analysis' && (
          <div className="fade-in">
            {analysis ? <AnalysisPanel analysis={analysis} query={results.query} /> : (
              <Loading label="Running deep analysis..." />
            )}
          </div>
        )}

        {/* Keywords */}
        {results && activeTab === 'keywords' && (
          <div className="fade-in">
            {keywords ? <KeywordsPanel keywords={keywords} /> : (
              <Loading label="Generating keyword cluster..." />
            )}
          </div>
        )}

        {/* Gaps */}
        {results && activeTab === 'gaps' && (
          <div className="fade-in">
            {gaps ? <GapsPanel gaps={gaps} /> : (
              <Loading label="Detecting content gaps..." />
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div style={{
      height: '100%', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: '24px',
      opacity: 0.5,
    }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '80px', color: 'var(--accent)', lineHeight: 1 }}>⌕</div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', marginBottom: '8px' }}>
          DEEP SEO INTELLIGENCE
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)', lineHeight: 1.8 }}>
          TYPE A KEYWORD · PHRASE · NAME · STATEMENT<br />
          CRAWLS 50+ SOURCES · AI ANALYSIS · TREND DETECTION
        </div>
      </div>
    </div>
  )
}

function Loading({ label }) {
  return (
    <div style={{ padding: '48px', textAlign: 'center' }}>
      <div className="loading-bar" style={{ maxWidth: '300px', margin: '0 auto 16px' }} />
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)' }}>{label}</div>
    </div>
  )
}
