/**
 * PathologyReport.jsx
 *
 * Professional pathology-style medical report component.
 * Renders a full on-screen formatted report AND generates a downloadable PDF.
 *
 * Props:
 *   results   – Array of inference result objects from the backend
 *   previews  – Array of { id, preview (blob URL), filename } objects
 *   threshold – Confidence threshold used (0–1)
 *   onClose   – Callback to close / go back
 *
 * Fixes applied:
 *   HIGH-3:  Training image count standardised to 17,093 throughout
 *   LOW-4:   iOS Safari PDF fallback — opens in new tab with user guidance
 */

import { useState, useRef, useEffect, useMemo } from 'react'

// ── API ───────────────────────────────────────────────────────────────────────
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// ── Cell data ────────────────────────────────────────────────────────────────

const ALL_CLASSES = [
  'basophil', 'eosinophil', 'erythroblast', 'ig',
  'lymphocyte', 'monocyte', 'neutrophil', 'platelet',
]

const CELL_INFO = {
  basophil: {
    display:   'Basophil',
    role:      'Inflammatory / Allergic Response',
    desc:      'Basophils are rare granulocytes constituting less than 1% of circulating leukocytes. They release histamine and heparin upon activation and play a central role in IgE-mediated hypersensitivity and allergic reactions.',
    clinical:  'Elevated counts may indicate chronic myeloid leukemia, allergic disease, or hypothyroidism.',
    normal:    '0–1% of WBC differential',
  },
  eosinophil: {
    display:   'Eosinophil',
    role:      'Allergic / Antiparasitic Response',
    desc:      'Eosinophils are bilobed granulocytes characterised by prominent red-staining granules under Giemsa stain. They are recruited to sites of allergic inflammation and parasitic infection, releasing cytotoxic granule proteins.',
    clinical:  'Eosinophilia commonly indicates hypersensitivity conditions, helminthic infections, or eosinophilic disorders.',
    normal:    '1–4% of WBC differential',
  },
  erythroblast: {
    display:   'Erythroblast',
    role:      'Erythroid Precursor',
    desc:      'Erythroblasts are nucleated red blood cell precursors not normally found in peripheral blood of healthy adults. Their presence indicates accelerated erythropoiesis or disrupted bone marrow architecture.',
    clinical:  'Associated with hemolytic anemia, myelophthisis, extramedullary hematopoiesis, or severe hypoxia.',
    normal:    'Absent in healthy adults',
  },
  ig: {
    display:   'Immature Granulocyte',
    role:      'Granulocytic Left Shift Marker',
    desc:      'Immature granulocytes (bands, metamyelocytes, myelocytes) indicate a left shift in the granulocytic series — premature release from bone marrow in response to increased demand. Morphologically distinct from mature neutrophils by unsegmented or horseshoe-shaped nuclei.',
    clinical:  'Strongly associated with bacterial infection, sepsis, or bone marrow stimulation.',
    normal:    '< 3% of WBC differential',
  },
  lymphocyte: {
    display:   'Lymphocyte',
    role:      'Adaptive Immunity',
    desc:      'Lymphocytes are mononuclear leukocytes and the primary mediators of adaptive immune responses. T lymphocytes drive cell-mediated immunity; B lymphocytes produce antibodies; NK cells mediate innate cytotoxicity. They are the second most common WBC in normal blood.',
    clinical:  'Lymphocytosis suggests viral infection, autoimmune disease, or lymphoproliferative malignancy.',
    normal:    '20–40% of WBC differential',
  },
  monocyte: {
    display:   'Monocyte',
    role:      'Phagocytosis / Immune Surveillance',
    desc:      'Monocytes are large mononuclear phagocytes derived from bone marrow progenitors. They circulate briefly before differentiating into tissue macrophages or dendritic cells, serving as long-term resident immune sentinels.',
    clinical:  'Monocytosis may indicate chronic infection, inflammatory conditions, or monocytic leukemia.',
    normal:    '2–8% of WBC differential',
  },
  neutrophil: {
    display:   'Neutrophil',
    role:      'Primary Innate Defence',
    desc:      'Neutrophils are the most abundant leukocytes in peripheral blood and constitute the first line of innate immune defence. They engulf and destroy bacteria and fungi through phagocytosis, degranulation, and the release of neutrophil extracellular traps (NETs).',
    clinical:  'Neutrophilia strongly indicates acute bacterial infection, inflammatory response, or glucocorticoid therapy.',
    normal:    '50–70% of WBC differential',
  },
  platelet: {
    display:   'Platelet (Thrombocyte)',
    role:      'Haemostasis / Clot Formation',
    desc:      'Platelets are small anucleate cytoplasmic fragments derived from megakaryocytes. They initiate primary haemostasis by adhering to damaged vessel walls, activating, and aggregating to form a platelet plug, subsequently stabilised by the fibrin clot.',
    clinical:  'Thrombocytopenia increases bleeding risk; thrombocytosis may indicate reactive states or myeloproliferative disease.',
    normal:    '150,000–400,000 per µL',
  },
}

// One-line clinical interpretation per predicted class — shown per image in the findings table
const SHORT_INTERP = {
  basophil:     'Rare granulocyte; elevated counts may indicate allergic or myeloproliferative disease.',
  eosinophil:   'Associated with allergic reactions and parasitic infections; review clinical history.',
  erythroblast: 'Nucleated RBC precursor — abnormal in peripheral blood; suggests haematological stress.',
  ig:           'Immature granulocyte (left shift) — commonly indicates acute infection or sepsis response.',
  lymphocyte:   'Central to adaptive immunity; lymphocytosis suggests viral infection or lymphoproliferative process.',
  monocyte:     'Large phagocyte; monocytosis may indicate chronic infection or inflammatory condition.',
  neutrophil:   'Primary antibacterial effector; neutrophilia strongly suggests acute bacterial infection.',
  platelet:     'Critical for haemostasis; abnormal counts warrant platelet function assessment.',
  uncertain:    'Prediction confidence below threshold — manual pathologist review required.',
}


// ── Utilities ────────────────────────────────────────────────────────────────

function generateReportId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'
  let id = 'PBC-'
  for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * chars.length)]
  return id
}

function formatTimestamp(date) {
  return date.toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  }) + ' — ' + date.toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit', hour12: true,
  })
}

function computeReportData(results, threshold) {
  const successful  = results.filter(r => !r.error && !r.uncertain)
  const uncertain   = results.filter(r => !r.error && r.uncertain)
  const failed      = results.filter(r => r.error)

  // Detected classes (unique)
  const detectedMap = {}
  successful.forEach(r => {
    const cls = r.predicted_class
    if (!detectedMap[cls]) detectedMap[cls] = []
    detectedMap[cls].push(r)
  })

  const detected = Object.keys(detectedMap).sort()
  const missing  = ALL_CLASSES.filter(c => !detectedMap[c])

  // Confidence stats
  const confidences = successful.map(r => r.confidence * 100)
  const minConf = confidences.length ? Math.min(...confidences).toFixed(2) : 'N/A'
  const maxConf = confidences.length ? Math.max(...confidences).toFixed(2) : 'N/A'
  const avgConf = confidences.length
    ? (confidences.reduce((a, b) => a + b, 0) / confidences.length).toFixed(2)
    : 'N/A'

  // Overall interpretation paragraph — HIGH-3: standardised to 17,093
  const totalImages = results.length
  const nDetected   = detected.length
  const detectedNames = detected.map(d => CELL_INFO[d]?.display || d).join(', ')

  let interpretation = `AI-assisted analysis of ${totalImages} peripheral blood cell image${totalImages !== 1 ? 's' : ''} was performed using PBCNet (v1.0), a lightweight custom convolutional neural network comprising 940,808 trainable parameters, trained from scratch on 17,093 microscopic images spanning 8 morphological blood cell classes. `

  if (successful.length === 0) {
    interpretation += 'No high-confidence classifications were obtained from the submitted sample set. All images either failed processing or fell below the configured confidence threshold. Manual expert review of the original microscopy images is strongly advised.'
  } else {
    interpretation += `The submitted sample set yielded ${successful.length} high-confidence classification${successful.length !== 1 ? 's' : ''} above the configured threshold of ${Math.round(threshold * 100)}%. `

    if (nDetected === 1) {
      interpretation += `A single cell type was identified: ${detectedNames}. `
    } else {
      interpretation += `${nDetected} distinct cell types were identified across the submitted images: ${detectedNames}. `
    }

    interpretation += `Model confidence ranged from ${minConf}% to ${maxConf}% (mean: ${avgConf}%), consistent with the expected performance envelope of PBCNet on the PBC_dataset_normal_DIB benchmark (99.14% test accuracy, 99.32% macro F1-score). `

    if (uncertain.length > 0) {
      interpretation += `${uncertain.length} image${uncertain.length !== 1 ? 's were' : ' was'} flagged as uncertain — the model's maximum class probability did not reach the confidence threshold. These samples should be reviewed manually. `
    }

    if (failed.length > 0) {
      interpretation += `${failed.length} image${failed.length !== 1 ? 's' : ''} could not be processed due to technical errors. `
    }

    interpretation += 'It is emphasised that these findings represent AI-assisted morphological pattern recognition and do not constitute a clinical diagnosis. Formal haematological interpretation by a qualified pathologist remains necessary for clinical decision-making.'
  }

  return { successful, uncertain, failed, detected, detectedMap, missing, minConf, maxConf, avgConf, interpretation }
}

// ── Image → base64 (for PDF embedding) ──────────────────────────────────────

async function blobToBase64(blobUrl, maxSize = 80) {
  // Do NOT set crossOrigin on blob URLs — they are same-origin by definition
  // and setting crossOrigin can cause canvas taint in Firefox/Safari.
  return new Promise(resolve => {
    const img = new Image()
    // Timeout fallback: resolve null if onload/onerror never fires (e.g. corrupt URL)
    const timeout = setTimeout(() => resolve(null), 8000)
    img.onload = () => {
      clearTimeout(timeout)
      try {
        const canvas = document.createElement('canvas')
        const scale  = maxSize / Math.max(img.width, img.height, 1)
        canvas.width  = Math.max(1, Math.round(img.width  * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.75))
      } catch {
        resolve(null)
      }
    }
    img.onerror = () => { clearTimeout(timeout); resolve(null) }
    img.src = blobUrl
  })
}

// ── iOS detection ─────────────────────────────────────────────────────────────
function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream
}

// ── On-screen Report Component ────────────────────────────────────────────────

const CONF_COLOR = conf => {
  if (conf >= 95) return '#22dca8'
  if (conf >= 80) return '#fbbf24'
  return '#fb8072'
}

export default function PathologyReport({ results, previews, threshold, onClose }) {
  const [pdfLoading, setPdfLoading] = useState(false)
  const [pdfDone,    setPdfDone]    = useState(false)
  const [pdfError,   setPdfError]   = useState(false)
  const [iosHint,    setIosHint]    = useState(false)
  const reportRef = useRef(null)

  const reportId    = useRef(generateReportId()).current
  const timestamp   = useRef(formatTimestamp(new Date())).current
  const reportData  = computeReportData(results, threshold)
  const { successful, uncertain, failed, detected, detectedMap, missing, minConf, maxConf, avgConf, interpretation } = reportData

  // Lock background scroll and handle Escape key while modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const previewMap = useMemo(() => {
    const m = {}
    previews.forEach(p => { m[p.id] = p })
    return m
  }, [previews])

  // LOW-4: iOS Safari PDF fallback — programmatic download is unsupported on iOS;
  // open the blob URL in a new tab so the user can long-press → Save to Files.
  const handleDownloadPDF = async () => {
    setPdfLoading(true)
    setPdfDone(false)
    setIosHint(false)
    try {
      // Convert blob preview URLs to base64 so the backend can embed thumbnails
      const previewsB64 = await Promise.all(
        previews.map(async p => ({
          id:       p.id,
          filename: p.filename,
          b64:      p.preview ? await blobToBase64(p.preview) : null,
        }))
      )

      const resp = await fetch(`${API_BASE}/api/generate-pdf`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          results,
          reportData,
          previews:   previewsB64,
          threshold,
          reportId,
          timestamp,
        }),
      })

      if (!resp.ok) throw new Error(`Server error ${resp.status}`)

      const blob = await resp.blob()
      const url  = URL.createObjectURL(blob)

      if (isIOS()) {
        // iOS Safari cannot trigger programmatic file downloads.
        // Open the PDF in a new tab — user can long-press the PDF → "Save to Files"
        // or use the Share sheet to save / send it.
        window.open(url, '_blank')
        setIosHint(true)
        // Revoke after a delay so the new tab has time to load the blob
        setTimeout(() => URL.revokeObjectURL(url), 30000)
      } else {
        const a = document.createElement('a')
        a.href     = url
        a.download = `PBCNet_Report_${reportId}.pdf`
        // Firefox requires the anchor to be in the DOM before .click() triggers
        // a file download. Chrome/Safari work without it, but Firefox silently
        // ignores .click() on detached elements. Append → click → remove.
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }

      setPdfDone(true)
      setTimeout(() => setPdfDone(false), 3000)
    } catch (e) {
      console.error('PDF generation error:', e)
      setPdfError(true)
      setTimeout(() => setPdfError(false), 5000)
    } finally {
      setPdfLoading(false)
    }
  }

  const handlePrint = () => window.print()

  return (
    <div className="report-overlay" ref={reportRef}>
      <style>{`
        .report-overlay {
          position: fixed; inset: 0; z-index: 2000;
          background: rgba(3, 6, 18, 0.92);
          overflow-y: auto;
          padding: 32px 16px 48px;
        }
        .report-page {
          max-width: 860px; margin: 0 auto;
          background: #ffffff; color: #0f1428;
          border-radius: 4px;
          box-shadow: 0 24px 80px rgba(0,0,0,0.6);
          font-family: 'Outfit', 'Helvetica Neue', sans-serif;
          overflow: hidden;
        }
        .rpt-header {
          background: linear-gradient(135deg, #0d2040 0%, #0a1830 100%);
          padding: 28px 32px 24px;
          border-bottom: 3px solid #22dca8;
          position: relative;
        }
        .rpt-logo {
          width: 44px; height: 44px; border-radius: 50%;
          background: rgba(34,220,168,0.15);
          border: 1.5px solid rgba(34,220,168,0.5);
          display: flex; align-items: center; justify-content: center;
          font-family: 'JetBrains Mono', monospace; font-size: 16px; color: #22dca8; font-weight: 600;
          flex-shrink: 0;
        }
        .rpt-title { font-size: 1.45rem; font-weight: 700; color: #e8eef8; letter-spacing: 0.04em; }
        .rpt-subtitle { font-size: 0.82rem; color: rgba(200,220,240,0.7); margin-top: 4px; }
        .rpt-badge {
          font-size: 0.72rem; color: #22dca8; font-family: 'JetBrains Mono', monospace;
          border: 1px solid rgba(34,220,168,0.35); border-radius: 4px;
          padding: 2px 8px; background: rgba(34,220,168,0.08);
        }
        .rpt-meta-grid {
          display: grid; grid-template-columns: repeat(4, 1fr);
          gap: 0; border-top: 1px solid #e2e8f0;
          background: #f0f5ff;
        }
        @media (max-width: 600px) {
          .rpt-meta-grid { grid-template-columns: repeat(2,1fr); }
        }
        .rpt-meta-cell {
          padding: 14px 18px; border-right: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;
        }
        .rpt-meta-cell:last-child { border-right: none; }
        .rpt-meta-label { font-size: 0.65rem; color: #8896b0; letter-spacing: 0.1em; text-transform: uppercase; font-family: 'JetBrains Mono', monospace; margin-bottom: 4px; }
        .rpt-meta-value { font-size: 0.88rem; color: #0f1428; font-weight: 600; }
        .rpt-body { padding: 0 32px 32px; }
        .rpt-section { margin-top: 32px; }
        .rpt-section-header {
          display: flex; align-items: center; gap: 12px;
          border-bottom: 2px solid #22dca8; padding-bottom: 10px; margin-bottom: 20px;
        }
        .rpt-section-label {
          font-size: 0.65rem; font-family: 'JetBrains Mono', monospace;
          letter-spacing: 0.15em; text-transform: uppercase; color: #22dca8;
          background: rgba(34,220,168,0.08); padding: 2px 8px; border-radius: 3px;
        }
        .rpt-section-title { font-size: 1.05rem; font-weight: 700; color: #0f1428; }
        .rpt-section-count { margin-left: auto; font-size: 0.8rem; color: #8896b0; font-family: 'JetBrains Mono', monospace; }
        .rpt-summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
        @media (max-width: 600px) { .rpt-summary-grid { grid-template-columns: repeat(2,1fr); } }
        .rpt-stat-card {
          background: #f8faff; border: 1px solid #e2e8f0; border-radius: 8px;
          padding: 16px; text-align: center;
        }
        .rpt-stat-value { font-size: 1.6rem; font-weight: 700; color: #0f1428; font-family: 'JetBrains Mono', monospace; }
        .rpt-stat-label { font-size: 0.72rem; color: #8896b0; text-transform: uppercase; letter-spacing: 0.08em; margin-top: 4px; }
        .rpt-findings-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
        .rpt-findings-table th {
          text-align: left; padding: 10px 12px;
          background: #f0f5ff; color: #556080; font-size: 0.7rem;
          text-transform: uppercase; letter-spacing: 0.08em; font-weight: 600;
          border-bottom: 2px solid #e2e8f0;
        }
        .rpt-findings-table td {
          padding: 12px 12px; border-bottom: 1px solid #f0f0f8; vertical-align: middle;
          color: #0f1428;
        }
        .rpt-findings-table tr:last-child td { border-bottom: none; }
        .rpt-findings-table tr:nth-child(even) td { background: #fafbff; }
        .rpt-thumb { width: 48px; height: 48px; border-radius: 6px; object-fit: cover; border: 1px solid #e2e8f0; }
        .rpt-thumb-placeholder { width: 48px; height: 48px; border-radius: 6px; background: #f0f0f8; border: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: center; font-size: 20px; }
        .rpt-badge-green { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 20px; background: rgba(34,220,168,0.1); border: 1px solid rgba(34,220,168,0.3); font-size: 0.72rem; color: #22dca8; font-weight: 600; }
        .rpt-badge-warn  { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 20px; background: rgba(251,191,36,0.12); border: 1px solid rgba(251,191,36,0.4); font-size: 0.72rem; color: #d97706; font-weight: 600; }
        .rpt-badge-red   { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px; border-radius: 20px; background: rgba(251,113,133,0.1); border: 1px solid rgba(251,113,133,0.35); font-size: 0.72rem; color: #e03060; font-weight: 600; }
        .rpt-conf-bar-bg { height: 5px; background: #e2e8f0; border-radius: 3px; margin-top: 6px; overflow: hidden; }
        .rpt-conf-bar { height: 100%; border-radius: 3px; }
        .rpt-cell-card {
          border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden;
          margin-bottom: 14px;
        }
        .rpt-cell-card-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 18px; background: #f8faff;
          border-bottom: 1px solid #e2e8f0;
        }
        .rpt-cell-card-body { padding: 16px 18px; }
        .rpt-cell-card-teal { border-left: 4px solid #22dca8; }
        .rpt-missing-grid { display: grid; grid-template-columns: repeat(2,1fr); gap: 10px; }
        @media (max-width: 500px) { .rpt-missing-grid { grid-template-columns: 1fr; } }
        .rpt-missing-card {
          display: flex; gap: 12px; align-items: flex-start;
          padding: 12px 14px; background: #fafafa; border: 1px solid #e8e8f0;
          border-radius: 8px;
        }
        .rpt-missing-dot { width: 8px; height: 8px; border-radius: 50%; background: #c0c8d8; flex-shrink: 0; margin-top: 5px; }
        .rpt-interp {
          background: #f0f8ff; border: 1px solid #c8e0ff;
          border-left: 4px solid #22dca8; border-radius: 8px;
          padding: 22px 24px; line-height: 1.85; font-size: 0.92rem; color: #1a2040;
        }
        .rpt-disclaimer {
          background: #fff5f5; border: 1px solid #ffc8c8;
          border-left: 4px solid #e05050; border-radius: 8px;
          padding: 18px 22px; margin-top: 28px;
        }
        .rpt-footer {
          background: #f0f5ff; border-top: 1px solid #e2e8f0;
          padding: 14px 32px; display: flex; justify-content: space-between;
          align-items: center; font-size: 0.75rem; color: #8896b0;
          font-family: 'JetBrains Mono', monospace;
        }
        .rpt-action-bar {
          position: sticky; top: 0; z-index: 10;
          background: rgba(8,13,34,0.95); backdrop-filter: blur(20px);
          border-bottom: 1px solid rgba(34,220,168,0.15);
          padding: 12px 24px; display: flex; align-items: center; gap: 12px;
          max-width: 860px; margin: 0 auto;
        }
        @media print {
          .report-overlay { position: static; background: white; padding: 0; }
          .rpt-action-bar { display: none !important; }
          .report-page { box-shadow: none; border-radius: 0; }
        }
      `}</style>

      {/* Action Bar */}
      <div className="rpt-action-bar">
        <button onClick={onClose} aria-label="Close report and go back" style={{ background: 'none', border: '1px solid rgba(255,255,255,0.15)', color: '#94a3b8', padding: '7px 14px', borderRadius: 6, cursor: 'pointer', fontSize: '0.82rem', fontFamily: 'var(--font-body)', display: 'flex', alignItems: 'center', gap: 6 }}>
          ← Back
        </button>
        <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.72rem', color: 'rgba(34,220,168,0.8)', marginRight: 'auto' }}>
          PBCNet Pathology Report · {reportId}
        </span>
        <button onClick={handlePrint} style={{ background: 'none', border: '1px solid rgba(255,255,255,0.15)', color: '#94a3b8', padding: '7px 14px', borderRadius: 6, cursor: 'pointer', fontSize: '0.82rem', fontFamily: 'var(--font-body)', display: 'flex', alignItems: 'center', gap: 6 }}>
          🖨️ Print
        </button>
        <button
          onClick={handleDownloadPDF}
          disabled={pdfLoading}
          style={{ background: pdfDone ? 'rgba(34,220,168,0.2)' : 'rgba(34,220,168,0.15)', border: `1px solid ${pdfDone ? 'rgba(34,220,168,0.7)' : 'rgba(34,220,168,0.4)'}`, color: '#22dca8', padding: '8px 18px', borderRadius: 6, cursor: pdfLoading ? 'not-allowed' : 'pointer', fontSize: '0.85rem', fontWeight: 600, fontFamily: 'var(--font-body)', display: 'flex', alignItems: 'center', gap: 8, opacity: pdfLoading ? 0.7 : 1, transition: 'all 0.3s' }}>
          {pdfLoading ? (
            <>
              <span style={{ display: 'inline-block', width: 14, height: 14, border: '2px solid rgba(34,220,168,0.3)', borderTopColor: '#22dca8', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              Generating PDF…
            </>
          ) : pdfDone ? '✓ Downloaded!' : '⬇ Download PDF Report'}
        </button>
      </div>

      {/* Error banner */}
      {pdfError && (
        <div style={{ maxWidth: 860, margin: '0 auto', padding: '6px 24px 0', textAlign: 'right' }}>
          <span style={{ fontSize: '0.75rem', color: '#fb8072' }}>⚠ PDF generation failed — please try again.</span>
        </div>
      )}

      {/* LOW-4: iOS hint — shown after PDF is opened in new tab */}
      {iosHint && (
        <div style={{ maxWidth: 860, margin: '6px auto 0', padding: '10px 24px', background: 'rgba(34,220,168,0.08)', border: '1px solid rgba(34,220,168,0.25)', borderRadius: 8, fontSize: '0.8rem', color: 'rgba(34,220,168,0.9)', display: 'flex', alignItems: 'center', gap: 8 }}>
          📱 <span>PDF opened in a new tab. On iOS, <strong>long-press the PDF → "Save to Files"</strong> or use the Share sheet (□↑) to save or send it.</span>
        </div>
      )}

      <div className="report-page" style={{ marginTop: 16 }}>

        {/* Header */}
        <div className="rpt-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
            <div className="rpt-logo">P</div>
            <div>
              <div className="rpt-title">HEMATOLOGY ANALYSIS REPORT</div>
              <div className="rpt-subtitle">PBCNet AI-Assisted Peripheral Blood Cell Classification System</div>
            </div>
            <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap', marginBottom: 8 }}>
                <span className="rpt-badge">99.14% accuracy</span>
                <span className="rpt-badge">3.67 MB model</span>
                <span className="rpt-badge">8-class CNN</span>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'rgba(200,220,240,0.5)' }}>Trained from scratch · No pretrained weights</div>
            </div>
          </div>
        </div>

        {/* Metadata */}
        <div className="rpt-meta-grid">
          {[
            ['Report ID',           reportId],
            ['Date & Time',         timestamp],
            ['Analysis Type',       'Peripheral Blood Cell Classification'],
            ['Confidence Threshold', `${Math.round(threshold * 100)}%`],
          ].map(([label, value]) => (
            <div className="rpt-meta-cell" key={label}>
              <div className="rpt-meta-label">{label}</div>
              <div className="rpt-meta-value">{value}</div>
            </div>
          ))}
        </div>

        {/* Body */}
        <div className="rpt-body">

          {/* Sample Summary */}
          <div className="rpt-section">
            <div className="rpt-section-header">
              <span className="rpt-section-label">01</span>
              <span className="rpt-section-title">Sample Summary</span>
              <span className="rpt-section-count">{results.length} image(s) submitted</span>
            </div>
            <div className="rpt-summary-grid">
              {[
                { value: results.length,      label: 'Images Submitted',     color: '#0f1428' },
                { value: successful.length,   label: 'Successfully Analysed',color: '#22dca8' },
                { value: uncertain.length,    label: 'Uncertain (Review)',    color: '#d97706' },
                { value: failed.length,       label: 'Failed / Skipped',     color: failed.length ? '#e03060' : '#c0c8d8' },
                { value: detected.length,     label: 'Cell Types Detected',  color: '#7c3aed' },
                { value: successful.length ? `${minConf}–${maxConf}%` : 'N/A', label: 'Confidence Range', color: '#22dca8', isStr: true },
              ].map(({ value, label, color, isStr }) => (
                <div className="rpt-stat-card" key={label}>
                  <div className="rpt-stat-value" style={{ color, fontSize: isStr ? '1.1rem' : '1.6rem' }}>{value}</div>
                  <div className="rpt-stat-label">{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Individual Findings */}
          <div className="rpt-section">
            <div className="rpt-section-header">
              <span className="rpt-section-label">02</span>
              <span className="rpt-section-title">Individual Findings</span>
              <span className="rpt-section-count">Per-Image Classification Results</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="rpt-findings-table">
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>#</th>
                    <th style={{ width: 70 }}>Image</th>
                    <th style={{ minWidth: 120 }}>Filename</th>
                    <th style={{ minWidth: 130 }}>Predicted Class</th>
                    <th style={{ minWidth: 100 }}>Confidence</th>
                    <th style={{ minWidth: 80 }}>Status</th>
                    <th style={{ minWidth: 200 }}>Interpretation</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r, i) => {
                    const prev = previewMap[r._id]
                    const conf = r.confidence * 100
                    return (
                      <tr key={r._id || i}>
                        <td style={{ color: '#8896b0', fontFamily: 'JetBrains Mono, monospace', fontSize: '0.8rem' }}>
                          {String(i + 1).padStart(2, '0')}
                        </td>
                        <td>
                          {prev?.preview
                            ? <img src={prev.preview} alt="" className="rpt-thumb" />
                            : <div className="rpt-thumb-placeholder">🔬</div>
                          }
                        </td>
                        <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.78rem', color: '#556080', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {r.filename || `Image ${i + 1}`}
                        </td>
                        <td>
                          {r.error ? (
                            <span style={{ color: '#e03060', fontSize: '0.85rem' }}>Processing Error</span>
                          ) : r.uncertain ? (
                            <span style={{ color: '#d97706', fontSize: '0.85rem' }}>Uncertain / Low Confidence</span>
                          ) : (
                            <span style={{ fontWeight: 700, color: '#0f1428' }}>{r.predicted_display || r.predicted_class}</span>
                          )}
                        </td>
                        <td>
                          {r.error ? (
                            <span style={{ color: '#c0c8d8' }}>—</span>
                          ) : (
                            <div>
                              <span style={{ fontFamily: 'JetBrains Mono, monospace', fontWeight: 600, color: CONF_COLOR(conf) }}>
                                {(r.confidence * 100).toFixed(2)}%
                              </span>
                              <div className="rpt-conf-bar-bg">
                                <div className="rpt-conf-bar" style={{ width: `${conf}%`, background: CONF_COLOR(conf) }} />
                              </div>
                            </div>
                          )}
                        </td>
                        <td>
                          {r.error
                            ? <span className="rpt-badge-red">✗ Failed</span>
                            : r.uncertain
                            ? <span className="rpt-badge-warn">⚠ Review</span>
                            : <span className="rpt-badge-green">✓ Confident</span>
                          }
                        </td>
                        <td style={{ fontSize: '0.78rem', color: '#556080', lineHeight: 1.5, maxWidth: 220 }}>
                          {r.error
                            ? 'Image could not be processed.'
                            : SHORT_INTERP[r.uncertain ? 'uncertain' : r.predicted_class] || '—'
                          }
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detected Cell Types */}
          <div className="rpt-section">
            <div className="rpt-section-header">
              <span className="rpt-section-label">03</span>
              <span className="rpt-section-title">Detected Cell Types</span>
              <span className="rpt-section-count">{detected.length} type(s) identified</span>
            </div>
            {detected.length === 0 ? (
              <div style={{ padding: '24px', background: '#fafafa', border: '1px dashed #e2e8f0', borderRadius: 8, textAlign: 'center', color: '#8896b0', fontStyle: 'italic' }}>
                No cell types were classified with sufficient confidence in the submitted images.
              </div>
            ) : (
              detected.map(cls => {
                const info  = CELL_INFO[cls]
                const count = detectedMap[cls]?.length || 0
                return (
                  <div className="rpt-cell-card rpt-cell-card-teal" key={cls}>
                    <div className="rpt-cell-card-header">
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f1428', letterSpacing: '0.03em' }}>
                          {info.display.toUpperCase()}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#8896b0', marginTop: 3, fontFamily: 'JetBrains Mono, monospace' }}>
                          {info.role} · Normal range: {info.normal}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span className="rpt-badge-green">✓ Detected</span>
                        <span style={{ fontSize: '0.78rem', color: '#8896b0', background: '#f0f0f8', padding: '3px 10px', borderRadius: 20, border: '1px solid #e2e8f0' }}>
                          {count} image{count !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                    <div className="rpt-cell-card-body">
                      <p style={{ fontSize: '0.88rem', color: '#2a3050', lineHeight: 1.8, marginBottom: 10 }}>{info.desc}</p>
                      <div style={{ fontSize: '0.82rem', color: '#556080', background: '#f8faff', padding: '10px 14px', borderRadius: 6, borderLeft: '3px solid #c8d8f8', lineHeight: 1.7 }}>
                        <strong>Clinical significance:</strong> {info.clinical}
                      </div>
                    </div>
                  </div>
                )
              })
            )}
          </div>

          {/* Not Detected Cell Types */}
          <div className="rpt-section">
            <div className="rpt-section-header">
              <span className="rpt-section-label">04</span>
              <span className="rpt-section-title">Not Detected Cell Types</span>
              <span className="rpt-section-count">{missing.length} type(s) absent from sample</span>
            </div>
            <div style={{ fontSize: '0.82rem', color: '#8896b0', marginBottom: 16, fontStyle: 'italic', lineHeight: 1.7 }}>
              The following cell types were not identified in the submitted images. Their absence from this sample set does not imply clinical deficiency; it reflects only the morphological content of the submitted images.
            </div>
            {missing.length === 0 ? (
              <div style={{ padding: 16, background: 'rgba(34,220,168,0.05)', border: '1px solid rgba(34,220,168,0.2)', borderRadius: 8, color: '#22dca8', fontWeight: 600, textAlign: 'center' }}>
                All eight peripheral blood cell types were detected in the submitted images.
              </div>
            ) : (
              <div className="rpt-missing-grid">
                {missing.map(cls => {
                  const info = CELL_INFO[cls]
                  return (
                    <div className="rpt-missing-card" key={cls}>
                      <div className="rpt-missing-dot" />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem', color: '#2a3050', marginBottom: 3 }}>{info.display}</div>
                        <div style={{ fontSize: '0.75rem', color: '#8896b0', lineHeight: 1.6 }}>{info.role}</div>
                        <div style={{ fontSize: '0.72rem', color: '#a0a8b8', marginTop: 2 }}>Normal: {info.normal}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Overall Interpretation */}
          <div className="rpt-section">
            <div className="rpt-section-header">
              <span className="rpt-section-label">05</span>
              <span className="rpt-section-title">Conclusion &amp; Clinical Summary</span>
              <span className="rpt-section-count">AI-Generated Clinical Summary</span>
            </div>
            <div className="rpt-interp">{interpretation}</div>
          </div>

          {/* Disclaimer */}
          <div className="rpt-disclaimer">
            <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#b03030', marginBottom: 8, letterSpacing: '0.05em' }}>
              ⚠ REMARKS &amp; DISCLAIMER
            </div>
            <p style={{ fontSize: '0.83rem', color: '#803030', lineHeight: 1.75, margin: 0 }}>
              This report has been generated by an AI-assisted research tool (PBCNet v1.0) and is intended for
              <strong> educational and research purposes only</strong>. It does <strong>not</strong> constitute
              a clinical diagnosis, medical advice, or a substitute for expert haematological review. All findings
              must be validated by a qualified pathologist or haematologist before any clinical action is taken.
              PBCNet is a research model trained on a controlled laboratory dataset; performance may vary on
              clinical samples acquired under different staining or imaging conditions.
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="rpt-footer">
          <span>Report ID: {reportId}</span>
          <span>Generated: {timestamp}</span>
          <span>PBCNet v1.0 · Research Use Only</span>
        </div>

      </div>
    </div>
  )
}
