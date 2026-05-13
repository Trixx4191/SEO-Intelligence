export default function ResultCard({ result, index }) {
  const { title, link, snippet, aiSummary, type, source, date, quality, score, thumbnail, geo } = result

  const typeColors = {
    news:       'var(--info)',
    blog:       'var(--text-2)',
    forum:      'var(--warn)',
    video:      'var(--danger)',
    academic:   'var(--accent)',
    social:     'var(--rising)',
    commercial: 'var(--peaking)',
    web:        'var(--text-3)',
  }

  const qualityDot = { high: 'var(--rising)', medium: 'var(--warn)', low: 'var(--fading)' }

  return (
    <div
      className="card fade-in"
      style={{
        animationDelay: `${index * 30}ms`,
        display: 'flex',
        gap: '16px',
        padding: '16px',
      }}
    >
      {/* Index number */}
      <div style={{
        fontFamily: 'var(--font-display)',
        fontSize: '24px',
        color: 'var(--text-3)',
        minWidth: '32px',
        lineHeight: 1,
        paddingTop: '2px',
      }}>
        {String(index + 1).padStart(2, '0')}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '6px' }}>
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              flex: 1,
              fontWeight: 600,
              fontSize: '14px',
              color: 'var(--text)',
              textDecoration: 'none',
              lineHeight: 1.3,
            }}
            onMouseEnter={e => e.target.style.color = 'var(--accent)'}
            onMouseLeave={e => e.target.style.color = 'var(--text)'}
          >
            {title}
          </a>

          {/* Tags */}
          <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
            {type && (
              <span className={`tag ${type}`}>{type}</span>
            )}
            {quality && (
              <span style={{
                width: '8px', height: '8px', borderRadius: '50%',
                background: qualityDot[quality] || 'var(--text-3)',
                display: 'inline-block', alignSelf: 'center',
                title: `${quality} quality`,
              }} title={`${quality} quality`} />
            )}
          </div>
        </div>

        {/* URL */}
        <div style={{
          fontFamily: 'var(--font-mono)', fontSize: '10px',
          color: 'var(--text-3)', marginBottom: '8px',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
        }}>
          {link}
        </div>

        {/* AI Summary (preferred) or snippet */}
        {(aiSummary || snippet) && (
          <div style={{ fontSize: '13px', color: 'var(--text-2)', lineHeight: 1.5, marginBottom: '8px' }}>
            {aiSummary || snippet}
          </div>
        )}

        {/* Footer meta */}
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          {date && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)' }}>
              {date}
            </span>
          )}
          {score !== undefined && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--warn)' }}>
              ▲ {score.toLocaleString()} upvotes
            </span>
          )}
          {geo?.country && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--accent)' }}>
              ◉ {geo.city ? `${geo.city}, ` : ''}{geo.country}{geo.ip ? ` · ${geo.ip}` : ''}
            </span>
          )}
          {geo?.isp && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)' }}>
              {geo.isp}
            </span>
          )}
          {source && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--text-3)', marginLeft: 'auto' }}>
              via {source}
            </span>
          )}
        </div>
      </div>

      {/* Thumbnail for video */}
      {thumbnail && (
        <img
          src={thumbnail}
          alt=""
          style={{ width: '80px', height: '60px', objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }}
        />
      )}
    </div>
  )
}
