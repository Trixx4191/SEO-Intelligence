// ============================================================
//  SEO INTELLIGENCE — GLOBAL STATE (Zustand)
// ============================================================
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

// ── Search Store ────────────────────────────────────────────
export const useSearchStore = create((set, get) => ({
  // Current search
  query:       '',
  isSearching: false,
  progress:    '',
  results:     null,
  analysis:    null,
  keywords:    null,
  gaps:        null,
  error:       null,

  setQuery:       q    => set({ query: q }),
  setSearching:   val  => set({ isSearching: val }),
  setProgress:    msg  => set({ progress: msg }),
  setResults:     r    => set({ results: r }),
  setAnalysis:    a    => set({ analysis: a }),
  setKeywords:    k    => set({ keywords: k }),
  setGaps:        g    => set({ gaps: g }),
  setError:       e    => set({ error: e }),
  clearSearch:    ()   => set({ results: null, analysis: null, keywords: null, gaps: null, error: null }),
}))

// ── Vault Store (persisted to localStorage) ─────────────────
export const useVaultStore = create(
  persist(
    (set, get) => ({
      searches:     [],    // saved research sessions
      watchlist:    [],    // passive monitor topics
      filters:      {      // domain filter settings
        whitelist: [],
        blacklist: [],
        dateRange: '',
        types: [],
      },
      obsidianPath: import.meta.env.VITE_OBSIDIAN_VAULT_PATH || '',

      // Save a completed research session
      saveSearch: (session) => {
        const searches = get().searches
        const newSearch = {
          id:        Date.now().toString(),
          savedAt:   new Date().toISOString(),
          ...session,
        }
        set({ searches: [newSearch, ...searches].slice(0, 200) }) // keep last 200
        return newSearch.id
      },

      // Delete one search by id
      deleteSearch: (id) => set(s => ({
        searches: s.searches.filter(x => x.id !== id)
      })),

      // Clear all history
      clearAll: () => set({ searches: [] }),

      // Watchlist management
      addToWatchlist: (topic) => {
        const existing = get().watchlist
        if (existing.find(w => w.topic === topic)) return
        set({ watchlist: [...existing, { topic, addedAt: new Date().toISOString(), lastChecked: null }] })
      },
      removeFromWatchlist: (topic) => set(s => ({
        watchlist: s.watchlist.filter(w => w.topic !== topic)
      })),

      // Filters
      setFilters: (filters) => set({ filters }),
      setObsidianPath: (path) => set({ obsidianPath: path }),
    }),
    {
      name: 'seo-intelligence-vault',
    }
  )
)

// ── UI Store ─────────────────────────────────────────────────
export const useUIStore = create((set) => ({
  activePanel:   'search',    // search | vault | trends | watchlist | settings
  activeTab:     'results',   // results | analysis | keywords | gaps
  sidebarOpen:   true,

  setPanel: (panel) => set({ activePanel: panel }),
  setTab:   (tab)   => set({ activeTab: tab }),
  toggleSidebar:    () => set(s => ({ sidebarOpen: !s.sidebarOpen })),
}))
