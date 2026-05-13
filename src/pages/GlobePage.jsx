// ============================================================
//  GLOBE PAGE — labeled source-origin map
//  MapLibre + CARTO/OpenStreetMap tiles for real country/city labels
// ============================================================
import { useEffect, useMemo, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useSearchStore } from '../store'
import { resolveSourceGeo } from '../utils/api'

const TYPE_COLOR = {
  news:       '#3399ff',
  blog:       '#00ff88',
  forum:      '#ffaa00',
  video:      '#ff3333',
  academic:   '#cc88ff',
  social:     '#00ffcc',
  commercial: '#ff8800',
  web:        '#888888',
}

const MAP_STYLE = {
  version: 8,
  sources: {
    carto: {
      type: 'raster',
      tiles: [
        'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        'https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        'https://d.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
      ],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    },
  },
  layers: [
    {
      id: 'carto-dark-labeled',
      type: 'raster',
      source: 'carto',
      minzoom: 0,
      maxzoom: 20,
    },
  ],
}

export default function GlobePage() {
  const mapNodeRef = useRef(null)
  const mapRef = useRef(null)
  const markerRefs = useRef([])
  const popupRef = useRef(null)
  const { results } = useSearchStore()
  const [selected, setSelected] = useState(null)
  const [hovered, setHovered] = useState(null)
  const [mapReady, setMapReady] = useState(false)

  const geoResults = useMemo(() => {
    if (!results?.results?.length) return []
    return resolveSourceGeo(results.results).filter(r => r.geo?.lat != null && r.geo?.lng != null)
  }, [results])

  const countryList = useMemo(() => {
    const countries = {}
    geoResults.forEach(r => {
      const c = r.geo?.country || 'Unknown'
      countries[c] = (countries[c] || 0) + 1
    })
    return Object.entries(countries).sort((a, b) => b[1] - a[1])
  }, [geoResults])

  const cityList = useMemo(() => {
    const cities = {}
    geoResults.forEach(r => {
      const key = formatGeo(r.geo)
      cities[key] = (cities[key] || 0) + 1
    })
    return Object.entries(cities).sort((a, b) => b[1] - a[1])
  }, [geoResults])

  useEffect(() => {
    if (!mapNodeRef.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: mapNodeRef.current,
      style: MAP_STYLE,
      center: [0, 18],
      zoom: 1.35,
      minZoom: 1,
      maxZoom: 12,
      attributionControl: false,
      renderWorldCopies: true,
    })

    map.addControl(new maplibregl.NavigationControl({ showCompass: true, showZoom: true }), 'top-right')
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: 'metric' }), 'bottom-left')
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right')
    map.on('load', () => setMapReady(true))

    mapRef.current = map

    return () => {
      markerRefs.current.forEach(marker => marker.remove())
      markerRefs.current = []
      popupRef.current?.remove()
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady) return

    markerRefs.current.forEach(marker => marker.remove())
    markerRefs.current = []
    popupRef.current?.remove()

    geoResults.forEach((result, index) => {
      const color = TYPE_COLOR[result.type] || TYPE_COLOR.web
      const el = createMarkerElement(result, index, color)

      el.addEventListener('mouseenter', () => {
        setHovered(result)
        showPopup(map, result, color)
      })
      el.addEventListener('mouseleave', () => {
        setHovered(null)
        popupRef.current?.remove()
      })
      el.addEventListener('click', event => {
        event.stopPropagation()
        setSelected(result)
        map.flyTo({
          center: [result.geo.lng, result.geo.lat],
          zoom: Math.max(map.getZoom(), 4.2),
          speed: 0.85,
          curve: 1.25,
        })
      })

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([result.geo.lng, result.geo.lat])
        .addTo(map)

      markerRefs.current.push(marker)
    })

    if (geoResults.length === 1) {
      map.flyTo({ center: [geoResults[0].geo.lng, geoResults[0].geo.lat], zoom: 4, speed: 0.8 })
    } else if (geoResults.length > 1) {
      const bounds = new maplibregl.LngLatBounds()
      geoResults.forEach(r => bounds.extend([r.geo.lng, r.geo.lat]))
      map.fitBounds(bounds, { padding: 90, maxZoom: 4.5, duration: 900 })
    } else {
      map.flyTo({ center: [0, 18], zoom: 1.35, speed: 0.8 })
    }
  }, [geoResults, mapReady])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !selected?.geo) return
    map.flyTo({
      center: [selected.geo.lng, selected.geo.lat],
      zoom: Math.max(map.getZoom(), 4.2),
      speed: 0.85,
      curve: 1.25,
    })
  }, [selected])

  function showPopup(map, result, color) {
    popupRef.current?.remove()
    popupRef.current = new maplibregl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 18,
      className: 'source-map-popup',
    })
      .setLngLat([result.geo.lng, result.geo.lat])
      .setHTML(`
        <div style="font-family: var(--font-mono); min-width: 220px;">
          <div style="font-size: 9px; letter-spacing: .14em; color: ${color}; text-transform: uppercase; margin-bottom: 5px;">
            ${escapeHtml(result.type || 'source')} · ${escapeHtml(result.geo?.confidence || 'estimated')}
          </div>
          <div style="font-size: 12px; color: var(--text); line-height: 1.35; margin-bottom: 7px;">
            ${escapeHtml(result.title || 'Untitled source')}
          </div>
          <div style="font-size: 10px; color: var(--accent); margin-bottom: 3px;">
            ${escapeHtml(formatGeo(result.geo))}
          </div>
          <div style="font-size: 9px; color: var(--text-3);">
            ${escapeHtml([result.geo?.host, result.geo?.ip, result.geo?.isp].filter(Boolean).join(' · '))}
          </div>
        </div>
      `)
      .addTo(map)
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '16px 24px', borderBottom: '2px solid var(--border)', display: 'flex', alignItems: 'center', gap: '16px', flexShrink: 0 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '32px' }}>SOURCE MAP</div>
        {results?.query && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--accent)' }}>
            "{results.query}"
          </div>
        )}
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', marginLeft: 'auto' }}>
          {geoResults.length} SOURCES · {countryList.length} COUNTRIES · {cityList.length} CITIES · PAN · ZOOM · CLICK
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
        <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
          <div ref={mapNodeRef} style={{ position: 'absolute', inset: 0 }} />

          {!results?.results?.length && (
            <div style={{
              position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
              justifyContent: 'center', flexDirection: 'column', gap: '20px',
              pointerEvents: 'none', background: 'rgba(10,10,10,0.18)',
            }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '80px', color: 'var(--accent)', lineHeight: 1 }}>◉</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-2)', textAlign: 'center', lineHeight: 2 }}>
                RUN A SEARCH FIRST<br />
                LABELED SOURCE PINGS WILL APPEAR ON THE MAP
              </div>
            </div>
          )}

          {hovered && (
            <div style={{
              position: 'absolute', bottom: '24px', left: '50%', transform: 'translateX(-50%)',
              background: 'var(--bg-2)', border: '2px solid var(--accent)',
              padding: '12px 20px', pointerEvents: 'none',
              fontFamily: 'var(--font-mono)', fontSize: '11px', whiteSpace: 'nowrap',
              display: 'flex', gap: '16px', alignItems: 'center', maxWidth: '80%',
              boxShadow: '0 10px 40px rgba(0,0,0,0.45)',
            }}>
              <span className={`tag ${hovered.type}`}>{hovered.type}</span>
              <span className="truncate" style={{ color: 'var(--text)', maxWidth: '420px' }}>{hovered.title}</span>
              <span style={{ color: 'var(--accent)' }}>{formatGeo(hovered.geo)}</span>
            </div>
          )}

          {geoResults.length > 0 && (
            <div style={{
              position: 'absolute', top: '16px', left: '16px',
              background: 'rgba(10,10,10,0.9)', border: '1px solid var(--border)',
              padding: '12px 16px', boxShadow: '0 10px 40px rgba(0,0,0,0.35)',
            }}>
              <div className="label" style={{ marginBottom: '8px' }}>SOURCE TYPE</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                {Object.entries(TYPE_COLOR).filter(([type]) =>
                  geoResults.some(r => r.type === type)
                ).map(([type, color]) => (
                  <div key={type} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: color, flexShrink: 0 }} />
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-2)', textTransform: 'uppercase' }}>
                      {type} ({geoResults.filter(r => r.type === type).length})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <aside style={{
          width: '340px', borderLeft: '2px solid var(--border)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0,
          background: 'var(--bg)',
        }}>
          <SelectedSource selected={selected} onClear={() => setSelected(null)} />

          <div style={{ padding: '16px', flex: 1, overflow: 'auto' }}>
            <Breakdown title="COUNTRIES" items={countryList} total={geoResults.length} />
            <Breakdown title="CITIES" items={cityList.slice(0, 12)} total={geoResults.length} compact />

            <div className="label" style={{ margin: '18px 0 8px' }}>ALL PINGS</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {geoResults.map((r, i) => (
                <button
                  key={`${r.link || r.title}-${i}`}
                  onClick={() => setSelected(r)}
                  style={{
                    padding: '8px 10px', border: `1px solid ${selected === r ? 'var(--accent)' : 'var(--border)'}`,
                    cursor: 'pointer', display: 'flex', gap: '8px', alignItems: 'center',
                    background: selected === r ? 'var(--accent-dim)' : 'transparent',
                    textAlign: 'left', letterSpacing: 0, textTransform: 'none',
                  }}
                >
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0, background: TYPE_COLOR[r.type] || TYPE_COLOR.web }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '11px', fontWeight: 500 }} className="truncate">{r.title}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)' }}>
                      {formatGeo(r.geo)} · {r.geo?.ip || r.geo?.confidence || 'estimated'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function SelectedSource({ selected, onClear }) {
  if (!selected) {
    return (
      <div style={{ padding: '16px', borderBottom: '2px solid var(--border)', opacity: 0.55 }}>
        <div className="label" style={{ marginBottom: '6px' }}>SELECTED SOURCE</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)' }}>
          CLICK A PING TO INSPECT LOCATION
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '16px', borderBottom: '2px solid var(--border)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
        <div className="label">SELECTED SOURCE</div>
        <button onClick={onClear} style={{ border: 'none', padding: '2px 6px', fontSize: '10px' }}>X</button>
      </div>
      <div style={{ fontWeight: 600, fontSize: '13px', marginBottom: '8px', lineHeight: 1.4 }}>{selected.title}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--accent)', marginBottom: '6px' }}>
        GEO {formatGeo(selected.geo)}
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', marginBottom: '4px' }}>
        {selected.geo?.region || 'Unknown region'} · {selected.geo?.country || 'Unknown country'}
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', marginBottom: '4px' }}>
        {selected.geo?.host || 'unknown host'} · {selected.geo?.ip || 'no ip'} · {selected.geo?.confidence || 'estimated'}
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', marginBottom: '4px' }}>
        {[selected.geo?.isp, selected.geo?.org, selected.geo?.asn].filter(Boolean).join(' · ') || 'No network owner data'}
      </div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-3)', marginBottom: '10px' }}>
        {selected.geo?.lat?.toFixed(3)}, {selected.geo?.lng?.toFixed(3)}
        {selected.geo?.hosting ? ' · hosting/CDN' : ''}
        {selected.geo?.proxy ? ' · proxy' : ''}
      </div>
      <span className={`tag ${selected.type}`} style={{ marginBottom: '10px', display: 'inline-block' }}>{selected.type}</span>
      {(selected.aiSummary || selected.snippet) && (
        <div style={{ fontSize: '12px', color: 'var(--text-2)', lineHeight: 1.5, marginBottom: '10px' }}>
          {selected.aiSummary || selected.snippet}
        </div>
      )}
      <a href={selected.link} target="_blank" rel="noopener noreferrer" style={{
        display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10px',
        color: 'var(--info)', wordBreak: 'break-all', textDecoration: 'none',
      }}>
        {selected.link}
      </a>
    </div>
  )
}

function Breakdown({ title, items, total, compact = false }) {
  return (
    <div style={{ marginBottom: compact ? '10px' : '16px' }}>
      <div className="label" style={{ marginBottom: '12px' }}>{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? '5px' : '8px' }}>
        {items.map(([label, count]) => {
          const pct = Math.max(1, Math.round((count / total) * 100))
          return (
            <div key={label}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px', gap: '8px' }}>
                <span className="truncate" style={{ fontFamily: 'var(--font-mono)', fontSize: compact ? '10px' : '11px' }}>{label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', flexShrink: 0 }}>{count} · {pct}%</span>
              </div>
              <div style={{ height: compact ? '2px' : '3px', background: 'var(--bg-3)' }}>
                <div style={{ height: '100%', width: `${pct}%`, background: pct > 50 ? 'var(--accent)' : pct > 25 ? 'var(--info)' : 'var(--text-3)' }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function createMarkerElement(result, index, color) {
  const count = Math.min(18, 8 + (index % 5) * 2)
  const el = document.createElement('button')
  el.type = 'button'
  el.setAttribute('aria-label', `${result.title || 'Source'} in ${formatGeo(result.geo)}`)
  el.style.width = `${count}px`
  el.style.height = `${count}px`
  el.style.borderRadius = '50%'
  el.style.border = `2px solid ${color}`
  el.style.background = color
  el.style.boxShadow = `0 0 0 5px ${hexToRgba(color, 0.18)}, 0 0 24px ${hexToRgba(color, 0.55)}`
  el.style.cursor = 'pointer'
  el.style.padding = '0'
  el.style.transition = 'transform 120ms ease, box-shadow 120ms ease'
  el.style.opacity = '0.96'

  el.addEventListener('mouseenter', () => {
    el.style.transform = 'scale(1.45)'
    el.style.zIndex = '10'
  })
  el.addEventListener('mouseleave', () => {
    el.style.transform = 'scale(1)'
    el.style.zIndex = '1'
  })

  return el
}

function formatGeo(geo = {}) {
  return [geo.city, geo.country].filter(Boolean).join(', ') || 'Unknown'
}

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '')
  const value = parseInt(clean, 16)
  const r = (value >> 16) & 255
  const g = (value >> 8) & 255
  const b = value & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
