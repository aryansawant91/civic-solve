import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../components/layout/Navbar'
import { getCommunityFeed, toggleUpvote } from '../services/complaintService'
import { useToast } from '../components/ui/Toast'
import { getMediaUrl } from '../services/api'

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

const CATEGORIES = [
  { value: 'all',         label: 'All',      icon: '🌐' },
  { value: 'pothole',     label: 'Pothole',  icon: '🕳️' },
  { value: 'water_leak',  label: 'Water',    icon: '💧' },
  { value: 'streetlight', label: 'Light',    icon: '💡' },
  { value: 'garbage',     label: 'Garbage',  icon: '🗑️' },
  { value: 'sewage',      label: 'Sewage',   icon: '🚿' },
  { value: 'electricity', label: 'Electric', icon: '⚡' },
  { value: 'road_damage', label: 'Road',     icon: '🛣️' },
  { value: 'other',       label: 'Other',    icon: '📋' },
]

export default function CommunityFeed() {
  const navigate = useNavigate()
  const toast    = useToast()
  const { user } = useSelector(s => s.auth)

  const [complaints, setComplaints]         = useState([])
  const [loading, setLoading]               = useState(true)
  const [location, setLocation]             = useState(null)
  const [locating, setLocating]             = useState(false)
  const [locationDenied, setLocationDenied] = useState(false)
  const [locationAsked, setLocationAsked]   = useState(false)
  const [sort, setSort]                     = useState('upvotes')
  const [category, setCategory]             = useState('all')
  const [radius, setRadius]                 = useState(10)
  const [upvotingId, setUpvotingId]         = useState(null)

  const fetchFeed = useCallback(async (loc) => {
    setLoading(true)
    try {
      const params = { sort }
      if (loc) {
        params.lat    = loc.lat
        params.lng    = loc.lng
        params.radius = radius
      }
      if (category !== 'all') params.category = category
      const res = await getCommunityFeed(params)
      setComplaints(res.data)
    } catch {
      toast('Failed to load feed', 'error')
    } finally {
      setLoading(false)
    }
  }, [sort, category, radius])

  const requestLocation = () => {
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setLocation(loc)
        setLocating(false)
        setLocationAsked(true)
        toast('📍 Showing issues near you!', 'success')
        fetchFeed(loc)
      },
      () => {
        setLocating(false)
        setLocationDenied(true)
        setLocationAsked(true)
        toast('Location denied — showing all issues', 'info')
        fetchFeed(null)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  useEffect(() => {
    if (!locationAsked) requestLocation()
  }, [])

  useEffect(() => {
    if (locationAsked) fetchFeed(location)
  }, [sort, category, radius, fetchFeed])

  const handleUpvote = async (e, complaintId) => {
    e.stopPropagation()
    if (user?.role !== 'citizen') {
      toast('Only citizens can support complaints', 'error')
      return
    }
    setUpvotingId(complaintId)
    try {
      const res = await toggleUpvote(complaintId)
      setComplaints(prev => prev.map(c =>
        c.id === complaintId
          ? { ...c, upvote_count: res.data.count, user_upvoted: res.data.upvoted }
          : c
      ))
    } catch {
      toast('Failed to update support', 'error')
    } finally {
      setUpvotingId(null)
    }
  }

  // Location permission screen
  if (!locationAsked) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
        <Navbar />
        <div style={{
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          minHeight: 'calc(100vh - 64px)',
          padding: '40px 24px', textAlign: 'center'
        }}>
          <div style={{
            width: 100, height: 100, borderRadius: '50%',
            background: 'rgba(0,194,255,0.1)',
            border: '2px solid rgba(0,194,255,0.3)',
            display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 44,
            marginBottom: 28,
            boxShadow: '0 0 40px rgba(0,194,255,0.15)',
            animation: 'pulse 2s infinite'
          }}>📍</div>

          <h2 style={{ fontSize: 28, marginBottom: 12, letterSpacing: '-0.5px' }}>
            Find Issues Near You
          </h2>
          <p style={{
            color: 'var(--text-muted)', fontSize: 15,
            maxWidth: 380, marginBottom: 36, lineHeight: 1.7
          }}>
            Allow location access to see civic issues reported in your neighborhood and support the ones that matter to you.
          </p>

          <button
            onClick={requestLocation}
            disabled={locating}
            className="btn-primary"
            style={{ padding: '14px 36px', fontSize: 16, marginBottom: 14, borderRadius: 12 }}
          >
            {locating ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{
                  width: 18, height: 18,
                  border: '2px solid #0f1117',
                  borderTopColor: 'transparent',
                  borderRadius: '50%',
                  display: 'inline-block',
                  animation: 'spin 0.8s linear infinite'
                }} />
                Detecting location...
              </span>
            ) : '📍 Allow Location Access'}
          </button>

          <button
            onClick={() => { setLocationAsked(true); fetchFeed(null) }}
            className="btn-outline"
            style={{ padding: '12px 28px', fontSize: 14, borderRadius: 12 }}
          >
            Skip — Show All Issues
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <div style={{ maxWidth: 680, margin: '0 auto', padding: '24px 16px' }}>

        {/* Header */}
        <div style={{ marginBottom: 20, animation: 'fadeUp 0.4s ease' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
            <div>
              <div style={{
                fontSize: 11, color: 'var(--text-dim)',
                letterSpacing: 2, textTransform: 'uppercase', marginBottom: 4
              }}>Community Feed</div>
              <h1 style={{ fontSize: 26, letterSpacing: '-0.5px' }}>Issues Near You</h1>
            </div>
            <div style={{ textAlign: 'right' }}>
              {location ? (
                <div style={{ fontSize: 12, color: 'var(--success)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{
                    width: 8, height: 8, borderRadius: '50%',
                    background: 'var(--success)',
                    boxShadow: '0 0 6px var(--success)',
                    animation: 'pulse 2s infinite', display: 'inline-block'
                  }} />
                  Live — {radius}km radius
                </div>
              ) : (
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>📍 All areas</div>
              )}
              <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 2 }}>
                {complaints.length} issues found
              </div>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div style={{
          display: 'flex', gap: 8, marginBottom: 16,
          overflowX: 'auto', paddingBottom: 4,
          scrollbarWidth: 'none',
        }}>
          {CATEGORIES.map(({ value, label, icon }) => (
            <button
              key={value}
              onClick={() => setCategory(value)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '7px 14px', borderRadius: 20, whiteSpace: 'nowrap',
                border: '1px solid',
                borderColor: category === value ? 'var(--accent)' : 'var(--border)',
                background: category === value ? 'var(--accent-dim)' : 'var(--surface)',
                color: category === value ? 'var(--accent)' : 'var(--text-muted)',
                fontSize: 12, fontWeight: 600, cursor: 'pointer',
                flexShrink: 0, transition: 'all 0.2s'
              }}
            >
              {icon} {label}
            </button>
          ))}
        </div>

        {/* Sort + Radius */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 20, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{
            display: 'flex', gap: 0, borderRadius: 8,
            overflow: 'hidden', border: '1px solid var(--border)'
          }}>
            {[
              { value: 'upvotes', label: '🔥 Top' },
              { value: 'recent',  label: '🕐 Recent' },
            ].map(({ value, label }) => (
              <button
                key={value}
                onClick={() => setSort(value)}
                style={{
                  padding: '8px 16px', fontSize: 12, fontWeight: 600,
                  border: 'none', cursor: 'pointer', transition: 'all 0.2s',
                  background: sort === value ? 'var(--accent)' : 'var(--surface)',
                  color: sort === value ? '#0f1117' : 'var(--text-muted)',
                }}
              >{label}</button>
            ))}
          </div>

          {location && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                📍 Radius:
              </span>
              <input
                type="range" min={1} max={50} value={radius}
                onChange={e => setRadius(Number(e.target.value))}
                style={{
                  flex: 1, accentColor: 'var(--accent)',
                  cursor: 'pointer', background: 'transparent',
                  border: 'none', padding: 0
                }}
              />
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', minWidth: 40 }}>
                {radius}km
              </span>
            </div>
          )}
        </div>

        {/* Feed */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[1, 2, 3].map(i => (
              <div key={i} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="skeleton" style={{ height: 180, borderRadius: 0 }} />
                <div style={{ padding: '16px 18px' }}>
                  <div className="skeleton" style={{ height: 18, width: '70%', marginBottom: 10 }} />
                  <div className="skeleton" style={{ height: 13, width: '50%', marginBottom: 8 }} />
                  <div className="skeleton" style={{ height: 13, width: '40%' }} />
                </div>
              </div>
            ))}
          </div>
        ) : complaints.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px 40px' }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>🌟</div>
            <h3 style={{ marginBottom: 8 }}>No issues in this area</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
              Your neighborhood looks clean! Be the first to report an issue.
            </p>
            {user?.role === 'citizen' && (
              <button className="btn-primary" onClick={() => navigate('/submit')}>
                + Report an Issue
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {complaints.map((c, i) => {
              const sc         = STATUS_CONFIG[c.status] || STATUS_CONFIG.pending
              const isUpvoting = upvotingId === c.id
              const imageUrl   = getMediaUrl(c.image)

              return (
                <div
                  key={c.id}
                  className="card"
                  style={{
                    padding: 0, overflow: 'hidden',
                    animation: `fadeUp 0.3s ease ${i * 0.04}s both`,
                    transition: 'all 0.2s',
                    border: c.user_upvoted
                      ? '1px solid rgba(0,194,255,0.25)'
                      : '1px solid var(--border)',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 8px 40px rgba(0,0,0,0.4)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.transform = 'none'
                    e.currentTarget.style.boxShadow = 'var(--shadow)'
                  }}
                >
                  {/* Image */}
                  {imageUrl && (
                    <div
                      onClick={() => navigate(`/complaints/${c.id}`)}
                      style={{
                        height: 200, overflow: 'hidden',
                        background: 'var(--surface2)',
                        cursor: 'pointer', position: 'relative'
                      }}
                    >
                      <img
                        src={imageUrl}
                        alt={c.title}
                        onError={e => { e.target.parentElement.style.display = 'none' }}
                        style={{
                          width: '100%', height: '100%',
                          objectFit: 'cover', display: 'block',
                          transition: 'transform 0.4s ease'
                        }}
                        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.03)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                      />
                      {/* Category badge over image */}
                      <div style={{
                        position: 'absolute', top: 12, left: 12,
                        background: 'rgba(0,0,0,0.65)',
                        backdropFilter: 'blur(8px)',
                        padding: '4px 10px', borderRadius: 20,
                        fontSize: 12, fontWeight: 600, color: 'white',
                        display: 'flex', alignItems: 'center', gap: 5
                      }}>
                        {CATEGORY_ICONS[c.category]} {c.category.replace('_', ' ')}
                      </div>
                      {/* Distance badge */}
                      {c.distance_km !== null && c.distance_km !== undefined && (
                        <div style={{
                          position: 'absolute', top: 12, right: 12,
                          background: 'rgba(0,194,255,0.85)',
                          backdropFilter: 'blur(8px)',
                          padding: '4px 10px', borderRadius: 20,
                          fontSize: 11, fontWeight: 700, color: '#0f1117'
                        }}>
                          🚶 {c.distance_km}km
                        </div>
                      )}
                    </div>
                  )}

                  {/* Content */}
                  <div
                    onClick={() => navigate(`/complaints/${c.id}`)}
                    style={{ padding: '16px 18px 12px', cursor: 'pointer' }}
                  >
                    {/* Top row */}
                    <div style={{
                      display: 'flex', justifyContent: 'space-between',
                      alignItems: 'flex-start', marginBottom: 8
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
                        {!imageUrl && (
                          <span style={{ fontSize: 22 }}>{CATEGORY_ICONS[c.category] || '📋'}</span>
                        )}
                        <div style={{ flex: 1 }}>
                          <div style={{
                            fontSize: 15, fontWeight: 700,
                            color: 'var(--text)', lineHeight: 1.3
                          }}>
                            {c.title}
                          </div>
                          {!imageUrl && (
                            <div style={{
                              fontSize: 11, color: 'var(--text-dim)',
                              marginTop: 2, textTransform: 'capitalize'
                            }}>
                              {c.category.replace('_', ' ')}
                            </div>
                          )}
                        </div>
                      </div>
                      <span style={{
                        background: sc.color + '22', color: sc.color,
                        padding: '3px 10px', borderRadius: 20,
                        fontSize: 10, fontWeight: 700,
                        textTransform: 'uppercase', flexShrink: 0,
                        marginLeft: 8
                      }}>
                        {sc.label}
                      </span>
                    </div>

                    {/* Description */}
                    <p style={{
                      fontSize: 13, color: 'var(--text-muted)',
                      lineHeight: 1.5, marginBottom: 10,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden'
                    }}>
                      {c.description}
                    </p>

                    {/* Meta */}
                    <div style={{
                      display: 'flex', gap: 12, fontSize: 11,
                      color: 'var(--text-dim)', flexWrap: 'wrap'
                    }}>
                      {c.address && (
                        <span>📍 {c.address.split(',').slice(0, 2).join(',').trim()}</span>
                      )}
                      {!imageUrl && c.distance_km !== null && c.distance_km !== undefined && (
                        <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                          🚶 {c.distance_km}km away
                        </span>
                      )}
                      <span>🕐 {new Date(c.created_at).toLocaleDateString('en-IN')}</span>
                      {c.department_info && (
                        <span>🏛️ {c.department_info.name}</span>
                      )}
                    </div>
                  </div>

                  {/* Action Bar */}
                  <div style={{
                    borderTop: '1px solid var(--border)',
                    padding: '10px 18px',
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'rgba(255,255,255,0.02)'
                  }}>
                    {/* Upvote Button */}
                    <button
                      onClick={(e) => handleUpvote(e, c.id)}
                      disabled={isUpvoting || user?.role !== 'citizen'}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        padding: '8px 18px', borderRadius: 20,
                        border: `1.5px solid ${c.user_upvoted ? 'var(--accent)' : 'var(--border)'}`,
                        background: c.user_upvoted ? 'var(--accent-dim)' : 'transparent',
                        cursor: (isUpvoting || user?.role !== 'citizen') ? 'not-allowed' : 'pointer',
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={e => {
                        if (!isUpvoting && user?.role === 'citizen')
                          e.currentTarget.style.transform = 'scale(1.05)'
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.transform = 'scale(1)'
                      }}
                    >
                      <span style={{
                        fontSize: 18,
                        filter: c.user_upvoted ? 'none' : 'grayscale(80%)',
                        transition: 'all 0.2s'
                      }}>
                        {isUpvoting ? '⏳' : '👍'}
                      </span>
                      <span style={{
                        fontFamily: 'Outfit, sans-serif',
                        fontWeight: 700, fontSize: 15,
                        color: c.user_upvoted ? 'var(--accent)' : 'var(--text-muted)'
                      }}>
                        {c.upvote_count || 0}
                      </span>
                      <span style={{
                        fontSize: 12, fontWeight: 600,
                        color: c.user_upvoted ? 'var(--accent)' : 'var(--text-dim)'
                      }}>
                        {c.user_upvoted ? 'Supported ✓' : 'Support'}
                      </span>
                    </button>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <span className={`badge badge-p${c.priority}`}>
                        P{c.priority}
                      </span>
                      <button
                        onClick={() => navigate(`/complaints/${c.id}`)}
                        style={{
                          padding: '7px 14px', borderRadius: 20,
                          border: '1px solid var(--border)',
                          background: 'transparent',
                          color: 'var(--text-muted)',
                          fontSize: 12, fontWeight: 600, cursor: 'pointer'
                        }}
                      >
                        Details →
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div style={{ height: 40 }} />
      </div>
    </div>
  )
}