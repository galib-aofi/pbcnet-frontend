import React from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import LiveDemo from './components/LiveDemo'
import Architecture from './components/Architecture'
import MetricsDashboard from './components/MetricsDashboard'
import TrainingCurves from './components/TrainingCurves'
import XAIGallery from './components/XAIGallery'
import AblationStudy from './components/AblationStudy'
import CellAtlas from './components/CellAtlas'
import SOTAComparison from './components/SOTAComparison'
import FewShotUncertainty from './components/FewShotUncertainty'
import Citation from './components/Citation'
import Footer from './components/Footer'

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false } }
  static getDerivedStateFromError() { return { hasError: true } }
  componentDidCatch(error, info) { console.error('App error:', error, info) }
  render() {
    if (this.state.hasError)
      return (
        <div style={{ padding: '60px 32px', textAlign: 'center', color: '#fb8072' }}>
          <div style={{ fontSize: '2rem', marginBottom: 16 }}>⚠</div>
          <div style={{ fontSize: '1.1rem', marginBottom: 8 }}>Something went wrong.</div>
          <button onClick={() => window.location.reload()} className="btn btn-outline">
            Reload Page
          </button>
        </div>
      )
    return this.props.children
  }
}

export default function App() {
  return (
    <>
      <div className="grid-bg" />
      <div className="orb orb-1" />
      <div className="orb orb-2" />

      <Navbar />
      <ErrorBoundary>
        <main>
          <Hero />
          <LiveDemo />
          <Architecture />
          <MetricsDashboard />
          <TrainingCurves />
          <XAIGallery />
          <AblationStudy />
          <FewShotUncertainty />
          <CellAtlas />
          <SOTAComparison />
          <Citation />
        </main>
      </ErrorBoundary>
      <Footer />
    </>
  )
}
