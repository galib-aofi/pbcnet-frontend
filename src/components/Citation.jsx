import { useState } from 'react'

// TODO: Replace placeholder values below with actual paper details once published.
// If the paper is under review, use e.g. "Under review at [Journal Name]" for journal/doi.
const BIBTEX = `@article{pbcnet2025,
  title     = {PBCNet: A Lightweight Deep Learning Architecture for 
               Peripheral Blood Cell Classification with Consensus 
               Explainable AI and Uncertainty Estimation},
  author    = {Authors},
  journal   = {Under Review},
  year      = {2025},
  volume    = {},
  pages     = {},
  doi       = {TBD}
}`

const APA = `Authors (2025). PBCNet: A Lightweight Deep Learning Architecture for Peripheral Blood Cell Classification with Consensus Explainable AI and Uncertainty Estimation. Under Review.`

export default function Citation() {
  const [format, setFormat] = useState('bibtex')
  const [copied, setCopied] = useState(false)

  const text = format === 'bibtex' ? BIBTEX : APA

  const copy = () => {
    const fallback = () => {
      // execCommand fallback for HTTP contexts (navigator.clipboard requires HTTPS)
      // and Firefox < 87 / Safari < 13.1 which lack the Clipboard API.
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.focus()
      ta.select()
      try { document.execCommand('copy') } catch (_) {}
      document.body.removeChild(ta)
    }

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(fallback)
    } else {
      fallback()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <section id="citation" className="section section-alt">
      <div className="container">
        <span className="section-tag">📋 Research Citation</span>
        <h2 className="section-title">Cite This Work</h2>
        <p className="section-subtitle">
          If PBCNet or this research platform contributes to your work, please cite our paper.
        </p>

        <div className="grid-2" style={{ gap: 36, alignItems: 'start' }}>
          <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              {[['bibtex', 'BibTeX'], ['apa', 'APA']].map(([k, l]) => (
                <button key={k} className={`tab ${format === k ? 'active' : ''}`} onClick={() => setFormat(k)}>{l}</button>
              ))}
            </div>
            <div style={{ position: 'relative' }}>
              <pre style={{
                fontFamily: 'var(--font-mono)', fontSize: '0.82rem',
                color: 'var(--text-secondary)', lineHeight: 1.8,
                background: 'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: '12px', padding: '24px',
                overflowX: 'auto', whiteSpace: 'pre-wrap',
              }}>{text}</pre>
              <button onClick={copy} style={{
                position: 'absolute', top: 12, right: 12,
                padding: '6px 14px', borderRadius: 6,
                background: copied ? 'rgba(34,220,168,0.2)' : 'rgba(255,255,255,0.05)',
                border: copied ? '1px solid var(--accent-teal)' : '1px solid rgba(34,220,168,0.2)',
                color: copied ? 'var(--accent-teal)' : 'var(--text-muted)',
                fontSize: '0.78rem', cursor: 'pointer', fontFamily: 'var(--font-body)',
                transition: 'all 0.2s',
              }}>{copied ? '✓ Copied!' : 'Copy'}</button>
            </div>
          </div>

          <div className="card" style={{ borderColor: 'rgba(34,220,168,0.25)' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 16 }}>PAPER DETAILS</div>
            {[
              { icon: '🧠', label: 'Model', val: 'PBCNet — Lightweight CNN from scratch' },
              { icon: '🎯', label: 'Accuracy', val: '99.14% on 8-class PBC dataset' },
              { icon: '📦', label: 'Model Size', val: '3.67 MB (FP32) | ~0.92 MB (INT8)' },
              { icon: '⚡', label: 'Latency', val: '12.15 ms on CPU (per image)' },
              { icon: '🔬', label: 'XAI', val: 'Consensus: GradCAM + SHAP + LIME' },
              { icon: '📊', label: 'Validation', val: 'Stratified 5-fold CV: 98.91% ± 0.22%' },
              { icon: '🎲', label: 'Uncertainty', val: 'MC Dropout (T=50, p=0.10)' },
              { icon: '🏋️', label: 'Training', val: 'Mixup + CutMix + SWA + Label Smoothing' },
            ].map(r => (
              <div key={r.label} style={{ display: 'flex', gap: 14, marginBottom: 14, paddingBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ fontSize: '1.1rem', width: 24, flexShrink: 0 }}>{r.icon}</span>
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 2 }}>{r.label}</div>
                  <div style={{ fontSize: '0.87rem', color: 'var(--text-secondary)' }}>{r.val}</div>
                </div>
              </div>
            ))}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
              {/* PDF button — disabled until paper URL is available (MEDIUM-7 fix) */}
              <button
                disabled
                title="Paper PDF coming soon"
                className="btn btn-outline"
                style={{ fontSize: '0.82rem', padding: '8px 18px', cursor: 'not-allowed', opacity: 0.55 }}
              >
                📄 PDF
              </button>
              <button disabled title="Repository coming soon" className="btn btn-outline" style={{ fontSize: '0.82rem', padding: '8px 18px', cursor: 'not-allowed', opacity: 0.55 }}>💻 Code</button>
              {/* TODO: Replace href with actual Kaggle dataset URL when available */}
              <span
                title="Dataset link coming soon"
                style={{ fontSize: '0.82rem', padding: '8px 18px', cursor: 'default', opacity: 0.55, display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border-bright)', borderRadius: 8, color: 'var(--text-primary)' }}
              >
                📊 Dataset
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
