import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'

const FEW_SHOT_DATA = [
  { k: 1,   acc: 98.78 },
  { k: 5,   acc: 98.95 },
  { k: 10,  acc: 99.01 },
  { k: 20,  acc: 99.04 },
  { k: 30,  acc: 99.07 },
  { k: 50,  acc: 99.09 },
  { k: 75,  acc: 99.11 },
  { k: 100, acc: 99.12 },
]

const MC_SAMPLES = [
  { cls: 'Basophil',   unc: 0.0041, color: '#b197fc' },
  { cls: 'Eosinophil', unc: 0.0035, color: '#fb8072' },
  { cls: 'Erythrob.',  unc: 0.0082, color: '#fbbf24' },
  { cls: 'IG',         unc: 0.0121, color: '#60a5fa' },
  { cls: 'Lymphocyte', unc: 0.0058, color: '#34d399' },
  { cls: 'Monocyte',   unc: 0.0044, color: '#f472b6' },
  { cls: 'Neutrophil', unc: 0.0074, color: '#a3e635' },
  { cls: 'Platelet',   unc: 0.0029, color: '#22dca8' },
]

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: 'rgba(8,13,34,0.95)', border: '1px solid rgba(34,220,168,0.3)', borderRadius: 8, padding: '10px 14px' }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>k = {label} shots</div>
        {payload.map(p => (
          <div key={p.name} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--accent-teal)' }}>
            Accuracy: {typeof p.value === 'number' ? p.value.toFixed(2) : (p.value ?? '—')}%
          </div>
        ))}
      </div>
    )
  }
  return null
}

export default function FewShotUncertainty() {
  return (
    <section id="fewshot" className="section">
      <div className="container">
        <span className="section-tag">🧠 Representation Learning</span>
        <h2 className="section-title">Few-Shot Evaluation & Uncertainty</h2>
        <p className="section-subtitle">
          Few-shot evaluation using prototypical networks demonstrates PBCNet's strong representation
          quality — reaching 98.78% accuracy with only 1 sample per class, stabilizing near 99% at 5+ shots.
        </p>

        <div className="grid-2" style={{ gap: 36, alignItems: 'start' }}>
          <div>
            <div className="card" style={{ marginBottom: 20 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 16 }}>
                PROTOTYPICAL FEW-SHOT ACCURACY vs. SHOTS (k)
              </div>
              <div style={{ display: 'flex', gap: 24, marginBottom: 20 }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', color: 'var(--accent-teal)' }}>98.78%</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>1-shot accuracy</div>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', color: 'var(--accent-purple)' }}>~99.00%</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Plateau at 5+ shots</div>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.4rem', color: 'var(--accent-gold)' }}>99.14%</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Full-data accuracy</div>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={FEW_SHOT_DATA} margin={{ top: 5, right: 20, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="k" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} label={{ value: 'Shots (k)', position: 'insideBottom', offset: -10, fill: 'var(--text-muted)', fontSize: 11 }} />
                  <YAxis domain={[98, 99.5]} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                  <Tooltip content={<CustomTooltip />} />
                  <ReferenceLine y={99.14} stroke="rgba(251,191,36,0.5)" strokeDasharray="5 5" label={{ value: 'Full-data 99.14%', fill: 'var(--accent-gold)', fontSize: 10, position: 'right' }} />
                  <Line dataKey="acc" name="Few-shot Accuracy" stroke="var(--accent-teal)" strokeWidth={2.5} dot={{ fill: 'var(--accent-teal)', r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 12 }}>INTERPRETATION</div>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.75, marginBottom: 12 }}>
                The rapid rise from 1-shot (98.78%) to plateau confirms well-structured feature space. Class prototypes are formed accurately even from a single sample, validating genuine morphological representation learning over dataset memorization.
              </p>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.75 }}>
                The narrow gap (0.36%) between 1-shot and full-data accuracy indicates compact, discriminative embeddings that generalize robustly with minimal support.
              </p>
            </div>
          </div>

          <div>
            <div className="card" style={{ marginBottom: 20 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 16 }}>
                MC DROPOUT UNCERTAINTY (sigma squared) PER CLASS — T=50 PASSES
              </div>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: 20 }}>
                All classes show very low variance, indicating reliable, confident predictions suitable for clinical triage workflows.
              </p>

              {MC_SAMPLES.map(s => (
                <div key={s.cls} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{s.cls}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: s.color }}>sigma2 = {s.unc.toFixed(4)}</span>
                  </div>
                  <div style={{ height: 6, background: 'rgba(255,255,255,0.05)', borderRadius: 3 }}>
                    <div style={{ height: '100%', width: `${(s.unc / 0.015) * 100}%`, background: s.color, borderRadius: 3, opacity: 0.75 }} />
                  </div>
                </div>
              ))}

              <div style={{ marginTop: 20, padding: '12px 16px', borderRadius: 8, background: 'rgba(34,220,168,0.05)', border: '1px solid var(--border)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {[['T (MC passes)', '50'], ['Dropout (head)', 'p = 0.35'], ['Dropout (pre-linear)', 'p = 0.175'], ['Clinical threshold', 'σ² < 0.05']].map(([k, v]) => (
                    <div key={k}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{k}</div>
                      <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-teal)', fontSize: '0.9rem', marginTop: 3 }}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card" style={{ borderColor: 'rgba(177,151,252,0.3)', background: 'rgba(177,151,252,0.05)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-purple)', letterSpacing: '0.1em', marginBottom: 12 }}>CLINICAL TRIAGE WORKFLOW</div>
              {[
                { range: 'sigma2 < 0.02', label: 'Auto-approve', desc: 'High confidence — accept prediction without expert review', color: '#22dca8' },
                { range: '0.02 – 0.05', label: 'Flagged', desc: 'Borderline — flag for pathologist spot-check', color: '#fbbf24' },
                { range: 'sigma2 > 0.05', label: 'Expert Required', desc: 'Low confidence — mandatory expert review before reporting', color: '#fb8072' },
              ].map(r => (
                <div key={r.range} style={{ display: 'flex', gap: 12, padding: '10px 14px', borderRadius: 8, background: r.color + '0A', border: '1px solid ' + r.color + '20', marginBottom: 10 }}>
                  <div style={{ minWidth: 90 }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.70rem', color: r.color }}>{r.range}</div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 600, color: r.color, marginTop: 2 }}>{r.label}</div>
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{r.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
