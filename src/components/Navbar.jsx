import { useState, useEffect } from 'react'

const links = [
  { label: 'Demo',         href: '#demo' },
  { label: 'Architecture', href: '#architecture' },
  { label: 'Metrics',      href: '#metrics' },
  { label: 'Training',     href: '#training' },
  { label: 'XAI',          href: '#xai' },
  { label: 'Ablation',     href: '#ablation' },
  { label: 'Uncertainty',  href: '#fewshot' },
  { label: 'Cell Atlas',   href: '#atlas' },
  { label: 'SOTA',         href: '#sota' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Close mobile menu on resize to desktop
  useEffect(() => {
    const onResize = () => { if (window.innerWidth > 768) setMenuOpen(false) }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const scrollTo = (href) => {
    setMenuOpen(false)
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1000,
        padding: '0 32px',
        height: '64px',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: scrolled || menuOpen ? 'rgba(5, 9, 26, 0.96)' : 'transparent',
        backdropFilter: scrolled || menuOpen ? 'blur(20px)' : 'none',
        borderBottom: scrolled ? '1px solid rgba(34,220,168,0.08)' : '1px solid transparent',
        transition: 'background 0.4s ease, border-color 0.4s ease',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(34,220,168,0.4) 0%, rgba(34,220,168,0.05) 100%)',
            border: '1px solid rgba(34,220,168,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '14px', fontFamily: 'var(--font-mono)', color: 'var(--accent-teal)', fontWeight: 500,
          }}>P</div>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '0.02em' }}>
            PBCNet
          </span>
        </div>

        {/* Desktop Links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1, justifyContent: 'center' }} className="nav-desktop">
          {links.map(l => (
            <button key={l.label}
              onClick={() => scrollTo(l.href)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--text-secondary)', fontSize: '0.82rem', fontWeight: 400,
                padding: '6px 10px', borderRadius: 6,
                fontFamily: 'var(--font-body)',
                transition: 'color 0.2s',
                whiteSpace: 'nowrap',
              }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--accent-teal)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}
            >{l.label}</button>
          ))}
        </div>

        {/* Desktop CTA Buttons */}
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }} className="nav-desktop">
          <button
            onClick={() => scrollTo('#citation')}
            className="btn btn-outline"
            style={{ fontSize: '0.82rem', padding: '8px 16px' }}>
            Cite Paper
          </button>
        </div>

        {/* Hamburger button — mobile only */}
        <button
          className="nav-hamburger"
          onClick={() => setMenuOpen(o => !o)}
          aria-label="Toggle navigation menu"
          style={{
            display: 'none',
            background: 'none', border: '1px solid rgba(34,220,168,0.3)',
            borderRadius: 8, cursor: 'pointer',
            padding: '8px 10px', color: 'var(--accent-teal)',
            flexDirection: 'column', gap: 5, alignItems: 'center', justifyContent: 'center',
          }}>
          <span style={{ display: 'block', width: 20, height: 2, background: 'var(--accent-teal)', borderRadius: 1, transition: 'all 0.25s', transform: menuOpen ? 'rotate(45deg) translate(5px, 5px)' : 'none' }} />
          <span style={{ display: 'block', width: 20, height: 2, background: 'var(--accent-teal)', borderRadius: 1, transition: 'all 0.25s', opacity: menuOpen ? 0 : 1 }} />
          <span style={{ display: 'block', width: 20, height: 2, background: 'var(--accent-teal)', borderRadius: 1, transition: 'all 0.25s', transform: menuOpen ? 'rotate(-45deg) translate(5px, -5px)' : 'none' }} />
        </button>

        <style>{`
          @media (max-width: 768px) {
            .nav-desktop { display: none !important; }
            .nav-hamburger { display: flex !important; }
          }
        `}</style>
      </nav>

      {/* Mobile slide-down menu */}
      <div style={{
        position: 'fixed', top: 64, left: 0, right: 0, zIndex: 999,
        background: 'rgba(5, 9, 26, 0.98)',
        backdropFilter: 'blur(24px)',
        borderBottom: menuOpen ? '1px solid rgba(34,220,168,0.12)' : 'none',
        overflow: 'hidden',
        maxHeight: menuOpen ? '420px' : '0',
        transition: 'max-height 0.35s ease, border-color 0.35s ease',
      }}>
        <div style={{ padding: '16px 24px 24px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {links.map(l => (
            <button key={l.label}
              onClick={() => scrollTo(l.href)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--text-secondary)', fontSize: '1rem', fontWeight: 400,
                padding: '12px 0', textAlign: 'left',
                fontFamily: 'var(--font-body)',
                borderBottom: '1px solid rgba(255,255,255,0.04)',
                transition: 'color 0.2s',
              }}
              onMouseEnter={e => e.currentTarget.style.color = 'var(--accent-teal)'}
              onMouseLeave={e => e.currentTarget.style.color = 'var(--text-secondary)'}
            >{l.label}</button>
          ))}
          <button
            onClick={() => scrollTo('#citation')}
            className="btn btn-primary"
            style={{ marginTop: 12, justifyContent: 'center', width: '100%' }}>
            Cite Paper
          </button>
        </div>
      </div>
    </>
  )
}
