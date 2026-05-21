/**
 * LiveDemo.jsx
 *
 * Multi-image upload + inference + pathology report integration.
 *
 * Flow:
 *   1. User uploads 1–10 images (drag & drop or file picker)
 *   2. Sets confidence threshold
 *   3. Clicks "Run Analysis" → sequential inference per image with progress
 *   4. Results feed into PathologyReport component
 *   5. User views full medical report and downloads PDF
 *
 * Fixes applied:
 *   B-2: Health-check retry window extended to 15 attempts × 15s = 225s (covers Render cold-start)
 *   B-3: Run Analysis disabled when backendOnline !== true (blocks null/checking state)
 *   #9:  AbortController used in runAnalysis so in-flight fetches are cancelled on clearAll
 *   #10: Drag-and-drop validates MIME types before adding files
 *       Retry Connection button shown when retry limit reached
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import PathologyReport from './PathologyReport'

// ── API ───────────────────────────────────────────────────────────────────────
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const MAX_IMAGES = 10
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg', 'image/jpg', 'image/png',
  'image/bmp', 'image/tiff', 'image/webp',
])

// ── Spinner ───────────────────────────────────────────────────────────────────
function Spinner({ size = 16, color = '#22dca8' }) {
  return (
    <span style={{
      display: 'inline-block', width: size, height: size,
      border: `2px solid rgba(34,220,168,0.2)`,
      borderTopColor: color,
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
      verticalAlign: 'middle', flexShrink: 0,
    }} />
  )
}

// ── Per-image result card ─────────────────────────────────────────────────────
function ResultCard({ item }) {
  const { result } = item
  if (!result) return null
  const conf = (result.confidence || 0) * 100
  const confColor = conf >= 95 ? '#22dca8' : conf >= 80 ? '#fbbf24' : '#fb8072'

  return (
    <div style={{
      background: result.error ? 'rgba(251,113,133,0.05)' : result.uncertain ? 'rgba(251,191,36,0.05)' : 'rgba(34,220,168,0.05)',
      border: `1px solid ${result.error ? 'rgba(251,113,133,0.25)' : result.uncertain ? 'rgba(251,191,36,0.2)' : 'rgba(34,220,168,0.2)'}`,
      borderRadius: 10, padding: '14px 16px',
      display: 'flex', alignItems: 'center', gap: 14,
    }}>
      <div style={{ width: 56, height: 56, borderRadius: 8, overflow: 'hidden', flexShrink: 0, border: '1px solid var(--border)' }}>
        <img src={item.preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {item.file.name}
        </div>
        {result.error ? (
          <div style={{ fontSize: '0.85rem', color: '#fb8072', fontWeight: 500 }}>⚠ Processing error</div>
        ) : result.uncertain ? (
          <div style={{ fontSize: '0.85rem', color: '#fbbf24', fontWeight: 500 }}>Uncertain / Low Confidence</div>
        ) : (
          <>
            <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)', textTransform: 'capitalize' }}>
              {result.predicted_display || result.predicted_class}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: confColor, fontWeight: 600 }}>
                {conf.toFixed(2)}%
              </span>
              <div style={{ flex: 1, height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden', maxWidth: 120 }}>
                <div style={{ height: '100%', width: `${conf}%`, background: confColor, borderRadius: 2 }} />
              </div>
            </div>
          </>
        )}
      </div>
      <div style={{ flexShrink: 0 }}>
        {result.error
          ? <span style={{ fontSize: '0.7rem', padding: '3px 9px', borderRadius: 20, background: 'rgba(251,113,133,0.12)', border: '1px solid rgba(251,113,133,0.3)', color: '#fb8072' }}>✗ Error</span>
          : result.uncertain
          ? <span style={{ fontSize: '0.7rem', padding: '3px 9px', borderRadius: 20, background: 'rgba(251,191,36,0.12)', border: '1px solid rgba(251,191,36,0.35)', color: '#d97706' }}>⚠ Review</span>
          : <span style={{ fontSize: '0.7rem', padding: '3px 9px', borderRadius: 20, background: 'rgba(34,220,168,0.12)', border: '1px solid rgba(34,220,168,0.3)', color: '#22dca8' }}>✓ Done</span>
        }
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function LiveDemo() {
  const [items,         setItems]         = useState([])
  const [analysis,      setAnalysis]      = useState({})
  const [dragOver,      setDragOver]      = useState(false)
  const [threshold,     setThreshold]     = useState(0.70)
  const [runStatus,     setRunStatus]     = useState('idle')
  const [progress,      setProgress]      = useState({ current: 0, total: 0 })
  const [showReport,    setShowReport]    = useState(false)
  const [backendOnline, setBackendOnline] = useState(null)
  const [retryExhausted, setRetryExhausted] = useState(false)

  const fileInputRef  = useRef(null)
  const idCounter     = useRef(0)
  const itemsRef      = useRef([])
  // B-9: abort controller ref so runAnalysis fetches can be cancelled on clearAll
  const abortRef      = useRef(null)

  // ── Health check (initial) ─────────────────────────────────────────────────
  const doHealthCheck = useCallback(() => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 10000)
    fetch(`${API_BASE}/health`, { signal: controller.signal })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(() => setBackendOnline(true))
      .catch(() => setBackendOnline(false))
      .finally(() => clearTimeout(timeout))
  }, [])

  useEffect(() => { doHealthCheck() }, [doHealthCheck])

  // ── Health check retry — B-2: 15 attempts × 15s = 225s (covers Render 150-180s cold-start) ──
  useEffect(() => {
    if (backendOnline !== false) return
    let attempts = 0
    setRetryExhausted(false)
    const timer = setInterval(() => {
      if (++attempts > 15) {
        clearInterval(timer)
        setRetryExhausted(true)
        return
      }
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 10000)
      fetch(`${API_BASE}/health`, { signal: controller.signal })
        .then(r => r.ok ? r.json() : Promise.reject())
        .then(() => { setBackendOnline(true); clearInterval(timer) })
        .catch(() => {})
        .finally(() => clearTimeout(timeout))
    }, 15000)
    return () => clearInterval(timer)
  }, [backendOnline])

  // ── Keep itemsRef in sync ─────────────────────────────────────────────────
  useEffect(() => { itemsRef.current = items }, [items])

  // ── Revoke blob URLs on unmount only ──────────────────────────────────────
  useEffect(() => {
    return () => { itemsRef.current.forEach(i => URL.revokeObjectURL(i.preview)) }
  }, [])

  // ── Helpers ───────────────────────────────────────────────────────────────
  const makeId = () => `img_${++idCounter.current}_${Date.now()}`

  const addFiles = useCallback((fileList) => {
    const slots = MAX_IMAGES - items.length
    if (slots <= 0) return
    // #10: filter by MIME type before creating blob URLs
    const toAdd = Array.from(fileList)
      .filter(f => ALLOWED_MIME_TYPES.has(f.type))
      .slice(0, slots)
      .map(f => ({ id: makeId(), file: f, preview: URL.createObjectURL(f) }))
    if (toAdd.length === 0) return
    setItems(prev => [...prev, ...toAdd])
    setRunStatus('idle')
    setAnalysis({})
  }, [items.length])

  const removeItem = useCallback(id => {
    setItems(prev => {
      const it = prev.find(i => i.id === id)
      if (it) URL.revokeObjectURL(it.preview)
      return prev.filter(i => i.id !== id)
    })
    setAnalysis(prev => { const n = { ...prev }; delete n[id]; return n })
    setRunStatus('idle')
  }, [])

  const clearAll = () => {
    // #9: abort any in-flight inference requests
    if (abortRef.current) {
      abortRef.current.abort()
      abortRef.current = null
    }
    items.forEach(i => URL.revokeObjectURL(i.preview))
    setItems([])
    setAnalysis({})
    setRunStatus('idle')
    setProgress({ current: 0, total: 0 })
    setShowReport(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const onDrop = useCallback(e => {
    e.preventDefault()
    setDragOver(false)
    addFiles(e.dataTransfer.files)
  }, [addFiles])

  // ── Inference ─────────────────────────────────────────────────────────────
  const runAnalysis = async () => {
    // B-3: block if backend is not confirmed online (null = checking, false = offline)
    if (!items.length || backendOnline !== true || runStatus === 'running') return

    // Take a snapshot of items at the moment Run is clicked
    const snapshot = [...items]

    // #9: create a fresh AbortController for this run
    const controller = new AbortController()
    abortRef.current = controller

    setRunStatus('running')
    setAnalysis({})
    setProgress({ current: 0, total: snapshot.length })

    for (let i = 0; i < snapshot.length; i++) {
      // Exit if aborted (e.g. user clicked Clear All)
      if (controller.signal.aborted) break

      const item = snapshot[i]
      setProgress({ current: i + 1, total: snapshot.length })
      setAnalysis(prev => ({ ...prev, [item.id]: { status: 'processing', result: null } }))

      try {
        const fd = new FormData()
        fd.append('file', item.file)
        fd.append('threshold', threshold.toString())
        const resp = await fetch(`${API_BASE}/predict`, {
          method: 'POST',
          body: fd,
          signal: controller.signal,
        })
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
        const data = await resp.json()
        data._id      = item.id
        data.filename = item.file.name
        setAnalysis(prev => ({ ...prev, [item.id]: { status: 'done', result: data } }))
      } catch (err) {
        if (err.name === 'AbortError') break
        setAnalysis(prev => ({
          ...prev,
          [item.id]: {
            status: 'error',
            result: { _id: item.id, filename: item.file.name, error: err.message, uncertain: false, confidence: 0 },
          },
        }))
      }
    }

    if (!controller.signal.aborted) {
      setRunStatus('done')
      abortRef.current = null
    }
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const doneCount = items.filter(i => analysis[i.id]?.status === 'done' || analysis[i.id]?.status === 'error').length
  const allDone   = items.length > 0 && doneCount === items.length

  useEffect(() => {
    if (allDone) setShowReport(true)
  }, [allDone])

  const tl = threshold < 0.65
    ? { text: 'Low — model commits to predictions even with moderate confidence.', color: 'var(--accent-salmon)' }
    : threshold <= 0.85
    ? { text: 'Balanced — recommended for general use.', color: 'var(--accent-teal)' }
    : { text: "Strict — model returns 'Uncertain' more frequently.", color: 'var(--accent-gold)' }

  const reportResults  = items.map(item => analysis[item.id]?.result || { _id: item.id, filename: item.file.name, error: 'Not analysed', uncertain: false, confidence: 0 })
  const reportPreviews = items.map(item => ({ id: item.id, preview: item.preview, filename: item.file.name }))

  const confidentCount = items.filter(i => {
    const r = analysis[i.id]?.result
    return r && !r.error && !r.uncertain
  }).length
  const uncertainCount = items.filter(i => analysis[i.id]?.result?.uncertain).length
  const cellTypesFound = new Set(
    items.map(i => analysis[i.id]?.result?.predicted_class)
         .filter(c => c && c !== 'error' && c !== 'undefined' && c !== 'Uncertain / Low Confidence')
  ).size

  // B-3: button is only enabled when backendOnline === true
  const canRun = items.length > 0 && backendOnline === true && runStatus !== 'running'

  return (
    <>
      {showReport && (
        <PathologyReport
          results={reportResults}
          previews={reportPreviews}
          threshold={threshold}
          onClose={() => setShowReport(false)}
        />
      )}
      <section id="demo" className="section section-alt" style={{ display: showReport ? 'none' : undefined }}>
      <style>{`
        @keyframes pulse-dot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.35)} }
        @keyframes fade-up { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:none} }
        @keyframes stripe-move { from{background-position:0 0} to{background-position:40px 0} }
        .demo-fade { animation: fade-up 0.45s ease forwards; }
        .img-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px,1fr)); gap: 12px; }
        .img-thumb { position: relative; border-radius: 10px; overflow: hidden; border: 1.5px solid var(--border); aspect-ratio: 1; background: var(--bg-card); }
        .img-thumb img { width:100%; height:100%; object-fit:cover; display:block; }
        .img-thumb .rm-btn { position:absolute; top:5px; right:5px; width:22px; height:22px; border-radius:50%; background:rgba(15,20,40,0.8); border:none; color:#fb8072; font-size:11px; cursor:pointer; display:flex; align-items:center; justify-content:center; opacity:0; transition:opacity 0.2s; }
        .img-thumb:hover .rm-btn { opacity:1; }
        .img-thumb .st-overlay { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; }
        .img-thumb .fname { position:absolute; bottom:0; left:0; right:0; background:linear-gradient(to top, rgba(5,9,26,0.9), transparent); padding:18px 5px 5px; font-size:0.58rem; color:var(--text-muted); font-family:var(--font-mono); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .upload-zone { border:2px dashed var(--border-bright); border-radius:var(--radius-lg); transition:border-color 0.2s, background 0.2s; }
        .upload-zone.dz-empty { cursor:pointer; }
        .upload-zone.dz-over { border-color:var(--accent-teal); background:var(--accent-teal-dim); }
        input[type=range] { -webkit-appearance:none; appearance:none; width:100%; height:4px; border-radius:2px; background:var(--border); outline:none; cursor:pointer; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:16px; height:16px; border-radius:50%; background:var(--accent-teal); cursor:pointer; box-shadow:0 0 8px rgba(34,220,168,0.5); }
        .prog-stripe { background: repeating-linear-gradient(-45deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.12) 10px, transparent 10px, transparent 20px); animation: stripe-move 0.8s linear infinite; }
        .report-cta { background:linear-gradient(135deg,rgba(34,220,168,0.15),rgba(177,151,252,0.1)); border:1.5px solid rgba(34,220,168,0.45); border-radius:10px; padding:14px 22px; cursor:pointer; font-size:0.97rem; font-weight:700; color:var(--accent-teal); font-family:var(--font-body); display:inline-flex; align-items:center; gap:10px; transition:all 0.25s; }
        .report-cta:hover { background:rgba(34,220,168,0.22); transform:translateY(-1px); box-shadow:0 8px 24px rgba(34,220,168,0.18); }
        .add-slot { border-radius:10px; border:2px dashed var(--border); aspect-ratio:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; cursor:pointer; color:var(--text-muted); font-size:0.7rem; transition:all 0.2s; }
        .add-slot:hover { border-color:var(--accent-teal); color:var(--accent-teal); }
        .retry-btn { background:none; border:1px solid rgba(251,128,114,0.4); color:var(--accent-salmon); padding:7px 14px; border-radius:6px; cursor:pointer; font-size:0.82rem; font-family:var(--font-body); transition:all 0.2s; }
        .retry-btn:hover { background:rgba(251,128,114,0.1); }
        @media (max-width: 600px) {
          .backend-status-pill { position:static !important; margin-bottom:16px; align-self:flex-start; }
        }
      `}</style>

      <div className="container" style={{ position: 'relative' }}>

        {/* Backend status pill */}
        <div className="backend-status-pill" style={{ position:'absolute', top:0, right:32, display:'flex', alignItems:'center', gap:6, padding:'5px 12px', borderRadius:20, fontSize:'0.72rem', fontFamily:'var(--font-mono)', border:`1px solid ${backendOnline === true ? 'rgba(34,220,168,0.3)' : backendOnline === false ? 'rgba(251,128,114,0.3)' : 'var(--border)'}`, background: backendOnline === true ? 'rgba(34,220,168,0.06)' : backendOnline === false ? 'rgba(251,128,114,0.06)' : 'transparent', color: backendOnline === true ? 'var(--accent-teal)' : backendOnline === false ? 'var(--accent-salmon)' : 'var(--text-muted)' }}>
          <span style={{ display:'inline-block', width:6, height:6, borderRadius:'50%', background: backendOnline === true ? 'var(--accent-teal)' : backendOnline === false ? 'var(--accent-salmon)' : 'var(--text-muted)', animation: backendOnline === true ? 'pulse-dot 2s ease infinite' : 'none' }} />
          {backendOnline === null ? 'Checking server…' : backendOnline ? 'Backend Online' : 'Backend Offline'}
        </div>

        <span className="section-tag">🧪 Live Demo</span>
        <h2 className="section-title">Blood Cell Analysis &amp; Pathology Report</h2>
        <p className="section-subtitle">
          Upload one or more peripheral blood cell microscopy images (JPG or PNG, up to {MAX_IMAGES}).
          PBCNet classifies each image across 8 cell types, then generates a professional
          pathology-style report with a downloadable PDF.
        </p>

        {/* ── Upload zone ──────────────────────────────────────────────────── */}
        <div
          className={`upload-zone${items.length === 0 ? ' dz-empty' : ''}${dragOver ? ' dz-over' : ''}`}
          onDrop={onDrop}
          onDragOver={e => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onClick={() => items.length === 0 && fileInputRef.current?.click()}
          role={items.length === 0 ? 'button' : undefined}
          tabIndex={items.length === 0 ? 0 : undefined}
          aria-label={items.length === 0 ? 'Upload blood cell images' : undefined}
          onKeyDown={items.length === 0 ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInputRef.current?.click() } } : undefined}
          style={{ padding:24, marginBottom:20, minHeight: items.length > 0 ? 'auto' : 220, display:'flex', flexDirection:'column', alignItems: items.length > 0 ? 'stretch' : 'center', justifyContent: items.length > 0 ? 'flex-start' : 'center', gap:16 }}>

          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/bmp,image/tiff,image/webp" multiple style={{ display:'none' }}
            onChange={e => { addFiles(e.target.files); e.target.value = '' }} />

          {/* Empty state */}
          {items.length === 0 && (
            <>
              <div style={{ fontSize:'3rem', lineHeight:1 }}>{dragOver ? '📂' : '🔬'}</div>
              <div style={{ fontSize:'1.05rem', color:'var(--text-secondary)', fontWeight:500 }}>
                {dragOver ? 'Release to upload' : 'Drop blood cell images here'}
              </div>
              <div style={{ fontSize:'0.82rem', color:'var(--text-muted)' }}>
                JPG, PNG, BMP, TIFF or WebP · max 20 MB each · up to {MAX_IMAGES} images
              </div>
              <button className="btn btn-outline" style={{ marginTop:4 }}
                onClick={e => { e.stopPropagation(); fileInputRef.current?.click() }}>
                Browse Files
              </button>
            </>
          )}

          {/* Image grid */}
          {items.length > 0 && (
            <>
              <div className="img-grid">
                {items.map(item => {
                  const a = analysis[item.id]
                  return (
                    <div className="img-thumb" key={item.id}>
                      <img src={item.preview} alt={item.file.name} />
                      <div className="fname">{item.file.name}</div>
                      {a?.status === 'processing' && (
                        <div className="st-overlay" style={{ background:'rgba(5,9,26,0.55)' }}>
                          <Spinner size={24} color="#22dca8" />
                        </div>
                      )}
                      {a?.status === 'done' && !a.result?.error && !a.result?.uncertain && (
                        <div className="st-overlay" style={{ background:'rgba(34,220,168,0.22)' }}>
                          <span style={{ fontSize:'1.6rem', color:'#22dca8' }}>✓</span>
                        </div>
                      )}
                      {(a?.status === 'error' || a?.result?.error) && (
                        <div className="st-overlay" style={{ background:'rgba(251,113,133,0.28)' }}>
                          <span style={{ fontSize:'1.4rem' }}>✗</span>
                        </div>
                      )}
                      {a?.result?.uncertain && !a?.result?.error && (
                        <div className="st-overlay" style={{ background:'rgba(251,191,36,0.22)' }}>
                          <span style={{ fontSize:'1.4rem' }}>⚠</span>
                        </div>
                      )}
                      {runStatus !== 'running' && (
                        <button className="rm-btn" aria-label={`Remove ${item.file.name}`} onClick={() => removeItem(item.id)}>✕</button>
                      )}
                    </div>
                  )
                })}
                {/* Add more slot */}
                {items.length < MAX_IMAGES && runStatus !== 'running' && (
                  <div className="add-slot" onClick={() => fileInputRef.current?.click()}>
                    <span style={{ fontSize:'1.6rem', lineHeight:1 }}>+</span>
                    <span>Add more</span>
                    <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.6rem', color:'var(--text-muted)' }}>
                      {MAX_IMAGES - items.length} left
                    </span>
                  </div>
                )}
              </div>

              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginTop:4 }}>
                <span style={{ fontFamily:'var(--font-mono)', fontSize:'0.78rem', color:'var(--text-muted)' }}>
                  {items.length} image{items.length !== 1 ? 's' : ''} selected
                </span>
                {runStatus !== 'running' && (
                  <button onClick={clearAll} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--accent-salmon)', fontSize:'0.8rem', fontFamily:'var(--font-body)', padding:'4px 8px', borderRadius:6 }}>
                    Clear all
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* ── Threshold ─────────────────────────────────────────────────── */}
        <div className="card" style={{ marginBottom:20, padding:'22px 26px' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <label htmlFor="threshold-range" style={{ fontSize:'0.9rem', fontWeight:500, color:'var(--text-secondary)' }}>Confidence Threshold</label>
            <span style={{ fontFamily:'var(--font-mono)', color:'var(--accent-teal)', fontSize:'1rem', fontWeight:600 }}>
              {Math.round(threshold * 100)}%
            </span>
          </div>
          <input id="threshold-range" type="range" min="0.50" max="0.99" step="0.01" value={threshold}
            aria-label="Confidence threshold slider"
            onChange={e => { setThreshold(parseFloat(e.target.value)); if (runStatus === 'done') { setRunStatus('idle'); setAnalysis({}) } }}
            style={{ marginBottom:10 }} />
          <div style={{ fontSize:'0.82rem', color:tl.color }}>{tl.text}</div>
        </div>

        {/* ── Run button (B-3: disabled when backendOnline !== true) ─────── */}
        <button
          className="btn btn-primary"
          style={{ width:'100%', justifyContent:'center', fontSize:'1rem', padding:'14px 24px', marginBottom:24, gap:10, opacity: canRun ? 1 : 0.45, cursor: canRun ? 'pointer' : 'not-allowed' }}
          disabled={!canRun}
          onClick={runAnalysis}>
          {runStatus === 'running'
            ? <><Spinner size={16} color="var(--bg-primary)" /> Analysing {progress.current} / {progress.total}…</>
            : backendOnline === null
            ? 'Waiting for server…'
            : backendOnline === false
            ? 'Server Offline'
            : runStatus === 'done'
            ? '↺ Re-run Analysis'
            : `Run Analysis on ${items.length || '–'} Image${items.length !== 1 ? 's' : ''} →`
          }
        </button>

        {/* ── Progress bar ───────────────────────────────────────────────── */}
        {runStatus === 'running' && (
          <div className="demo-fade" style={{ marginBottom:24 }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8, fontSize:'0.78rem', color:'var(--text-muted)', fontFamily:'var(--font-mono)' }}>
              <span>Processing image {progress.current} of {progress.total}</span>
              <span>{Math.round((progress.current / progress.total) * 100)}%</span>
            </div>
            <div style={{ height:8, background:'rgba(255,255,255,0.06)', borderRadius:4, overflow:'hidden' }}>
              <div className="prog-stripe" style={{ height:'100%', width:`${(progress.current / progress.total) * 100}%`, background:'var(--accent-teal)', borderRadius:4, transition:'width 0.4s ease' }} />
            </div>
          </div>
        )}

        {/* ── Per-image results ──────────────────────────────────────────── */}
        {Object.keys(analysis).length > 0 && (
          <div className="demo-fade" style={{ marginBottom:28 }}>
            <div style={{ fontSize:'0.72rem', color:'var(--text-muted)', fontFamily:'var(--font-mono)', letterSpacing:'0.1em', marginBottom:14, textTransform:'uppercase' }}>
              Analysis Results — {doneCount} / {items.length} complete
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              {items.map(item => {
                const a = analysis[item.id]
                if (!a) return null
                if (a.status === 'processing') {
                  return (
                    <div key={item.id} style={{ display:'flex', alignItems:'center', gap:12, padding:'14px 16px', background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:10 }}>
                      <Spinner size={16} color="#22dca8" />
                      <span style={{ fontSize:'0.85rem', color:'var(--text-secondary)' }}>Analysing {item.file.name}…</span>
                    </div>
                  )
                }
                return <ResultCard key={item.id} item={{ ...item, result: a.result }} />
              })}
            </div>
          </div>
        )}

        {/* ── Report CTA ─────────────────────────────────────────────────── */}
        {allDone && (
          <div className="demo-fade" style={{ textAlign:'center', padding:'28px 0 8px', borderTop:'1px solid var(--border)', marginTop:8 }}>
            <div style={{ fontFamily:'var(--font-display)', fontSize:'1.3rem', color:'var(--text-primary)', marginBottom:10 }}>
              Analysis Complete
            </div>
            <p style={{ fontSize:'0.9rem', color:'var(--text-secondary)', maxWidth:500, margin:'0 auto 24px', lineHeight:1.7 }}>
              All {items.length} image{items.length !== 1 ? 's have' : ' has'} been processed. View the full
              structured pathology report including detected cell types, clinical interpretations,
              and a downloadable PDF document.
            </p>

            <div style={{ display:'flex', gap:28, justifyContent:'center', marginBottom:28, flexWrap:'wrap' }}>
              {[
                { value: items.length,   label: 'Total Images',    color: 'var(--text-primary)' },
                { value: confidentCount, label: 'Confident',       color: '#22dca8' },
                { value: uncertainCount, label: 'Uncertain',       color: '#fbbf24' },
                { value: cellTypesFound, label: 'Cell Types Found',color: '#b197fc' },
              ].map(({ value, label, color }) => (
                <div key={label} style={{ textAlign:'center' }}>
                  <div style={{ fontFamily:'var(--font-mono)', fontSize:'1.4rem', fontWeight:700, color }}>{value}</div>
                  <div style={{ fontSize:'0.7rem', color:'var(--text-muted)', marginTop:3, textTransform:'uppercase', letterSpacing:'0.08em' }}>{label}</div>
                </div>
              ))}
            </div>

            <div style={{ display:'flex', gap:12, justifyContent:'center', flexWrap:'wrap' }}>
              <button className="report-cta" onClick={() => setShowReport(true)}>
                🩺 View Pathology Report &amp; Download PDF
              </button>
              <button className="btn btn-outline" onClick={clearAll} style={{ fontSize:'0.88rem' }}>
                Start Over
              </button>
            </div>
          </div>
        )}

        {/* Offline banner — B-2: includes Retry Connection button when exhausted */}
        {backendOnline === false && (
          <div style={{ marginTop:16, padding:'14px 18px', borderRadius:10, background:'rgba(251,128,114,0.06)', border:'1px solid rgba(251,128,114,0.25)', fontSize:'0.85rem', color:'var(--accent-salmon)', lineHeight:1.6 }}>
            {retryExhausted ? (
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:10 }}>
                <span>⚠️ Backend did not respond after 15 attempts. The server may be unavailable.</span>
                <button className="retry-btn" onClick={() => { setRetryExhausted(false); setBackendOnline(false) }}>
                  ↺ Retry Connection
                </button>
              </div>
            ) : (
              <span>⚠️ Backend is currently offline. The inference server may be waking up — retrying automatically every 15 seconds (up to 15 attempts).</span>
            )}
          </div>
        )}
      </div>
    </section>
    </>
  )
}
