// ============================================================
//  PASSIVE MONITOR PAGE — velocity tracking + alerts
// ============================================================
import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { useVaultStore } from '../store'
import { checkTopicVelocity } from '../utils/api'

const SIGNAL_COLOR = {
  spiking:   'var(--rising)',
  rising:    'var(--accent)',
  stable:    'var(--info)',
  declining: 'var(--warn)',
  dead:      'var(--fading)',
}

const SIGNAL_ICON = {
  spiking:   '🔺',
  rising:    '↑',
  stable:    '→',
  declining: '↓',
  dead:      '✕',
}

export default function MonitorPage() {
  const { watchlist, addToWatchlist, removeFromWatchlist } = useVaultStore()
  const [newTopic, setNewTopic]   = useState('')
  const [checking, setChecking]   = useState({})
  const [velocities, setVelocities] = useState({})  // topic -> { score, signal, reason, history[] }
  const [checkAll, setCheckAll]   = useState(false)

  async function checkTopic(topic) {
    setChecking(c => ({ ...c, [topic]: true }))
    try {
      const prev = velocities[topic]?.score
      const result = await checkTopicVelocity(topic, prev)
      setVelocities(v => ({
        ...v,
        [topic]: {
          score:   result.momentumScore,
          signal:  result.velocitySignal,
          reason:  result.reason,
          delta:   result.delta,
          checkedAt: result.checkedAt,
          history: [
            ...(v[topic]?.history || []),
            { time: new Date().toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }), score: result.momentumScore }
          ].slice(-12), // keep last 12 checks
        }
      }))
    } finally {
      setChecking(c => ({ ...c, [topic]: false }))
    }
  }

  async function checkAllTopics() {
    setCheckAll(true)
    for (const w of watchlist) {
      await checkTopic(w.topic)
    }
    setCheckAll(false)
  }

  function addTopic() {
    if (newTopic.trim()) {
      addToWatchlist(newTopic.trim())
      setNewTopic('')
    }
  }

  // Sort by signal urgency
  const sorted = [...watchlist].sort((a, b) => {
    const order = { spiking: 0, rising: 1, stable: 2, declining: 3, dead: 4 }
    const sa = order[velocities[a.topic]?.signal] ?? 5
    const sb = order[velocities[b.topic]?.signal] ?? 5
    return sa - sb
  })

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '20px 24px', borderBottom: '2px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px' }}>PASSIVE MONITOR</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)' }}>
            {watchlist.length} TOPICS TRACKED
          </div>
          {watchlist.length > 0 && (
            <button
              onClick={checkAllTopics}
              disabled={checkAll}
              className="primary"
              style={{ padding: '8px 20px', fontSize: '10px', marginLeft: 'auto' }}
            >
              {checkAll ? 'CHECKING ALL...' : '◎ CHECK ALL NOW'}
            </button>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            value={newTopic}
            onChange={e => setNewTopic(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addTopic()}
            placeholder="add topic to monitor..."
            style={{ fontSize: '13px', flex: 1 }}
          />
          <button onClick={addTopic} className="primary" style={{ padding: '10px 20px', fontSize: '10px' }}>
            + ADD TOPIC
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
        {watchlist.length === 0 ? (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.4, flexDirection: 'column', gap: '16px' }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '64px', color: 'var(--accent)' }}>◎</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)', textAlign: 'center', lineHeight: 2 }}>
              ADD TOPICS TO MONITOR THEIR MOMENTUM OVER TIME<br />
              CHECK MANUALLY OR AUTOMATE WITH A SCHEDULE<br />
              SPIKES GET FLAGGED — FIRST MOVER ADVANTAGE
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {sorted.map(w => {
              const vel  = velocities[w.topic]
              const busy = checking[w.topic]
              const signal = vel?.signal || 'unknown'
              const color  = SIGNAL_COLOR[signal] || 'var(--text-3)'

              return (
                <div key={w.topic} className="card fade-in" style={{
                  padding: '0',
                  borderLeft: `4px solid ${color}`,
                  overflow: 'hidden',
                }}>
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center', padding: '16px 20px' }}>
                    {/* Signal icon */}
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '28px', color, minWidth: '36px', textAlign: 'center' }}>
                      {vel ? (SIGNAL_ICON[signal] || '?') : '◎'}
                    </div>

                    {/* Topic info */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '15px', marginBottom: '4px' }}>{w.topic}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', display: 'flex', gap: '12px' }}>
                        {vel ? (
                          <>
                            <span style={{ color }}>
                              {signal.toUpperCase()}
                            </span>
                            {vel.delta !== 0 && (
                              <span style={{ color: vel.delta > 0 ? 'var(--rising)' : 'var(--fading)' }}>
                                {vel.delta > 0 ? '+' : ''}{vel.delta} pts
                              </span>
                            )}
                            <span>checked {new Date(vel.checkedAt).toLocaleTimeString()}</span>
                          </>
                        ) : (
                          <span>not checked yet</span>
                        )}
                      </div>
                      {vel?.reason && (
                        <div style={{ fontSize: '12px', color: 'var(--text-2)', marginTop: '6px', fontStyle: 'italic' }}>
                          {vel.reason}
                        </div>
                      )}
                    </div>

                    {/* Score gauge */}
                    {vel && (
                      <div style={{ textAlign: 'center', minWidth: '60px' }}>
                        <div style={{ fontFamily: 'var(--font-display)', fontSize: '36px', color, lineHeight: 1 }}>
                          {vel.score}
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)' }}>SCORE</div>
                      </div>
                    )}

                    {/* Sparkline */}
                    {vel?.history?.length > 1 && (
                      <div style={{ width: '120px', height: '40px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={vel.history}>
                            <Line type="monotone" dataKey="score" stroke={color} strokeWidth={2} dot={false} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                      <button
                        onClick={() => checkTopic(w.topic)}
                        disabled={busy || checkAll}
                        style={{ padding: '6px 12px', fontSize: '9px' }}
                      >
                        {busy ? '...' : '⟳ CHECK'}
                      </button>
                      <button
                        className="danger"
                        onClick={() => removeFromWatchlist(w.topic)}
                        style={{ padding: '6px 10px', fontSize: '9px' }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* Score bar */}
                  {vel && (
                    <div style={{ height: '3px', background: 'var(--bg-3)' }}>
                      <div style={{ height: '100%', width: `${vel.score}%`, background: color, transition: 'width 0.5s ease' }} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
