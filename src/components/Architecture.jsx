import { useState } from 'react'

const STAGES = [
  {
    id: 'input', label: 'Input', dim: '224×224×3', color: '#60a5fa',
    desc: 'RGB microscopy image resized to 224×224. Normalized with ImageNet statistics (mean=[0.485,0.456,0.406], std=[0.229,0.224,0.225]).',
    params: '—', detail: 'Standard preprocessing shared across all CNN architectures.'
  },
  {
    id: 'stem', label: 'Stem', dim: '112×112×32', color: '#22dca8',
    desc: 'Conv2d(3→32, kernel 3×3, stride 2) + BatchNorm + GELU. Doubles receptive field while halving spatial resolution.',
    params: '896', detail: 'Kaiming normal weight init. Stride-2 replaces max pooling for differentiable downsampling.'
  },
  {
    id: 's1', label: 'Stage 1', dim: '56×56×64', color: '#22dca8',
    desc: 'Two DSBlocks: 32→64 (stride 2) + 64→64 (stride 1). Each DSBlock uses depthwise separable conv + SE attention + residual.',
    params: '~19K', detail: '8–9× fewer parameters than standard Conv2d blocks at the same channel width. GELU activations for smoother gradient flow.'
  },
  {
    id: 's2', label: 'Stage 2', dim: '28×28×128', color: '#a78bfa',
    desc: 'Two DSBlocks: 64→128 (stride 2) + 128→128 (stride 1). SE reduction ratio = max(ch/16, 8). Residual projection when dims change.',
    params: '~62K', detail: 'SE block learns channel-wise importance weights critical for granule texture and nucleus shape discrimination.'
  },
  {
    id: 's3', label: 'Stage 3', dim: '14×14×256', color: '#a78bfa',
    desc: 'Two DSBlocks: 128→256 (stride 2) + 256→256 (stride 1). Deepest feature extraction; most discriminative morphological features captured here.',
    params: '~220K', detail: 'Class prototype cosine similarity analysis shows maximum inter-class separability at this stage.'
  },
  {
    id: 's4', label: 'Stage 4', dim: '7×7×512', color: '#fbbf24',
    desc: 'Two DSBlocks: 256→512 (stride 2) + 512→512 (stride 1). Final spatial feature maps before global pooling.',
    params: '~846K', detail: 'GradCAM-compatible without modification due to GAP following this stage.'
  },
  {
    id: 'gap', label: 'GAP', dim: '512', color: '#fbbf24',
    desc: 'Adaptive Average Pooling 1×1. Collapses spatial dims (7×7→1×1) while retaining 512 channel descriptors.',
    params: '0', detail: 'Enables GradCAM visualization by preserving gradient flow from class scores back to Stage 4 feature maps.'
  },
  {
    id: 'head', label: 'Head', dim: '8 classes', color: '#fb8072',
    desc: 'Dropout(0.35) → Linear(512→256) → BN1d → GELU → Dropout(0.175) → Linear(256→8). Two-layer MLP with progressive dropout.',
    params: '~132K', detail: 'Label smoothing (ε=0.1) applied at this stage during training. Truncated normal weight init (std=0.02).'
  },
]

const SEBLOCK_INFO = {
  title: 'Squeeze-and-Excitation (SE) Block',
  desc: 'Learns channel-wise importance weights via global avg pool → FC(ch→ch/16) → GELU → FC(ch/16→ch) → Sigmoid. Multiplies feature maps element-wise. Critical for morphological feature discrimination.',
  benefit: 'Without SE: −0.93% accuracy (98.21%). Removing SE is the highest-impact ablation.'
}

const DSBLOCK_INFO = {
  title: 'Depthwise Separable Block (DSBlock)',
  desc: 'Depthwise Conv (spatial mixing, groups=in_ch) + BN + GELU → Pointwise Conv (cross-channel mixing) + BN → SE Block + Residual Skip. 8–9× parameter reduction vs standard Conv2d.',
  benefit: 'Replacing with standard Conv: 7.12M vs 0.91M params, 28.4 MB vs 3.67 MB, at only +0.21% accuracy gain — not worth the trade-off.'
}

export default function Architecture() {
  const [active, setActive] = useState('s3')
  const activeStage = STAGES.find(s => s.id === active)

  return (
    <section id="architecture" className="section">
      <div className="container">
        <span className="section-tag">🏛️ Model Architecture</span>
        <h2 className="section-title">PBCNet Architecture Explorer</h2>
        <p className="section-subtitle">Click any stage to inspect its configuration, parameter count, and design rationale.</p>

        <div className="grid-2" style={{ alignItems: 'start', gap: 40 }}>

          {/* Left: Network diagram */}
          <div>
            {/* Diagram */}
            <div style={{ position: 'relative' }}>
              {STAGES.map((stage, i) => (
                <div key={stage.id} style={{ display: 'flex', alignItems: 'center', marginBottom: i < STAGES.length - 1 ? 0 : 0 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                    <button
                      onClick={() => setActive(stage.id)}
                      style={{
                        width: '100%', padding: '14px 20px',
                        borderRadius: 10,
                        border: `1.5px solid ${active === stage.id ? stage.color : 'var(--border)'}`,
                        background: active === stage.id ? `${stage.color}18` : 'var(--bg-card)',
                        cursor: 'pointer', textAlign: 'left',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        transition: 'all 0.25s',
                        fontFamily: 'var(--font-body)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: stage.color, opacity: active === stage.id ? 1 : 0.4 }} />
                        <span style={{ fontWeight: 500, color: active === stage.id ? 'var(--text-primary)' : 'var(--text-secondary)', fontSize: '0.9rem' }}>{stage.label}</span>
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: stage.color, opacity: 0.8 }}>{stage.dim}</span>
                    </button>
                    {i < STAGES.length - 1 && (
                      <div style={{ width: 1, height: 12, background: `linear-gradient(to bottom, ${stage.color}60, ${STAGES[i+1].color}40)` }} />
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* SE + DS Block legend */}
            <div style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[SEBLOCK_INFO, DSBLOCK_INFO].map(b => (
                <div key={b.title} className="card" style={{ padding: '16px 20px' }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--accent-teal)', marginBottom: 6 }}>{b.title}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: 8 }}>{b.desc}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--accent-gold)', background: 'rgba(251,191,36,0.08)', padding: '6px 10px', borderRadius: 6, borderLeft: '2px solid var(--accent-gold)' }}>
                    {b.benefit}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Active stage detail */}
          <div style={{ position: 'sticky', top: 90 }}>
            <div className="card" style={{ borderColor: `${activeStage.color}40`, animation: 'fade-in 0.3s ease' }} key={active}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: activeStage.color, letterSpacing: '0.12em', marginBottom: 6 }}>SELECTED STAGE</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1 }}>{activeStage.label}</div>
                </div>
                <div style={{ padding: '6px 14px', borderRadius: 20, background: `${activeStage.color}20`, border: `1px solid ${activeStage.color}50`, fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: activeStage.color }}>
                  {activeStage.dim}
                </div>
              </div>

              <div style={{ width: '100%', height: 1, background: 'var(--border)', marginBottom: 20 }} />

              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.75, marginBottom: 20 }}>{activeStage.desc}</p>

              <div style={{ padding: 16, borderRadius: 10, background: 'rgba(255,255,255,0.03)', marginBottom: 20 }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 6, fontFamily: 'var(--font-mono)' }}>DESIGN RATIONALE</div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>{activeStage.detail}</p>
              </div>

              <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ flex: 1, padding: '12px 16px', borderRadius: 8, background: `${activeStage.color}10`, border: `1px solid ${activeStage.color}30`, textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: activeStage.color }}>{activeStage.params}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>Parameters</div>
                </div>
                <div style={{ flex: 1, padding: '12px 16px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)', textAlign: 'center' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: 'var(--text-primary)' }}>GELU</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>Activation</div>
                </div>
              </div>
            </div>

            {/* Total model summary */}
            <div className="card" style={{ marginTop: 20 }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 16, fontFamily: 'var(--font-mono)', letterSpacing: '0.08em' }}>MODEL SUMMARY</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {[
                  ['Total Params', '~0.91M'],
                  ['FP32 Size', '3.67 MB'],
                  ['INT8 Size', '~0.92 MB'],
                  ['CPU Latency', '12.15 ms'],
                  ['Architecture', 'Scratch'],
                  ['Input Size', '224×224'],
                ].map(([k, v]) => (
                  <div key={k} style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.03)' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{k}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem', color: 'var(--accent-teal)', marginTop: 4 }}>{v}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
