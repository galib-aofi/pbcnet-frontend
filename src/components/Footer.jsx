export default function Footer() {
  return (
    <footer style={{
      background: 'var(--bg-secondary)',
      borderTop: '1px solid var(--border)',
      padding: '48px 0 32px',
    }}>
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 32, marginBottom: 40 }}>
          {/* Brand */}
          <div style={{ maxWidth: 300 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 12 }}>
              <span className="glow-text">PBCNet</span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.75 }}>
              A lightweight, explainable deep learning model for peripheral blood cell classification.
              Achieving clinical-grade accuracy at edge-deployment scale.
            </p>
          </div>

          {/* Links */}
          <div style={{ display: 'flex', gap: 48, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'var(--font-mono)', marginBottom: 14 }}>Resources</div>
              {/* TODO: Replace these spans with real <a> links once dataset and model pages are published */}
              {[
                ['Kaggle Dataset',     'Dataset link coming soon'],
                ['HuggingFace Model',  'Model page coming soon'],
                ['Paper PDF',          'Coming soon'],
                ['GitHub Code',        'Coming soon'],
              ].map(([l, t]) => (
                <span key={l} title={t} style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 8, cursor: 'default' }}>{l}</span>
              ))}
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', letterSpacing: '0.1em', textTransform: 'uppercase', fontFamily: 'var(--font-mono)', marginBottom: 14 }}>Sections</div>
              {[['Architecture', '#architecture'], ['Metrics Dashboard', '#metrics'], ['XAI Gallery', '#xai'], ['Ablation Study', '#ablation'], ['Cell Atlas', '#atlas']].map(([l, h]) => (
                <a key={l} href={h}
                  style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', textDecoration: 'none', marginBottom: 8, transition: 'color 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--accent-teal)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}
                >{l}</a>
              ))}
            </div>
          </div>
        </div>

        {/* Key metrics bar */}
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', padding: '20px 0', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', marginBottom: 24 }}>
          {[['99.14%', 'Accuracy'], ['99.32%', 'Macro F1'], ['99.98%', 'Macro AUC'], ['3.67 MB', 'Model Size'], ['12.15 ms', 'CPU Latency'], ['17,093', 'Training Images'], ['8', 'Cell Classes']].map(([v, l]) => (
            <div key={l}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.88rem', color: 'var(--accent-teal)' }}>{v}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            © 2025 PBCNet Research Team. For research and educational use only.
          </p>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            ⚠️ Not a clinical diagnostic device. Always consult certified pathologists.
          </p>
        </div>
      </div>
    </footer>
  )
}
