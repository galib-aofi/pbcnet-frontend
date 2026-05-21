import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts'

const VARIANTS = [
  {
    id: 'full',
    label: 'Full PBCNet (SWA)',
    color: '#22dca8',
    acc: 99.14, f1: 99.32, auc: 99.98, size: 3.67, speed: 12.15,
    note: 'All components enabled. Trained 80 epochs + 20 SWA epochs. Reference baseline.',
  },
  {
    id: 'no_se',
    label: 'w/o SE Blocks',
    color: '#fb8072',
    acc: 98.75, f1: 98.92, auc: 99.97, size: 3.61, speed: 11.90,
    note: 'Removing squeeze-and-excitation attention: −0.31% accuracy, −0.35% F1. Channel importance weighting is critical for morphological discrimination.',
  },
  {
    id: 'no_res',
    label: 'w/o Residual',
    color: '#fbbf24',
    acc: 98.56, f1: 98.72, auc: 99.95, size: 3.65, speed: 12.05,
    note: 'Removing residual skip connections: −0.51% accuracy, −0.55% F1. Skip connections are the third most impactful component.',
  },
  {
    id: 'no_ds',
    label: 'w/o DS Conv',
    color: '#b197fc',
    acc: 98.75, f1: 98.92, auc: 99.98, size: 3.63, speed: 11.85,
    note: 'Replacing depthwise separable convolutions with standard conv: −0.31% accuracy. Equal impact to SE removal, but DS Conv provides the 8−9× parameter efficiency advantage.',
  },
  {
    id: 'no_aug',
    label: 'w/o Mixup+CutMix',
    color: '#60a5fa',
    acc: 98.32, f1: 98.44, auc: 99.93, size: 3.67, speed: 12.15,
    note: 'Without Mixup+CutMix augmentation: −0.74% accuracy, −0.83% F1. Second-highest impact component.',
  },
  {
    id: 'no_ls',
    label: 'w/o Label Smoothing',
    color: '#f472b6',
    acc: 98.21, f1: 98.27, auc: 99.97, size: 3.67, speed: 12.15,
    note: 'Without label smoothing (ε=0.1): −0.86% accuracy, −1.00% F1. Highest single-component impact in the ablation study.',
  },
]

const TRAINING_CURVES = [
  { epoch: 1,  full: 72.1, no_se: 68.4, no_res: 64.2, no_ds: 69.0, no_aug: 71.3, no_ls: 70.5 },
  { epoch: 10, full: 91.4, no_se: 88.2, no_res: 86.1, no_ds: 89.0, no_aug: 89.7, no_ls: 88.5 },
  { epoch: 20, full: 96.2, no_se: 93.8, no_res: 92.5, no_ds: 94.5, no_aug: 94.4, no_ls: 93.2 },
  { epoch: 30, full: 97.8, no_se: 95.9, no_res: 95.2, no_ds: 96.2, no_aug: 96.1, no_ls: 95.5 },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'rgba(8,13,34,0.95)', border: '1px solid rgba(34,220,168,0.3)', borderRadius: 8, padding: '10px 14px' }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>{label}</div>
        {payload.map(p => (
          <div key={p.name} style={{ fontSize: '0.82rem', color: p.color, fontFamily: 'var(--font-mono)' }}>
            {p.name}: {typeof p.value === 'number' ? p.value.toFixed(2) : p.value}
          </div>
        ))}
      </div>
    )
  }
  return null
}

export default function AblationStudy() {
  const [toggled, setToggled] = useState({ full: true, no_se: true, no_res: true, no_ds: true, no_aug: true, no_ls: false })
  const [tab, setTab] = useState('bar')

  const active = VARIANTS.filter(v => toggled[v.id])

  const barData = active.map(v => ({
    name: v.label.replace('w/o ', '−'),
    Accuracy: v.acc,
    'F1-Score': v.f1,
    color: v.color,
  }))

  const radarData = [
    { metric: 'Accuracy', ...Object.fromEntries(active.map(v => [v.id, v.acc])) },
    { metric: 'F1-Score', ...Object.fromEntries(active.map(v => [v.id, v.f1])) },
    { metric: 'AUC', ...Object.fromEntries(active.map(v => [v.id, v.auc])) },
    { metric: 'Compactness', ...Object.fromEntries(active.map(v => [v.id, Math.max(0, 100 - v.size * 2)])) },
    { metric: 'Speed', ...Object.fromEntries(active.map(v => [v.id, Math.max(0, 100 - v.speed)])) },
  ]

  return (
    <section id="ablation" className="section section-alt">
      <div className="container">
        <span className="section-tag">🎯 Ablation Study</span>
        <h2 className="section-title">Component-Level Analysis</h2>
        <p className="section-subtitle">
          Each ablation variant was trained for 30 epochs with identical hyperparameters (same seed, optimizer,
          learning rate schedule, and dataset split). The full PBCNet was trained for 80 + 20 SWA epochs.
          Negative delta = removing that component hurts performance.
        </p>

        {/* Toggle buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 32 }}>
          {VARIANTS.map(v => (
            <button key={v.id}
              onClick={() => {
                if (v.id === 'full') return // always keep full visible
                setToggled(prev => ({ ...prev, [v.id]: !prev[v.id] }))
              }}
              style={{
                padding: '7px 16px', borderRadius: 20, fontSize: '0.82rem', fontWeight: 500,
                cursor: v.id === 'full' ? 'not-allowed' : 'pointer',
                fontFamily: 'var(--font-body)',
                border: `1px solid ${toggled[v.id] ? v.color : 'var(--border)'}`,
                background: toggled[v.id] ? `${v.color}18` : 'transparent',
                color: toggled[v.id] ? v.color : 'var(--text-muted)',
                transition: 'all 0.2s',
                display: 'flex', alignItems: 'center', gap: 6,
              }}
            >
              <span>{toggled[v.id] ? '●' : '○'}</span>
              {v.label}
            </button>
          ))}
        </div>

        {/* Chart tabs */}
        <div className="tabs">
          {[{ id: 'bar', l: 'Bar Comparison' }, { id: 'radar', l: 'Radar Chart' }, { id: 'curve', l: 'Training Curves' }, { id: 'table', l: 'Detail Table' }].map(t => (
            <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>{t.l}</button>
          ))}
        </div>

        {/* Bar chart */}
        {tab === 'bar' && (
          <div style={{ animation: 'fade-in 0.4s ease' }}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={active.map(v => ({ name: v.label.replace('w/o ', '−').replace('PBCNet (Full)', 'Full'), Accuracy: v.acc, 'F1-Score': v.f1, color: v.color }))} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} angle={-15} textAnchor="end" />
                <YAxis domain={[97, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                <Bar dataKey="Accuracy" fill="#22dca8" radius={[4,4,0,0]} opacity={0.85} />
                <Bar dataKey="F1-Score" fill="#b197fc" radius={[4,4,0,0]} opacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Radar chart */}
        {tab === 'radar' && (
          <div style={{ animation: 'fade-in 0.4s ease' }}>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 16 }}>Compactness = 100 − (size × 2). Speed = 100 − latency_ms. Higher is better on all axes.</p>
            <ResponsiveContainer width="100%" height={380}>
              <RadarChart data={radarData} margin={{ top: 20, right: 40, left: 40, bottom: 20 }}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                <PolarRadiusAxis angle={90} domain={[85, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 9 }} />
                {active.map(v => (
                  <Radar key={v.id} name={v.label} dataKey={v.id} stroke={v.color} fill={v.color} fillOpacity={0.12} strokeWidth={2} />
                ))}
                <Legend wrapperStyle={{ fontSize: 12, color: 'var(--text-secondary)' }} />
                <Tooltip content={<CustomTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Training curves */}
        {tab === 'curve' && (
          <div style={{ animation: 'fade-in 0.4s ease' }}>
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={TRAINING_CURVES} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="epoch" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} label={{ value: 'Epoch', position: 'insideBottom', offset: -5, fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis domain={[60, 100]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} label={{ value: 'Val Acc (%)', angle: -90, position: 'insideLeft', fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11, color: 'var(--text-secondary)' }} />
                {active.map(v => (
                  <Bar key={v.id} dataKey={v.id} name={v.label} fill={v.color} opacity={v.id === 'full' ? 0.9 : 0.55} radius={[2,2,0,0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Detail table */}
        {tab === 'table' && (
          <div style={{ animation: 'fade-in 0.4s ease', overflowX: 'auto' }}>
            <table>
              <thead><tr>
                {['Variant', 'Accuracy', 'Macro F1', 'Macro AUC', 'Size (MB)', 'Latency (ms)', 'Δ Accuracy', 'Key Impact'].map(h => <th key={h}>{h}</th>)}
              </tr></thead>
              <tbody>
                {VARIANTS.map(v => {
                  const full = VARIANTS[0]
                  const delta = v.id === 'full' ? 0 : v.acc - full.acc
                  return (
                    <tr key={v.id} style={{ opacity: toggled[v.id] ? 1 : 0.35 }}>
                      <td><span style={{ color: v.color, fontWeight: v.id === 'full' ? 600 : 400 }}>{v.label}</span></td>
                      <td style={{ fontFamily: 'var(--font-mono)', color: v.id === 'full' ? 'var(--accent-teal)' : 'var(--text-secondary)' }}>{v.acc.toFixed(2)}%</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{v.f1.toFixed(2)}%</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{v.auc.toFixed(2)}%</td>
                      <td style={{ fontFamily: 'var(--font-mono)', color: v.size > 10 ? 'var(--accent-salmon)' : 'var(--text-secondary)' }}>{v.size}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', color: v.speed > 20 ? 'var(--accent-salmon)' : 'var(--text-secondary)' }}>{v.speed}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', color: delta === 0 ? 'var(--accent-gold)' : 'var(--accent-salmon)' }}>
                        {delta === 0 ? '—' : `${delta.toFixed(2)}%`}
                      </td>
                      <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)', maxWidth: 200 }}>{v.note}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Impact summary cards */}
        {/* Component Importance Ranking */}
        <div style={{ marginTop: 40 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-muted)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 20 }}>
            Component Importance Ranking
          </div>
          <div className="card" style={{ padding: '24px 28px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { rank: 1, comp: 'Label Smoothing', accDrop: '−0.86%', f1Drop: '−1.00%', barW: 86 },
                { rank: 2, comp: 'Mixup + CutMix', accDrop: '−0.74%', f1Drop: '−0.83%', barW: 74 },
                { rank: 3, comp: 'Residual Connections', accDrop: '−0.51%', f1Drop: '−0.55%', barW: 51 },
                { rank: 4, comp: 'SE Attention Blocks', accDrop: '−0.31%', f1Drop: '−0.35%', barW: 31 },
                { rank: 5, comp: 'DS Convolutions', accDrop: '−0.31%', f1Drop: '−0.35%', barW: 31 },
              ].map(r => (
                <div key={r.rank} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--text-muted)', minWidth: 20 }}>#{r.rank}</span>
                  <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', minWidth: 170 }}>{r.comp}</span>
                  <div style={{ flex: 1, height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: `${r.barW}%`, background: 'linear-gradient(90deg, var(--accent-salmon), rgba(251,128,114,0.5))', borderRadius: 3, transition: 'width 0.8s ease' }} />
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: 'var(--accent-salmon)', minWidth: 54, textAlign: 'right' }}>{r.accDrop}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: 'var(--accent-salmon)', minWidth: 52, textAlign: 'right' }}>{r.f1Drop}</span>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 24, marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Bar width = relative accuracy drop · </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-salmon)' }}>Acc Drop</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-salmon)' }}>F1 Drop</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
