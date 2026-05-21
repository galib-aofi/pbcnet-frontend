import { useState } from 'react'

const CELLS = [
  {
    name: 'Basophil', emoji: '🔵', color: '#b197fc', count: '~800',
    pct: '<1%', size: '10–14 µm',
    nucleus: 'S-shaped or bilobed, often obscured by granules',
    granules: 'Large, dark purple (basophilic) granules in cytoplasm',
    function: 'Releases histamine and heparin; involved in allergic responses',
    clinical: 'Basophilia: allergic reactions, CML, hypothyroidism. Basopenia: acute infections.',
    pbc_accuracy: 99.50,
    morpho_keys: ['Dark purple granules', 'Obscured nucleus', 'Large cell body'],
  },
  {
    name: 'Eosinophil', emoji: '🔴', color: '#fb8072', count: '~900',
    pct: '1–4%', size: '12–17 µm',
    nucleus: 'Bilobed, pink-staining',
    granules: 'Large, refractile eosinophilic (pink-orange) granules',
    function: 'Fights parasitic infections; modulates allergic reactions',
    clinical: 'Eosinophilia: parasitic infection, allergy, asthma, drug reaction. Eosinopenia: acute stress.',
    pbc_accuracy: 99.70,
    morpho_keys: ['Bilobed nucleus', 'Pink-orange granules', 'Uniform size'],
  },
  {
    name: 'Erythroblast', emoji: '🟡', color: '#fbbf24', count: '~1,200',
    pct: 'Rare in peripheral blood', size: '14–19 µm',
    nucleus: 'Large, round, deeply basophilic; coarse chromatin',
    granules: 'Minimal cytoplasm; no granules',
    function: 'Immature red blood cell precursor; found in pathological states',
    clinical: 'Indicates erythroblastosis, hemolytic anemia, severe hemorrhage, leukemia.',
    pbc_accuracy: 99.20,
    morpho_keys: ['Large round nucleus', 'Scant cytoplasm', 'Deep blue staining'],
  },
  {
    name: 'Immature Granulocyte', emoji: '🔷', color: '#60a5fa', count: '~1,600',
    pct: '<3% in normal blood', size: '12–18 µm',
    nucleus: 'Band-shaped, horseshoe or partially segmented',
    granules: 'Fine mixed granules (neutrophilic and primary)',
    function: 'Precursor to mature neutrophils; released during severe infection',
    clinical: 'Left shift: sepsis, CML, severe bacterial infection, bone marrow stimulation.',
    pbc_accuracy: 99.00,
    morpho_keys: ['Band-shaped nucleus', 'Partial segmentation', 'Fine granules'],
  },
  {
    name: 'Lymphocyte', emoji: '🟢', color: '#34d399', count: '~2,200',
    pct: '20–40%', size: '7–18 µm',
    nucleus: 'Large, round to slightly indented; dense chromatin',
    granules: 'Scant cytoplasm; may have azurophilic granules (large lymphocyte)',
    function: 'Adaptive immunity: B cells (antibodies), T cells (cell-mediated immunity), NK cells',
    clinical: 'Lymphocytosis: viral infections (EBV, CMV), CLL. Lymphopenia: HIV, immunosuppression.',
    pbc_accuracy: 98.95,
    morpho_keys: ['Large nucleus/cell ratio', 'Scant cytoplasm', 'Dense chromatin'],
  },
  {
    name: 'Monocyte', emoji: '🟣', color: '#f472b6', count: '~1,800',
    pct: '2–8%', size: '15–30 µm',
    nucleus: 'Kidney or horseshoe-shaped; folded chromatin',
    granules: 'Abundant grey-blue cytoplasm; fine azurophilic granules; vacuoles',
    function: 'Phagocytosis, antigen presentation; differentiates into macrophages/dendritic cells',
    clinical: 'Monocytosis: TB, endocarditis, CMML. Monocytopenia: hairy cell leukemia.',
    pbc_accuracy: 99.40,
    morpho_keys: ['Kidney-shaped nucleus', 'Abundant cytoplasm', 'Vacuoles present'],
  },
  {
    name: 'Neutrophil', emoji: '🟤', color: '#a3e635', count: '~2,200',
    pct: '50–70%', size: '12–15 µm',
    nucleus: 'Multi-lobed (3–5 lobes) connected by thin filaments',
    granules: 'Fine pink (neutral) granules; primary and secondary types',
    function: 'First responder to bacterial infection; phagocytosis and oxidative burst',
    clinical: 'Neutrophilia: bacterial infection, steroids, CML. Neutropenia: chemotherapy, aplastic anemia.',
    pbc_accuracy: 99.00,
    morpho_keys: ['3–5 nuclear lobes', 'Fine pink granules', 'Most abundant WBC'],
  },
  {
    name: 'Platelet', emoji: '⚪', color: '#22dca8', count: '~1,800',
    pct: '~150,000–400,000/µL', size: '2–4 µm',
    nucleus: 'Anucleate (no nucleus)',
    granules: 'Alpha and dense granules; appear as small dark dots',
    function: 'Primary hemostasis; platelet plug formation; releases clotting factors',
    clinical: 'Thrombocytopenia: ITP, DIC, leukemia. Thrombocytosis: iron deficiency, inflammation, CML.',
    pbc_accuracy: 99.70,
    morpho_keys: ['No nucleus', 'Very small size', 'Dark internal granules'],
  },
]

export default function CellAtlas() {
  const [selected, setSelected] = useState(CELLS[6]) // Neutrophil default
  const [tab, setTab] = useState('morphology')

  return (
    <section id="atlas" className="section">
      <div className="container">
        <span className="section-tag">🩸 Educational Resource</span>
        <h2 className="section-title">Peripheral Blood Cell Atlas</h2>
        <p className="section-subtitle">
          An interactive morphological guide to all 8 cell classes in the PBCNet dataset. Each entry links
          clinical significance to the specific morphological features PBCNet uses for classification.
        </p>

        <div className="grid-2" style={{ alignItems: 'start', gap: 36 }}>

          {/* Cell selector grid */}
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
              {CELLS.map(c => (
                <button key={c.name}
                  onClick={() => setSelected(c)}
                  style={{
                    padding: '14px 16px', borderRadius: 12, textAlign: 'left',
                    cursor: 'pointer', fontFamily: 'var(--font-body)',
                    border: `1.5px solid ${selected.name === c.name ? c.color : 'var(--border)'}`,
                    background: selected.name === c.name ? `${c.color}12` : 'var(--bg-card)',
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 500, color: selected.name === c.name ? c.color : 'var(--text-primary)', marginBottom: 3 }}>{c.name}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{c.pct}</div>
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: c.color, background: `${c.color}15`, padding: '2px 8px', borderRadius: 10, marginTop: 2 }}>
                      {c.pbc_accuracy.toFixed(1)}%
                    </div>
                  </div>
                  {/* mini progress bar */}
                  <div style={{ height: 2, background: 'rgba(255,255,255,0.05)', borderRadius: 1, marginTop: 10 }}>
                    <div style={{ height: '100%', width: `${(c.pbc_accuracy - 98) * 50}%`, background: c.color, borderRadius: 1 }} />
                  </div>
                </button>
              ))}
            </div>

            {/* Dataset distribution bar */}
            <div className="card">
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 14, fontFamily: 'var(--font-mono)', letterSpacing: '0.08em' }}>DATASET DISTRIBUTION (17,093 images)</div>
              {CELLS.map(c => (
                <div key={c.name} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>{c.name}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-muted)' }}>~{c.count}</span>
                  </div>
                  <div style={{ height: 4, background: 'rgba(255,255,255,0.05)', borderRadius: 2 }}>
                    <div style={{ height: '100%', width: `${parseInt(c.count.replace(/,/g,'').replace('~','')) / 23 }%`, background: c.color, borderRadius: 2, opacity: 0.75 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Detail panel */}
          <div key={selected.name} style={{ position: 'sticky', top: 90, animation: 'fade-in 0.3s ease' }}>
            <div className="card" style={{ borderColor: `${selected.color}40`, marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: selected.color, letterSpacing: '0.12em', marginBottom: 6 }}>CELL TYPE</div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 600, color: 'var(--text-primary)' }}>{selected.name}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>Normal peripheral blood: {selected.pct}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1.5rem', color: selected.color }}>{selected.pbc_accuracy}%</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>PBCNet F1</div>
                </div>
              </div>

              <div className="tabs" style={{ marginBottom: 24 }}>
                {[{ id: 'morphology', l: 'Morphology' }, { id: 'clinical', l: 'Clinical' }, { id: 'model', l: 'AI Features' }].map(t => (
                  <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>{t.l}</button>
                ))}
              </div>

              {tab === 'morphology' && (
                <div style={{ animation: 'fade-in 0.3s ease' }}>
                  {[
                    ['Cell Size', selected.size],
                    ['Nucleus', selected.nucleus],
                    ['Granules / Cytoplasm', selected.granules],
                    ['Function', selected.function],
                  ].map(([k, v]) => (
                    <div key={k} style={{ marginBottom: 16, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
                      <div style={{ fontSize: '0.72rem', color: selected.color, fontFamily: 'var(--font-mono)', letterSpacing: '0.08em', marginBottom: 5 }}>{k.toUpperCase()}</div>
                      <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>{v}</div>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'clinical' && (
                <div style={{ animation: 'fade-in 0.3s ease' }}>
                  <div style={{ padding: 16, borderRadius: 10, background: 'rgba(255,255,255,0.03)', marginBottom: 16 }}>
                    <div style={{ fontSize: '0.72rem', color: selected.color, fontFamily: 'var(--font-mono)', letterSpacing: '0.08em', marginBottom: 8 }}>CLINICAL SIGNIFICANCE</div>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.75 }}>{selected.clinical}</p>
                  </div>
                  <div style={{ padding: '12px 16px', borderRadius: 8, background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--accent-gold)', marginBottom: 6 }}>⚠️ Clinical Disclaimer</div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>PBCNet is a research model. Clinical interpretation requires certified pathologist review. This tool is for educational and research purposes only.</p>
                  </div>
                </div>
              )}

              {tab === 'model' && (
                <div style={{ animation: 'fade-in 0.3s ease' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 14, fontFamily: 'var(--font-mono)' }}>KEY DISCRIMINATIVE FEATURES (via XAI)</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
                    {selected.morpho_keys.map(k => (
                      <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderRadius: 8, background: `${selected.color}10`, border: `1px solid ${selected.color}25` }}>
                        <div style={{ width: 6, height: 6, borderRadius: '50%', background: selected.color, flexShrink: 0 }} />
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{k}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ padding: 16, borderRadius: 10, background: 'rgba(34,220,168,0.05)', border: '1px solid var(--border)' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-teal)', marginBottom: 8 }}>MODEL PERFORMANCE</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      {[['F1-Score', `${selected.pbc_accuracy}%`], ['Uncertainty', 'Very Low'], ['XAI Method', 'Consensus'], ['Validation', '5-Fold CV']].map(([k, v]) => (
                        <div key={k}>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{k}</div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem', color: 'var(--accent-teal)', marginTop: 2 }}>{v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
