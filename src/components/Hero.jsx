import { useState, useEffect } from 'react'

const CELL_CLASSES = ['Basophil', 'Eosinophil', 'Erythroblast', 'Immature Granulocyte', 'Lymphocyte', 'Monocyte', 'Neutrophil', 'Platelet']

const METRICS = [
  { label: 'Accuracy', value: 99.14, suffix: '%', color: 'var(--accent-teal)' },
  { label: 'Macro F1', value: 99.32, suffix: '%', color: 'var(--accent-teal)' },
  { label: 'Macro AUC', value: 99.98, suffix: '%', color: 'var(--accent-purple)' },
  { label: 'Model Size', value: 3.67, suffix: ' MB', color: 'var(--accent-gold)' },
  { label: 'CPU Latency', value: 12.15, suffix: ' ms', color: 'var(--accent-gold)' },
]

const FLOATERS = CELL_CLASSES.flatMap((name, i) => [
  { name, x: 8 + i * 11, y: 15 + (i % 3) * 20, delay: i * 0.7, dur: 4 + i * 0.5 },
  { name, x: 5 + i * 12, y: 55 + (i % 4) * 10, delay: i * 0.4 + 2, dur: 5 + i * 0.3 },
])

function useCountUp(target, decimals = 2, duration = 1800) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    let mounted = true   // guard: never call setVal after unmount
    let rafId = null
    let start = null
    const step = (ts) => {
      if (!mounted) return
      if (!start) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setVal(parseFloat((eased * target).toFixed(decimals)))
      if (progress < 1) {
        rafId = requestAnimationFrame(step)
      }
    }
    const timer = setTimeout(() => {
      if (mounted) rafId = requestAnimationFrame(step)
    }, 300)
    // Cleanup: cancel both the timeout AND any in-progress rAF chain
    return () => {
      mounted = false
      clearTimeout(timer)
      if (rafId !== null) cancelAnimationFrame(rafId)
    }
  }, [target, decimals, duration])
  return val
}

function MetricCard({ metric }) {
  const val = useCountUp(metric.value, metric.value % 1 === 0 ? 0 : 2, 1800)
  return (
    <div className="card" style={{ textAlign: 'center', padding: '24px 20px', animation: 'fade-in 0.8s ease forwards' }}>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.75rem', fontWeight: 500, color: metric.color, letterSpacing: '-0.02em', lineHeight: 1 }}>
        {val}{metric.suffix}
      </div>
      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 8, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
        {metric.label}
      </div>
    </div>
  )
}

export default function Hero() {
  return (
    <section style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative', overflow: 'hidden', paddingTop: 80 }}>

      {/* Floating cell class pills in background */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        {FLOATERS.map((f, i) => (
          <div key={`${f.name}-${i}`} style={{
            position: 'absolute',
            left: `${f.x}%`,
            top: `${f.y}%`,
            padding: '4px 12px',
            borderRadius: 20,
            fontSize: '0.72rem',
            fontFamily: 'var(--font-mono)',
            color: 'rgba(34,220,168,0.28)',
            border: '1px solid rgba(34,220,168,0.10)',
            background: 'rgba(34,220,168,0.03)',
            animation: `float-up ${f.dur}s ease-in-out infinite`,
            animationDelay: `${f.delay}s`,
            whiteSpace: 'nowrap',
            userSelect: 'none',
          }}>{f.name}</div>
        ))}
      </div>

      <div className="container" style={{ position: 'relative', zIndex: 1 }}>
        {/* Eyebrow */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <span className="pill">Research Paper</span>
          <span style={{ width: 32, height: 1, background: 'var(--border-bright)' }} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-muted)' }}>Q1 Journal Submission</span>
        </div>

        {/* Main Title */}
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(2.6rem, 7vw, 5.5rem)',
          fontWeight: 600,
          lineHeight: 1.08,
          maxWidth: 820,
          marginBottom: 28,
          letterSpacing: '-0.01em',
        }}>
          <span className="glow-text">PBCNet</span>
          <span style={{ color: 'var(--text-primary)' }}>: Lightweight Deep Learning for</span>
          <br />
          <span style={{ color: 'var(--text-secondary)', fontStyle: 'italic' }}>Peripheral Blood Cell Classification</span>
        </h1>

        {/* Description */}
        <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', maxWidth: 680, lineHeight: 1.85, marginBottom: 40 }}>
          A compact CNN trained from scratch on 17,093 microscopic images across 8 cell classes, integrating
          depthwise separable convolutions, squeeze-and-excitation attention, and a consensus XAI framework
          combining GradCAM, SHAP, and LIME — achieving clinical-grade accuracy at edge-deployment scale.
        </p>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 72 }}>
          <button onClick={() => document.querySelector('#citation')?.scrollIntoView({ behavior: 'smooth' })} className="btn btn-primary" style={{ fontSize: '0.9rem', padding: '12px 24px' }}>
            📄 Read Paper
          </button>
          <button disabled title="Repository coming soon" className="btn btn-outline" style={{ fontSize: '0.9rem', padding: '12px 24px', cursor: 'not-allowed', opacity: 0.55 }}>
            💻 GitHub Code
          </button>
          <button onClick={() => document.querySelector('#demo')?.scrollIntoView({ behavior: 'smooth' })} className="btn btn-outline" style={{ fontSize: '0.9rem', padding: '12px 24px', borderColor: 'rgba(177,151,252,0.4)', color: 'var(--accent-purple)' }}>
            🧪 Live Demo
          </button>
          <button onClick={() => document.querySelector('#citation')?.scrollIntoView({ behavior: 'smooth' })} className="btn btn-outline" style={{ fontSize: '0.9rem', padding: '12px 24px' }}>
            📋 Cite
          </button>
        </div>

        {/* Metrics Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, maxWidth: 900 }}>
          {METRICS.map(m => <MetricCard key={m.label} metric={m} />)}
        </div>

        {/* Dataset note */}
        <div style={{ marginTop: 32, display: 'flex', gap: 32, flexWrap: 'wrap' }}>
          {[
            ['17,093', 'Training Images'],
            ['8', 'Cell Classes'],
            ['5-Fold CV', '98.91% ± 0.22%'],
            ['From Scratch', 'No Pretraining'],
          ].map(([val, lab]) => (
            <div key={lab} style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1rem', fontWeight: 500, color: 'var(--text-primary)' }}>{val}</span>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>{lab}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 120, background: 'linear-gradient(to bottom, transparent, var(--bg-primary))', pointerEvents: 'none' }} />
    </section>
  )
}
