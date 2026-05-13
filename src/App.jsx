import { useUIStore } from './store'
import SearchPage    from './pages/SearchPage'
import VaultPage     from './pages/VaultPage'
import TrendsPage    from './pages/TrendsPage'
import WatchlistPage from './pages/WatchlistPage'
import SettingsPage  from './pages/SettingsPage'
import './styles/global.css'

const NAV = [
  { id: 'search',    label: 'SEARCH',    icon: '⌕' },
  { id: 'vault',     label: 'VAULT',     icon: '◫' },
  { id: 'trends',    label: 'TRENDS',    icon: '◈' },
  { id: 'watchlist', label: 'WATCHLIST', icon: '◎' },
  { id: 'settings',  label: 'SETTINGS',  icon: '◧' },
]

export default function App() {
  const { activePanel, setPanel } = useUIStore()

  const Page = {
    search:    SearchPage,
    vault:     VaultPage,
    trends:    TrendsPage,
    watchlist: WatchlistPage,
    settings:  SettingsPage,
  }[activePanel] || SearchPage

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
        <div style={{
          padding: '20px 16px 16px',
          borderBottom: '2px solid var(--border)',
        }}>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontSize: '22px',
            lineHeight: 1,
            color: 'var(--accent)',
            letterSpacing: '0.05em',
          }}>SEO</div>
          <div style={{
            fontFamily: 'var(--font-display)',
            fontSize: '22px',
            lineHeight: 1,
            color: 'var(--text)',
            letterSpacing: '0.05em',
          }}>INTEL</div>
          <div style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '9px',
            color: 'var(--text-3)',
            marginTop: '6px',
            letterSpacing: '0.2em',
          }}>v0.1.0 — PERSONAL</div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '8px 0' }}>
          {NAV.map(item => {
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
                  padding: '12px 16px',
                  background: active ? 'var(--bg-2)' : 'transparent',
                  border: 'none',
                  borderLeft: active ? '3px solid var(--accent)' : '3px solid transparent',
                  color: active ? 'var(--accent)' : 'var(--text-2)',
                  fontSize: '11px',
                  letterSpacing: '0.12em',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-mono)',
                  textTransform: 'uppercase',
                  transition: 'all 0.1s',
                }}
              >
                <span style={{ fontSize: '16px', lineHeight: 1 }}>{item.icon}</span>
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Status footer */}
        <div style={{
          padding: '12px 16px',
          borderTop: '1px solid var(--border)',
          fontFamily: 'var(--font-mono)',
          fontSize: '9px',
          color: 'var(--text-3)',
          lineHeight: 1.6,
        }}>
          <div style={{ color: 'var(--rising)', marginBottom: '2px' }}>● SYSTEM READY</div>
          <div>CLAUDE HAIKU + SONNET</div>
          <div>SERPER · REDDIT · YT</div>
        </div>
      </aside>

      {/* ── Main Content ── */}
      <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <Page />
      </main>
    </div>
  )
}
