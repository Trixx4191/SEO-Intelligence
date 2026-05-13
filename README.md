# SEO Intelligence
> Personal deep-research SEO command center. Brutalist. Fast. Yours.

---

## What This Does

You type a keyword, phrase, name, or statement. It:
- Crawls 50+ sources across Google, Reddit, YouTube, and News
- Runs AI analysis (trend momentum, content gaps, intent map)
- Generates a full keyword cluster with difficulty ratings
- Finds content opportunities competitors missed
- Saves everything to your research vault
- Exports to PDF, Markdown, JSON, CSV, or directly into Obsidian

---

## Stack

| Layer | Tech |
|---|---|
| Desktop shell | Tauri (Rust) |
| Frontend | React + Vite |
| UI | Brutalist custom CSS |
| AI | Claude Haiku 4.5 (bulk) + Sonnet 4.6 (deep) |
| Search | Serper.dev (Google SERP) |
| Forum signals | Reddit API |
| Video signals | YouTube Data API v3 |
| Trends | Google Trends RSS |
| State | Zustand (persisted) |
| Export | jsPDF + native file API |

---

## Setup (Phase 1 — Free Tier)

### Prerequisites
- Node.js 18+
- Rust (for Tauri): https://rustup.rs
- Tauri CLI: `npm install -g @tauri-apps/cli`

### Step 1 — Install dependencies
```bash
cd seo-intelligence
npm install
```

### Step 2 — Fill in your API keys
Edit the `.env` file in the project root:

```env
VITE_ANTHROPIC_API_KEY=sk-ant-...        # platform.anthropic.com
VITE_SERPER_API_KEY=...                  # serper.dev
VITE_REDDIT_CLIENT_ID=...               # reddit.com/prefs/apps
VITE_REDDIT_CLIENT_SECRET=...           # reddit.com/prefs/apps
VITE_YOUTUBE_API_KEY=...                # console.cloud.google.com
VITE_OBSIDIAN_VAULT_PATH=/path/to/vault # your vault folder
```

### Step 3 — Run in development (browser mode)
```bash
npm run dev
# Open http://localhost:1420
```

### Step 4 — Run as desktop app
```bash
npm run tauri dev
```

### Step 5 — Build desktop app
```bash
npm run tauri build
# Outputs installer to src-tauri/target/release/bundle/
```

---

## Getting Your API Keys (All Free Tier)

### Anthropic (Claude AI)
1. Go to https://platform.anthropic.com
2. Sign up → API Keys → Create Key
3. You get $5 free credits on signup

### Serper.dev (Google Search)
1. Go to https://serper.dev
2. Sign up → Dashboard → API Key
3. Free tier: 2,500 searches

### Reddit API
1. Go to https://reddit.com/prefs/apps
2. Click "create another app"
3. Type: **script**
4. Name: SEO Intelligence
5. Redirect URI: http://localhost
6. Copy Client ID (under app name) and Secret

### YouTube Data API v3
1. Go to https://console.cloud.google.com
2. Create a project
3. Enable "YouTube Data API v3"
4. Credentials → Create API Key
5. Free tier: 10,000 units/day

---

## File Structure

```
seo-intelligence/
├── .env                          ← Your API keys (never commit)
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
├── src/
│   ├── main.jsx                  ← Entry point
│   ├── App.jsx                   ← Shell + sidebar nav
│   ├── store.js                  ← Global state (Zustand)
│   ├── hooks/
│   │   └── useSearch.js          ← Search orchestrator
│   ├── utils/
│   │   ├── api.js                ← All API calls
│   │   └── export.js             ← PDF/MD/JSON/CSV/Obsidian
│   ├── pages/
│   │   ├── SearchPage.jsx        ← Main search interface
│   │   ├── VaultPage.jsx         ← Research history
│   │   ├── TrendsPage.jsx        ← Live trending topics
│   │   ├── WatchlistPage.jsx     ← Passive topic monitor
│   │   └── SettingsPage.jsx      ← Config + key status
│   ├── components/
│   │   ├── ResultCard.jsx        ← Individual result display
│   │   └── Panels.jsx            ← Analysis/Keywords/Gaps/Export/Filter
│   └── styles/
│       └── global.css            ← Brutalist design system
└── src-tauri/
    ├── tauri.conf.json           ← Desktop app config
    └── src/
        └── main.rs               ← Tauri entry (auto-generated)
```

---

## Phase 2 Upgrades (when ready)

When you've validated on free tiers, upgrade to:

- **SerpAPI** ($50/month) — deeper SERP features, local results
- **DataForSEO** (pay-per-use) — real keyword volume + backlink data
- **NewsAPI** ($449/month production) — or stay on GNews free tier
- **Bright Data** — for deeper web crawling if needed

---

## Obsidian Integration

All research exports to your vault as `.md` files with frontmatter:

```markdown
---
title: "SEO: your query"
date: 2025-01-15
tags: ["seo-research", "trend/rising"]
momentum: 78
trend: rising
---
```

Files land in `{YourVault}/SEO Intelligence/` — create a MOC note there to link them all.

---

## Cost Estimates (Personal Use)

| Usage | Est. Monthly Cost |
|---|---|
| Light (2-3 deep searches/day) | ~$15–25 |
| Medium (5-10 searches/day) | ~$40–70 |
| Heavy (constant research) | ~$100–150 |

Tips to minimize cost:
- Haiku is used for bulk summarization (10x cheaper than Sonnet)
- Results are cached in vault — reload past sessions for free
- Use domain filters to reduce irrelevant results (fewer tokens to analyze)
