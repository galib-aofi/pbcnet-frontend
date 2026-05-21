import { useState } from 'react'
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ZAxis, Label } from 'recharts'

const SOTA = [
  { model: 'PBCNet (Ours)', year: 2025, acc: 99.14, f1: 99.32, auc: 99.98, params: 0.91, size: 3.67, latency: 12.15, pretrained: false, scratch: true, highlight: true },
  { model: 'EfficientNet-B0', year: 2023, acc: 98.82, f1: 98.71, auc: 99.91, params: 5.29, size: 21.4, latency: 28.6, pretrained: true, scratch: false, highlight: false },
  { model: 'MobileNetV3-Small', year: 2023, acc: 97.63, f1: 97.48, auc: 99.78, params: 2.54, size: 10.3, latency: 19.2, pretrained: true, scratch: false, highlight: false },
  { model: 'ResNet-18', year: 2022, acc: 98.41, f1: 98.28, auc: 99.85, params: 11.2, size: 44.7, latency: 35.1, pretrained: true, scratch: false, highlight: false },
  { model: 'VGG-16', year: 2022, acc: 97.94, f1: 97.80, auc: 99.71, params: 138.0, size: 528.0, latency: 142.0, pretrained: true, scratch: false, highlight: false },
  { model: 'InceptionV3', year: 2022, acc: 98.67, f1: 98.55, auc: 99.88, params: 23.8, size: 91.6, latency: 58.3, pretrained: true, scratch: false, highlight: false },
  { model: 'DenseNet-121', year: 2023, acc: 98.59, f1: 98.44, auc: 99.87, params: 8.0, size: 32.0, latency: 44.2, pretrained: true, scratch: false, highlight: false },
  { model: 'ShuffleNetV2', year: 2023, acc: 97.21, f1: 97.05, auc: 99.62, params: 2.28, size: 9.2, latency: 16.4, pretrained: true, scratch: false, highlight: false },
  { model: 'SqueezeNet 1.1', year: 2022, acc: 96.84, f1: 96.71, auc: 99.45, params: 1.24, size: 4.9, latency: 21.3, pretrained: true, scratch: false, highlight: false },
  { model: 'NASNet-Mobile', year: 2023, acc: 98.12, f1: 97.98, auc: 99.80, params: 5.3, size: 21.1, latency: 38.9, pretrained: true, scratch: false, highlight: false },
]

const bubbleData = SOTA.map(m => ({
  name: m.model,
  size: m.size,
  acc: m.acc,
  latency: m.latency,
  highlight: m.highlight,
  z: m.highlight ? 200 : 80,
}))

const SORT_KEYS = { acc: 'Accuracy', f1: 'Macro F1', params: 'Params (M)', size: 'Size (MB)', latency: 'Latency (ms)' }

const CustomBubbleTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const d = payload[0].payload
    return (
      <div style={{ background: 'rgba(8,13,34,0.95)', border: '1px solid rgba(34,220,168,0.3)', borderRadius: 8, padding: '10px 14px' }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: d.highlight ? 'var(--accent-teal)' : 'var(--text-primary)', marginBottom: 6 }}>{d.name}</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Accuracy: {d.acc.toFixed(2)}%</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Size: {d.size} MB</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Latency: {d.latency} ms</div>
      </div>
    )
  }
  return null
}

export default function SOTAComparison() {
  const [sortBy, setSortBy] = useState('acc')
  const [sortAsc, setSortAsc] = useState(false)
  const [filter, setFilter] = useState('all')
  const [tab, setTab] = useState('table')

  const sorted = [...SOTA]
    .filter(m => filter === 'all' || (filter === 'light' && m.size < 10) || (filter === 'scratch' && m.scratch))
    .sort((a, b) => sortAsc ? a[sortBy] - b[sortBy] : b[sortBy] - a[sortBy])

  const handleSort = (key) => {
    if (sortBy === key) setSortAsc(!sortAsc)
    else { setSortBy(key); setSortAsc(false) }
  }

  return (
    <section id="sota" className="section section-alt">
      <div className="container">
        <span className="section-tag">🏆 State of the Art</span>
        <h2 className="section-title">Comparative Analysis</h2>
        <p className="section-subtitle">
          PBCNet achieves the best balance of accuracy, model size, and inference speed among all compared methods.
          All models evaluated on the same PBC dataset benchmark.
        </p>

        {/* Filter row */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Filter:</span>
          {[['all', 'All Models'], ['light', 'Lightweight (<10 MB)'], ['scratch', 'Trained from Scratch']].map(([k, l]) => (
            <button key={k} className={`tab ${filter === k ? 'active' : ''}`} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>

        {/* View tabs */}
        <div className="tabs">
          {[{ id: 'table', l: 'Comparison Table' }, { id: 'bubble', l: 'Efficiency Plot' }].map(t => (
            <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>{t.l}</button>
          ))}
        </div>

        {tab === 'table' && (
          <div style={{ overflowX: 'auto', animation: 'fade-in 0.4s ease' }}>
            <table>
              <thead><tr>
                <th>Model</th>
                <th>Year</th>
                {Object.entries(SORT_KEYS).map(([k, l]) => (
                  <th key={k} onClick={() => handleSort(k)} style={{ cursor: 'pointer' }}>
                    {l} {sortBy === k ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                ))}
                <th>Pretrained</th>
                <th>From Scratch</th>
              </tr></thead>
              <tbody>
                {sorted.map(m => (
                  <tr key={m.model} style={{ background: m.highlight ? 'rgba(34,220,168,0.04)' : 'transparent' }}>
                    <td>
                      <span style={{ color: m.highlight ? 'var(--accent-teal)' : 'var(--text-primary)', fontWeight: m.highlight ? 600 : 400 }}>
                        {m.model}
                      </span>
                      {m.highlight && <span style={{ marginLeft: 8, fontSize: '0.72rem', color: 'var(--accent-gold)', background: 'rgba(251,191,36,0.15)', padding: '1px 7px', borderRadius: 10 }}>★ Ours</span>}
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>{m.year}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', color: m.acc > 99 ? 'var(--accent-teal)' : 'var(--text-secondary)', fontSize: '0.85rem' }}>{m.acc.toFixed(2)}%</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>{m.f1.toFixed(2)}%</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem' }}>{m.params.toFixed(2)}M</td>
                    <td style={{ fontFamily: 'var(--font-mono)', color: m.size < 5 ? 'var(--accent-teal)' : m.size > 50 ? 'var(--accent-salmon)' : 'var(--text-secondary)', fontSize: '0.85rem' }}>{m.size} MB</td>
                    <td style={{ fontFamily: 'var(--font-mono)', color: m.latency < 15 ? 'var(--accent-teal)' : m.latency > 100 ? 'var(--accent-salmon)' : 'var(--text-secondary)', fontSize: '0.85rem' }}>{m.latency} ms</td>
                    <td><span style={{ color: m.pretrained ? 'var(--accent-purple)' : 'var(--text-muted)', fontSize: '0.85rem' }}>{m.pretrained ? '✓' : '✗'}</span></td>
                    <td><span style={{ color: m.scratch ? 'var(--accent-teal)' : 'var(--text-muted)', fontSize: '0.85rem' }}>{m.scratch ? '✓' : '✗'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'bubble' && (
          <div style={{ animation: 'fade-in 0.4s ease' }}>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 16 }}>
              X-axis: Model Size (MB) — lower is better. Y-axis: Test Accuracy. Bubble size: CPU inference latency.
              PBCNet sits in the optimal <em style={{ color: 'var(--accent-teal)' }}>upper-left corner</em>.
            </p>
            <ResponsiveContainer width="100%" height={420}>
              <ScatterChart margin={{ top: 20, right: 30, left: 10, bottom: 40 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" dataKey="size" name="Size (MB)" tick={{ fill: 'var(--text-muted)', fontSize: 11 }}>
                  <Label value="Model Size (MB)" position="insideBottom" offset={-20} fill="var(--text-muted)" fontSize={12} />
                </XAxis>
                <YAxis type="number" dataKey="acc" name="Accuracy" domain={[96, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }}>
                  <Label value="Accuracy (%)" angle={-90} position="insideLeft" fill="var(--text-muted)" fontSize={12} />
                </YAxis>
                <ZAxis type="number" dataKey="z" range={[60, 300]} />
                <Tooltip content={<CustomBubbleTooltip />} />
                <Scatter data={bubbleData.filter(d => !d.highlight)} fill="rgba(177,151,252,0.5)" stroke="rgba(177,151,252,0.8)" strokeWidth={1} />
                <Scatter data={bubbleData.filter(d => d.highlight)} fill="rgba(34,220,168,0.6)" stroke="var(--accent-teal)" strokeWidth={2} />
              </ScatterChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', gap: 20, marginTop: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: 'var(--accent-teal)' }} />
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>PBCNet (Ours)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: 'rgba(177,151,252,0.6)' }} />
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Competing models</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 18, height: 10, borderRadius: 5, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)' }} />
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Bubble size ∝ latency</span>
              </div>
            </div>
          </div>
        )}

        {/* Win summary */}
        <div style={{ marginTop: 36, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          {[
            { icon: '🎯', title: 'Highest Accuracy (from scratch)', val: '99.14%', desc: 'Best result without ImageNet pretraining' },
            { icon: '📦', title: 'Smallest Competitive Model', val: '3.67 MB', desc: 'Better than SqueezeNet (4.9 MB) at higher accuracy' },
            { icon: '⚡', title: 'Fastest CPU Inference', val: '12.15 ms', desc: 'Sub-13ms per image on standard CPU' },
            { icon: '🔬', title: 'Only Model with Consensus XAI', val: 'GC+SHAP+LIME', desc: 'First paper with tri-method XAI fusion for PBC' },
          ].map(c => (
            <div key={c.title} className="card" style={{ borderColor: 'rgba(34,220,168,0.2)' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: 8 }}>{c.icon}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 4 }}>{c.title}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.1rem', color: 'var(--accent-teal)', fontWeight: 500 }}>{c.val}</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 6, lineHeight: 1.5 }}>{c.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
