import { useUIStore } from './store'
import SearchPage    from './pages/SearchPage'
import VaultPage     from './pages/VaultPage'
import TrendsPage    from './pages/TrendsPage'
import WatchlistPage from './pages/WatchlistPage'
import SettingsPage  from './pages/SettingsPage'
import CompetitorPage from './pages/CompetitorPage'
import ComparePage   from './pages/ComparePage'
import MonitorPage   from './pages/MonitorPage'
import GlobePage     from './pages/GlobePage'
import './styles/global.css'

const NAV = [
  { id: 'search',     label: 'SEARCH',     icon: '⌕',  group: 'main' },
  { id: 'vault',      label: 'VAULT',      icon: '◫',  group: 'main' },
  { id: 'trends',     label: 'TRENDS',     icon: '◈',  group: 'main' },
  { id: 'globe',      label: 'GLOBE',      icon: '◉',  group: 'intel' },
  { id: 'monitor',    label: 'MONITOR',    icon: '◎',  group: 'intel' },
  { id: 'competitor', label: 'COMPETITOR', icon: '◧',  group: 'intel' },
  { id: 'compare',    label: 'COMPARE',    icon: '⚡', group: 'intel' },
  { id: 'settings',   label: 'SETTINGS',   icon: '⚙',  group: 'system' },
]

export default function App() {
  const { activePanel, setPanel } = useUIStore()

  const Page = {
    search:     SearchPage,
    vault:      VaultPage,
    trends:     TrendsPage,
    globe:      GlobePage,
    monitor:    MonitorPage,
    competitor: CompetitorPage,
    compare:    ComparePage,
    settings:   SettingsPage,
  }[activePanel] || SearchPage

  const groups = [
    { key: 'main',   label: 'RESEARCH',     items: NAV.filter(n => n.group === 'main') },
    { key: 'intel',  label: 'INTELLIGENCE', items: NAV.filter(n => n.group === 'intel') },
    { key: 'system', label: 'SYSTEM',       items: NAV.filter(n => n.group === 'system') },
  ]

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* ── Sidebar ── */}
      <aside style={{
        width: '200px',
        minWidth: '200px',
        borderRight: '2px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg)',
        zIndex: 10,
      }}>
        {/* Logo */}
        <div style={{ padding: '20px 16px 16px', borderBottom: '2px solid var(--border)' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', lineHeight: 1, color: 'var(--accent)', letterSpacing: '0.05em' }}>SEO</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', lineHeight: 1, color: 'var(--text)', letterSpacing: '0.05em' }}>INTEL</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', marginTop: '6px', letterSpacing: '0.2em' }}>v0.2.0 — PHASE 2</div>
        </div>

        {/* Nav groups */}
        <nav style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
          {groups.map(group => (
            <div key={group.key}>
              <div style={{
                fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.2em',
                color: 'var(--text-3)', padding: '12px 16px 4px',
              }}>
                {group.label}
              </div>
              {group.items.map(item => {
                const active = activePanel === item.id
                return (
                  <button
                    key={item.id}
                    onClick={() => setPanel(item.id)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '10px 16px',
                      background: active ? 'var(--bg-2)' : 'transparent',
                      border: 'none',
                      borderLeft: active ? '3px solid var(--accent)' : '3px solid transparent',
                      color: active ? 'var(--accent)' : 'var(--text-2)',
                      fontSize: '11px',
                      letterSpacing: '0.1em',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontFamily: 'var(--font-mono)',
                      textTransform: 'uppercase',
                      transition: 'all 0.1s',
                    }}
                  >
                    <span style={{ fontSize: '14px', lineHeight: 1 }}>{item.icon}</span>
                    {item.label}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Status footer */}
        <div style={{
          padding: '12px 16px',
          borderTop: '1px solid var(--border)',
          fontFamily: 'var(--font-mono)',
          fontSize: '9px',
          color: 'var(--text-3)',
          lineHeight: 1.8,
        }}>
          <div style={{ color: 'var(--rising)', marginBottom: '2px' }}>● SYSTEM READY</div>
          <div>CLAUDE HAIKU + SONNET</div>
          <div>SERPER · REDDIT · YT</div>
          <div style={{ color: 'var(--accent)', marginTop: '2px' }}>+ DATAFORSEO · SERPAPI</div>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <Page />
      </main>
    </div>
  )
}
