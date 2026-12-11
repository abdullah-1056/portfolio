import { useEffect, useState } from 'react'

const AGENTS = [
  { id: 1, name: 'Lead.AI', color: '#00d2ff' },
  { id: 2, name: 'Sentinel', color: '#00f0ff' },
  { id: 3, name: 'Architect', color: '#00ff88' },
  { id: 4, name: 'Kernel', color: '#ffb700' },
  { id: 5, name: 'Neural', color: '#c054ff' }
]

export default function AgentSwarm({ theme = 'blue', dockLabel = 'ABDULLAH' }) {
  const [isPlaying, setIsPlaying] = useState(true)
  const [scrollProgress, setScrollProgress] = useState(0)
  const [layerCount, setLayerCount] = useState(12)
  const [wireframeMode, setWireframeMode] = useState(false)
  const [isDesktop, setIsDesktop] = useState(typeof window !== 'undefined' ? window.innerWidth >= 960 : true)

  useEffect(() => {
    function handleResize() {
      setIsDesktop(window.innerWidth >= 960)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  useEffect(() => {
    if (!isDesktop) return

    function updateScrollMetrics() {
      const scrollY = window.scrollY
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      const ratio = Math.min(1, Math.max(0, scrollY / maxScroll))
      setScrollProgress(Math.round(ratio * 100))
      setLayerCount(Math.min(252, Math.max(12, Math.round(12 + ratio * 240))))
    }

    updateScrollMetrics()
    window.addEventListener('scroll', updateScrollMetrics, { passive: true })
    window.addEventListener('resize', updateScrollMetrics)

    return () => {
      window.removeEventListener('scroll', updateScrollMetrics)
      window.removeEventListener('resize', updateScrollMetrics)
    }
  }, [isDesktop])

  // Toggle wireframe mode from bottom dock
  useEffect(() => {
    if (wireframeMode) {
      document.body.classList.add('hud-wireframe-active')
    } else {
      document.body.classList.remove('hud-wireframe-active')
    }
    return () => {
      document.body.classList.remove('hud-wireframe-active')
    }
  }, [wireframeMode])

  if (!isDesktop) return null

  const leadColor = theme === 'blue' ? '#00d2ff' : '#ff1e44'

  return (
    <>
      {/* Futuristic Bottom Player / Agent Swarm Dock */}
      <div className="agent-dock-bar">
        <div className="dock-pips">
          {AGENTS.map((a, i) => {
            const pipColor = i === 0 ? leadColor : a.color
            return (
              <span
                key={a.id}
                className="dock-pip"
                style={{ background: pipColor, boxShadow: `0 0 6px ${pipColor}88` }}
                title={a.name}
              />
            )
          })}
        </div>

        <div className="dock-label">
          <span className="dock-count">{dockLabel || 'ABDULLAH'}</span>
          <span className="dock-layers">// {layerCount} / 252 LAYERS</span>
        </div>

        <div className="dock-progress-track" title={`Scroll Position: ${scrollProgress}%`}>
          <div className="dock-progress-fill" style={{ width: `${Math.max(6, scrollProgress)}%` }} />
        </div>

        <div className="dock-status-pill">
          <span className="dock-live-dot" />
          <span>{isPlaying ? 'SENTRY' : 'PAUSED'}</span>
        </div>

        <button
          type="button"
          className={`dock-btn dock-wireframe-btn ${wireframeMode ? 'active' : ''}`}
          onClick={() => setWireframeMode(!wireframeMode)}
          title="Toggle Wireframe HUD Mode"
          aria-label="Toggle wireframe inspector"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="3 3" />
            <line x1="3" y1="9" x2="21" y2="9" />
            <line x1="9" y1="21" x2="9" y2="9" />
          </svg>
          <span>HUD</span>
        </button>

        <button
          type="button"
          className="dock-btn dock-toggle-btn"
          onClick={() => setIsPlaying(!isPlaying)}
          aria-label={isPlaying ? 'Pause swarm' : 'Play swarm'}
          title={isPlaying ? 'Pause Swarm' : 'Resume Swarm'}
        >
          {isPlaying ? (
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          ) : (
            <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          )}
        </button>
      </div>
    </>
  )
}
