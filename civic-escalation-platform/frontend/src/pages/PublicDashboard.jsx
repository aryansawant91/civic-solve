import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { getPublicStats } from '../services/complaintService'

const CATEGORY_ICONS = {
  pothole: '🕳️', water_leak: '💧', streetlight: '💡',
  garbage: '🗑️', sewage: '🚿', electricity: '⚡',
  road_damage: '🛣️', other: '📋'
}

const STATUS_CONFIG = {
  pending:     { color: '#ffb547', label: 'Pending' },
  assigned:    { color: '#00c2ff', label: 'Assigned' },
  in_progress: { color: '#a78bfa', label: 'In Progress' },
  resolved:    { color: '#00e5a0', label: 'Resolved' },
  closed:      { color: '#555870', label: 'Closed' },
}

export default function PublicDashboard() {
  const navigate = useNavigate()
  const { isAuthenticated, user } = useSelector(s => s.auth)
  const isLoggedIn = isAuthenticated && user

  const [stats, setStats]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getPublicStats()
      .then(res => setStats(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const goToDashboard = () => {
    if (user?.role === 'citizen')   navigate('/dashboard')
    else if (user?.role === 'authority') navigate('/authority')
    else navigate('/admin-panel')
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', fontFamily: 'IBM Plex Sans, sans-serif' }}>

      {/* ── Navbar ── */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(15,17,23,0.85)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid var(--border)',
        padding: '0 24px', height: 64,
        display: 'flex', alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg, var(--accent), #0066aa)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18
          }}>🏙️</div>
          <div>
            <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 16 }}>
              CivicSolve
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-dim)', letterSpacing: 1 }}>
              PUBLIC DASHBOARD
            </div>
          </div>
        </div>

        {/* Navbar right — changes based on login state */}
        <div style={{ display: 'flex', gap: 10 }}>
          {isLoggedIn ? (
            <button
              onClick={goToDashboard}
              className="btn-primary"
              style={{ padding: '8px 18px', fontSize: 13 }}
            >
              Go to Dashboard →
            </button>
          ) : (
            <>
              <button
                onClick={() => navigate('/login')}
                className="btn-outline"
                style={{ padding: '8px 18px', fontSize: 13 }}
              >Login</button>
              <button
                onClick={() => navigate('/register')}
                className="btn-primary"
                style={{ padding: '8px 18px', fontSize: 13 }}
              >Register Free</button>
            </>
          )}
        </div>
      </nav>

      {/* ── Login Prompt Banner — only when NOT logged in ── */}
      {!isLoggedIn && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(0,194,255,0.1), rgba(0,136,187,0.05))',
          borderBottom: '1px solid rgba(0,194,255,0.2)',
          padding: '12px 24px',
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 18 }}>👋</span>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              You're viewing live civic data.{' '}
              <strong style={{ color: 'var(--accent)' }}>
                Login to report issues & upvote complaints
              </strong>
              {' '}in your area.
            </span>
          </div>
          <button
            onClick={() => navigate('/register')}
            style={{
              padding: '7px 16px', borderRadius: 8, fontSize: 12,
              background: 'var(--accent)', color: '#0f1117',
              border: 'none', fontWeight: 700, cursor: 'pointer'
            }}
          >Join Now →</button>
        </div>
      )}

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 20px' }}>

        {/* ── Hero ── */}
        <div style={{ textAlign: 'center', marginBottom: 40, animation: 'fadeUp 0.5s ease' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: 'rgba(0,229,160,0.1)', border: '1px solid rgba(0,229,160,0.2)',
            borderRadius: 20, padding: '6px 16px', marginBottom: 16
          }}>
            <span style={{
              width: 8, height: 8, borderRadius: '50%',
              background: '#00e5a0', boxShadow: '0 0 8px #00e5a0',
              animation: 'pulse 2s infinite', display: 'inline-block'
            }} />
            <span style={{ fontSize: 12, color: '#00e5a0', fontWeight: 600 }}>
              LIVE CIVIC DATA
            </span>
          </div>
          <h1 style={{
            fontSize: 40, fontFamily: 'Outfit, sans-serif',
            fontWeight: 800, marginBottom: 12, letterSpacing: '-1px'
          }}>
            City Issue Tracker
          </h1>
          <p style={{ fontSize: 16, color: 'var(--text-muted)', maxWidth: 500, margin: '0 auto' }}>
            Real-time transparency into civic complaints, resolutions, and department performance.
          </p>
        </div>

        {/* ── Stat Cards ── */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 32 }}>
            {[1,2,3,4].map(i => (
              <div key={i} className="card" style={{ height: 100 }}>
                <div className="skeleton" style={{ height: 14, width: '50%', marginBottom: 12 }} />
                <div className="skeleton" style={{ height: 32, width: '40%' }} />
              </div>
            ))}
          </div>
        ) : stats && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 16, marginBottom: 32,
            animation: 'fadeUp 0.4s ease'
          }}>
            {[
              { label: 'Total Complaints', value: stats.total,            icon: '📋', color: '#00c2ff' },
              { label: 'Resolved',         value: stats.resolved,         icon: '✅', color: '#00e5a0' },
              { label: 'In Progress',      value: stats.in_progress,      icon: '⚙️', color: '#a78bfa' },
              { label: 'Resolution Rate',  value: `${stats.resolve_rate}%`, icon: '📈', color: '#ffb547' },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="card" style={{
                textAlign: 'center', padding: '24px 16px',
                border: `1px solid ${color}22`, transition: 'all 0.2s'
              }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-3px)'
                  e.currentTarget.style.boxShadow = `0 8px 30px ${color}22`
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'none'
                  e.currentTarget.style.boxShadow = 'var(--shadow)'
                }}
              >
                <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
                <div style={{
                  fontFamily: 'Outfit, sans-serif', fontWeight: 800,
                  fontSize: 32, color, lineHeight: 1, marginBottom: 6
                }}>{value}</div>
                <div style={{
                  fontSize: 12, color: 'var(--text-dim)',
                  fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase'
                }}>{label}</div>
              </div>
            ))}
          </div>
        )}

        {/* ── Main Grid: Map + Category ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16, marginBottom: 16 }}>

          {/* Map */}
          <div className="card" style={{ padding: 0, overflow: 'hidden', minHeight: 380 }}>
            <div style={{
              padding: '16px 20px', borderBottom: '1px solid var(--border)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>📍 Complaint Locations</h3>
              <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                {stats?.recent?.filter(c => c.latitude).length || 0} pinned
              </span>
            </div>
            <div style={{
              background: 'var(--surface2)', minHeight: 340,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              position: 'relative', overflow: 'hidden'
            }}>
              <div style={{
                position: 'absolute', inset: 0,
                backgroundImage: 'linear-gradient(rgba(0,194,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0,194,255,0.05) 1px, transparent 1px)',
                backgroundSize: '40px 40px'
              }} />
              {stats?.recent?.filter(c => c.latitude).map((c, i) => {
                const sc   = STATUS_CONFIG[c.status] || STATUS_CONFIG.pending
                const left = 10 + (i * 73 + 17) % 80
                const top  = 10 + (i * 47 + 23) % 75
                return (
                  <div key={c.id} title={c.title} style={{
                    position: 'absolute', left: `${left}%`, top: `${top}%`,
                    transform: 'translate(-50%, -50%)',
                    width: 28, height: 28, borderRadius: '50%',
                    background: sc.color + '33', border: `2px solid ${sc.color}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13, cursor: 'pointer', transition: 'transform 0.2s',
                    boxShadow: `0 0 10px ${sc.color}44`,
                    animation: `pulse 3s ease ${i * 0.3}s infinite`
                  }}
                    onMouseEnter={e => e.currentTarget.style.transform = 'translate(-50%, -50%) scale(1.4)'}
                    onMouseLeave={e => e.currentTarget.style.transform = 'translate(-50%, -50%) scale(1)'}
                  >
                    {CATEGORY_ICONS[c.category] || '📋'}
                  </div>
                )
              })}
              {(!stats || stats.recent?.filter(c => c.latitude).length === 0) && (
                <div style={{ textAlign: 'center', color: 'var(--text-dim)', zIndex: 1 }}>
                  <div style={{ fontSize: 40, marginBottom: 8 }}>🗺️</div>
                  <div style={{ fontSize: 13 }}>No location data yet</div>
                </div>
              )}
              <div style={{
                position: 'absolute', bottom: 12, right: 12,
                display: 'flex', flexDirection: 'column', gap: 4,
                background: 'rgba(15,17,23,0.8)', borderRadius: 8,
                padding: '8px 12px', backdropFilter: 'blur(10px)'
              }}>
                {Object.entries(STATUS_CONFIG).slice(0, 4).map(([key, val]) => (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: val.color }} />
                    <span style={{ color: 'var(--text-muted)' }}>{val.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="card" style={{ minHeight: 380 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>📊 By Category</h3>
            {loading ? (
              [1,2,3,4,5].map(i => (
                <div key={i} style={{ marginBottom: 14 }}>
                  <div className="skeleton" style={{ height: 12, width: '60%', marginBottom: 6 }} />
                  <div className="skeleton" style={{ height: 6, width: '100%' }} />
                </div>
              ))
            ) : stats?.by_category?.map((cat, i) => {
              const max = stats.by_category[0]?.count || 1
              const pct = Math.round((cat.count / max) * 100)
              return (
                <div key={cat.category} style={{ marginBottom: 14, animation: `fadeUp 0.3s ease ${i * 0.05}s both` }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, fontSize: 12 }}>
                    <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                      {CATEGORY_ICONS[cat.category] || '📋'}
                      <span style={{ textTransform: 'capitalize' }}>{cat.category.replace('_', ' ')}</span>
                    </span>
                    <span style={{ color: 'var(--accent)', fontWeight: 700 }}>{cat.count}</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--border)', borderRadius: 3 }}>
                    <div style={{
                      height: '100%', borderRadius: 3, width: `${pct}%`,
                      background: 'linear-gradient(90deg, var(--accent), #0088bb)',
                      transition: 'width 0.8s ease',
                      boxShadow: '0 0 6px rgba(0,194,255,0.4)'
                    }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Department Performance ── */}
        {stats?.by_department?.length > 0 && (
          <div className="card" style={{ marginBottom: 16, animation: 'fadeUp 0.4s ease 0.2s both' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>🏛️ Department Load</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
              {stats.by_department.map((dept, i) => (
                <div key={dept.department__name} style={{
                  background: 'var(--surface2)', borderRadius: 10,
                  padding: '14px 16px', textAlign: 'center',
                  animation: `fadeUp 0.3s ease ${i * 0.05}s both`
                }}>
                  <div style={{
                    fontFamily: 'Outfit, sans-serif', fontWeight: 800,
                    fontSize: 28, color: 'var(--accent)', marginBottom: 4
                  }}>{dept.count}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-dim)', fontWeight: 600 }}>
                    {dept.department__name}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Recent Complaints Feed ── */}
        <div className="card" style={{ animation: 'fadeUp 0.4s ease 0.3s both' }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            alignItems: 'center', marginBottom: 20
          }}>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>🕐 Recent Complaints</h3>
            {!isLoggedIn && (
              <button
                onClick={() => navigate('/register')}
                style={{
                  fontSize: 12, color: 'var(--accent)',
                  background: 'none', border: 'none',
                  cursor: 'pointer', fontWeight: 600
                }}
              >Login to report yours →</button>
            )}
          </div>

          {loading ? (
            [1,2,3].map(i => (
              <div key={i} style={{ marginBottom: 12, padding: '14px', background: 'var(--surface2)', borderRadius: 10 }}>
                <div className="skeleton" style={{ height: 14, width: '60%', marginBottom: 8 }} />
                <div className="skeleton" style={{ height: 11, width: '40%' }} />
              </div>
            ))
          ) : stats?.recent?.map((c, i) => {
            const sc = STATUS_CONFIG[c.status] || STATUS_CONFIG.pending
            return (
              <div key={c.id} style={{
                display: 'flex', alignItems: 'center', gap: 14,
                padding: '14px', borderRadius: 10,
                background: 'var(--surface2)', marginBottom: 10,
                animation: `fadeUp 0.3s ease ${i * 0.04}s both`,
                transition: 'all 0.2s', cursor: 'default'
              }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(0,194,255,0.05)'}
                onMouseLeave={e => e.currentTarget.style.background = 'var(--surface2)'}
              >
                <div style={{
                  width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                  background: sc.color + '22', border: `1px solid ${sc.color}44`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18
                }}>
                  {CATEGORY_ICONS[c.category] || '📋'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 13, fontWeight: 600, color: 'var(--text)',
                    marginBottom: 3, whiteSpace: 'nowrap',
                    overflow: 'hidden', textOverflow: 'ellipsis'
                  }}>{c.title}</div>
                  <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--text-dim)', flexWrap: 'wrap' }}>
                    {c.address && <span>📍 {c.address.split(',')[0]}</span>}
                    {c.department && <span>🏛️ {c.department}</span>}
                    <span>🕐 {new Date(c.created_at).toLocaleDateString('en-IN')}</span>
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                  <span style={{
                    background: sc.color + '22', color: sc.color,
                    padding: '3px 10px', borderRadius: 20,
                    fontSize: 10, fontWeight: 700, textTransform: 'uppercase'
                  }}>{sc.label}</span>
                  {c.upvote_count > 0 && (
                    <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>👍 {c.upvote_count}</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* ── Bottom CTA — only when NOT logged in ── */}
        {!isLoggedIn && (
          <div style={{ textAlign: 'center', padding: '48px 24px', animation: 'fadeUp 0.4s ease 0.4s both' }}>
            <h2 style={{ fontSize: 28, fontFamily: 'Outfit, sans-serif', marginBottom: 12 }}>
              See an issue in your area?
            </h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24, fontSize: 15 }}>
              Join CivicSolve to report problems, upvote complaints, and track resolutions.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={() => navigate('/register')}
                className="btn-primary"
                style={{ padding: '14px 32px', fontSize: 15 }}
              >🚀 Get Started Free</button>
              <button
                onClick={() => navigate('/login')}
                className="btn-outline"
                style={{ padding: '14px 32px', fontSize: 15 }}
              >Login →</button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}