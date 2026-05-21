import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../components/layout/Navbar'
import { getComplaintDetail, updateComplaintStatus, toggleUpvote, getUpvoteStatus } from '../services/complaintService'
import { useToast } from '../components/ui/Toast'
import { getMediaUrl } from '../services/api'

const CATEGORY_ICONS = {
  pothole: '🕳️', water_leak: '💧', streetlight: '💡',
  garbage: '🗑️', sewage: '🚿', electricity: '⚡',
  road_damage: '🛣️', other: '📋'
}

const STATUS_STEPS = ['pending', 'assigned', 'in_progress', 'resolved', 'closed']

const STATUS_CONFIG = {
  pending:     { color: '#ffb547', bg: 'rgba(255,181,71,0.1)',  label: 'Pending' },
  assigned:    { color: '#00c2ff', bg: 'rgba(0,194,255,0.1)',   label: 'Assigned' },
  in_progress: { color: '#a78bfa', bg: 'rgba(167,139,250,0.1)', label: 'In Progress' },
  resolved:    { color: '#00e5a0', bg: 'rgba(0,229,160,0.1)',   label: 'Resolved' },
  closed:      { color: '#555870', bg: 'rgba(85,88,112,0.1)',   label: 'Closed' },
}

const SLA_HOURS = {
  pwd: 72, water: 48, electricity: 24,
  sanitation: 96, traffic: 48, other: 120
}

export default function ComplaintDetail() {
  const { id }   = useParams()
  const navigate = useNavigate()
  const { user } = useSelector(s => s.auth)
  const toast    = useToast()

  const [complaint, setComplaint]       = useState(null)
  const [loading, setLoading]           = useState(true)
  const [updating, setUpdating]         = useState(false)
  const [error, setError]               = useState('')
  const [statusError, setStatusError]   = useState('')
  const [successMsg, setSuccessMsg]     = useState('')
  const [upvoted, setUpvoted]           = useState(false)
  const [upvoteCount, setUpvoteCount]   = useState(0)
  const [upvoting, setUpvoting]         = useState(false)

  useEffect(() => {
    getComplaintDetail(id)
      .then(res => {
        setComplaint(res.data)
        setUpvoteCount(res.data.upvote_count || 0)
      })
      .catch(() => setError('Complaint not found'))
      .finally(() => setLoading(false))

    getUpvoteStatus(id)
      .then(res => {
        setUpvoted(res.data.upvoted)
        setUpvoteCount(res.data.count)
      })
      .catch(() => {})
  }, [id])

  const handleStatusUpdate = async (newStatus) => {
    setUpdating(true)
    setStatusError('')
    setSuccessMsg('')
    try {
      const res = await updateComplaintStatus(id, newStatus)
      setComplaint(res.data)
      const msg = `Status updated to "${newStatus.replace('_', ' ')}"`
      setSuccessMsg(msg)
      toast(msg, 'success')
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to update status'
      setStatusError(msg)
      toast(msg, 'error')
    } finally {
      setUpdating(false)
    }
  }

  const handleUpvote = async () => {
    if (user?.role !== 'citizen') {
      toast('Only citizens can support complaints', 'error')
      return
    }
    setUpvoting(true)
    try {
      const res = await toggleUpvote(id)
      setUpvoted(res.data.upvoted)
      setUpvoteCount(res.data.count)
      toast(
        res.data.upvoted ? '👍 You supported this complaint!' : 'Support removed',
        res.data.upvoted ? 'success' : 'info'
      )
    } catch {
      toast('Failed to update support', 'error')
    } finally {
      setUpvoting(false)
    }
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '36px 24px' }}>
        {[1, 2, 3].map(i => (
          <div key={i} className="card" style={{ marginBottom: 16, height: 120 }}>
            <div className="skeleton" style={{ height: 20, width: '50%', marginBottom: 12 }} />
            <div className="skeleton" style={{ height: 14, width: '80%', marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 14, width: '60%' }} />
          </div>
        ))}
      </div>
    </div>
  )

  if (error || !complaint) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ textAlign: 'center', padding: 80 }}>
        <div style={{ fontSize: 56, marginBottom: 16 }}>❌</div>
        <h2 style={{ marginBottom: 8 }}>Complaint not found</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
          This complaint doesn't exist or you don't have access.
        </p>
        <button className="btn-primary" onClick={() => navigate(-1)}>← Go Back</button>
      </div>
    </div>
  )

  const currentStepIndex = STATUS_STEPS.indexOf(complaint.status)
  const cfg = STATUS_CONFIG[complaint.status] || STATUS_CONFIG.closed

  const deptType     = complaint.department_info?.dept_type || 'other'
  const slaHours     = SLA_HOURS[deptType] || 72
  const created      = new Date(complaint.created_at)
  const now          = new Date()
  const hoursElapsed = (now - created) / (1000 * 60 * 60)
  const hoursLeft    = slaHours - hoursElapsed
  const isOverdue    = hoursLeft < 0 && !['resolved', 'closed'].includes(complaint.status)
  const slaPercent   = Math.min((hoursElapsed / slaHours) * 100, 100)
  const imageUrl     = getMediaUrl(complaint.image)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '36px 24px' }}>

        {/* Back */}
        <button
          className="btn-outline"
          onClick={() => navigate(-1)}
          style={{ marginBottom: 24, padding: '8px 16px', fontSize: 13 }}
        >← Back</button>

        {/* Hero Image */}
        {imageUrl && (
          <div style={{
            height: 280, borderRadius: 16, overflow: 'hidden',
            marginBottom: 16, position: 'relative',
            animation: 'fadeUp 0.4s ease'
          }}>
            <img
              src={imageUrl}
              alt={complaint.title}
              onError={e => { e.target.parentElement.style.display = 'none' }}
              style={{
                width: '100%', height: '100%',
                objectFit: 'cover', display: 'block'
              }}
            />
            {/* Gradient overlay */}
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to top, rgba(15,17,23,0.8) 0%, transparent 60%)'
            }} />
            <div style={{
              position: 'absolute', bottom: 16, left: 16,
              display: 'flex', gap: 8
            }}>
              <span style={{
                background: 'rgba(0,0,0,0.6)',
                backdropFilter: 'blur(8px)',
                padding: '4px 12px', borderRadius: 20,
                fontSize: 12, fontWeight: 600, color: 'white',
                display: 'flex', alignItems: 'center', gap: 6
              }}>
                {CATEGORY_ICONS[complaint.category]} {complaint.category.replace('_', ' ')}
              </span>
              {isOverdue && (
                <span style={{
                  background: 'rgba(255,71,87,0.8)',
                  backdropFilter: 'blur(8px)',
                  padding: '4px 12px', borderRadius: 20,
                  fontSize: 12, fontWeight: 700, color: 'white'
                }}>⚠️ OVERDUE</span>
              )}
            </div>
          </div>
        )}

        {/* Header Card */}
        <div className="card" style={{ marginBottom: 16, animation: 'fadeUp 0.4s ease' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 24 }}>
            {!imageUrl && (
              <div style={{
                width: 56, height: 56, borderRadius: 14,
                background: 'var(--surface2)', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                fontSize: 28, flexShrink: 0
              }}>
                {CATEGORY_ICONS[complaint.category] || '📋'}
              </div>
            )}

            <div style={{ flex: 1 }}>
              <h1 style={{ fontSize: 22, marginBottom: 8 }}>{complaint.title}</h1>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{
                  background: cfg.bg, color: cfg.color,
                  padding: '4px 12px', borderRadius: 20,
                  fontSize: 12, fontWeight: 700, textTransform: 'uppercase',
                  display: 'inline-flex', alignItems: 'center', gap: 6
                }}>
                  <span className={`status-dot dot-${complaint.status}`} />
                  {cfg.label}
                </span>
                <span className={`badge badge-p${complaint.priority}`}>
                  Priority P{complaint.priority}
                </span>
                {!imageUrl && isOverdue && (
                  <span style={{
                    background: 'rgba(255,71,87,0.1)', color: '#ff4757',
                    border: '1px solid rgba(255,71,87,0.3)',
                    padding: '4px 12px', borderRadius: 20,
                    fontSize: 12, fontWeight: 700
                  }}>⚠️ OVERDUE</span>
                )}
              </div>
            </div>

            {/* Upvote Button */}
            <button
              onClick={handleUpvote}
              disabled={upvoting || user?.role !== 'citizen'}
              style={{
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', gap: 4,
                padding: '12px 16px', borderRadius: 12,
                border: `2px solid ${upvoted ? 'var(--accent)' : 'var(--border)'}`,
                background: upvoted ? 'rgba(0,194,255,0.1)' : 'var(--surface2)',
                cursor: (upvoting || user?.role !== 'citizen') ? 'not-allowed' : 'pointer',
                transition: 'all 0.2s', flexShrink: 0,
                opacity: user?.role !== 'citizen' ? 0.6 : 1
              }}
              onMouseEnter={e => {
                if (!upvoting && user?.role === 'citizen')
                  e.currentTarget.style.transform = 'scale(1.05)'
              }}
              onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
            >
              <span style={{ fontSize: 22 }}>{upvoting ? '⏳' : '👍'}</span>
              <span style={{
                fontFamily: 'Outfit, sans-serif', fontWeight: 800,
                fontSize: 16, color: upvoted ? 'var(--accent)' : 'var(--text-muted)'
              }}>{upvoteCount}</span>
              <span style={{
                fontSize: 9, fontWeight: 700, letterSpacing: 1,
                textTransform: 'uppercase',
                color: upvoted ? 'var(--accent)' : 'var(--text-dim)'
              }}>
                {upvoted ? 'SUPPORTED' : 'SUPPORT'}
              </span>
            </button>
          </div>

          {/* Progress Steps */}
          <div style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              {STATUS_STEPS.map((step, i) => (
                <div key={step} style={{ textAlign: 'center', flex: 1 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%',
                    background: i <= currentStepIndex ? 'var(--accent)' : 'var(--surface2)',
                    border: `2px solid ${i <= currentStepIndex ? 'var(--accent)' : 'var(--border)'}`,
                    color: i <= currentStepIndex ? '#0f1117' : 'var(--text-dim)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 6px', fontSize: 12, fontWeight: 800,
                    transition: 'all 0.3s',
                    boxShadow: i <= currentStepIndex ? '0 0 12px rgba(0,194,255,0.4)' : 'none'
                  }}>
                    {i < currentStepIndex ? '✓' : i + 1}
                  </div>
                  <div style={{
                    fontSize: 10,
                    color: i <= currentStepIndex ? 'var(--accent)' : 'var(--text-dim)',
                    fontWeight: i === currentStepIndex ? 700 : 400,
                    textTransform: 'capitalize', letterSpacing: 0.5
                  }}>
                    {step.replace('_', ' ')}
                  </div>
                </div>
              ))}
            </div>
            <div style={{ height: 3, background: 'var(--border)', borderRadius: 2 }}>
              <div style={{
                height: '100%', borderRadius: 2,
                background: 'linear-gradient(90deg, var(--accent), #0088bb)',
                width: `${(currentStepIndex / (STATUS_STEPS.length - 1)) * 100}%`,
                transition: 'width 0.5s ease',
                boxShadow: '0 0 8px rgba(0,194,255,0.5)'
              }} />
            </div>
          </div>

          {/* SLA Timer */}
          {!['resolved', 'closed'].includes(complaint.status) && (
            <div style={{
              background: isOverdue ? 'rgba(255,71,87,0.05)' : 'var(--surface2)',
              border: `1px solid ${isOverdue ? 'rgba(255,71,87,0.2)' : 'var(--border)'}`,
              borderRadius: 10, padding: '14px 16px', marginBottom: 20
            }}>
              <div style={{
                display: 'flex', justifyContent: 'space-between',
                alignItems: 'center', marginBottom: 8
              }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>
                  ⏱️ SLA Timer — {slaHours}h target
                </span>
                <span style={{
                  fontSize: 12, fontWeight: 700,
                  color: isOverdue ? '#ff4757' : hoursLeft < 12 ? '#ffb547' : '#00e5a0'
                }}>
                  {isOverdue
                    ? `Overdue by ${Math.abs(hoursLeft).toFixed(0)}h`
                    : `${hoursLeft.toFixed(0)}h remaining`}
                </span>
              </div>
              <div style={{ height: 6, background: 'var(--border)', borderRadius: 3 }}>
                <div style={{
                  height: '100%', borderRadius: 3,
                  width: `${slaPercent}%`,
                  background: isOverdue ? '#ff4757' : slaPercent > 75 ? '#ffb547' : 'var(--success)',
                  transition: 'width 0.3s ease'
                }} />
              </div>
            </div>
          )}

          {/* Description */}
          <div style={{
            background: 'var(--surface2)', borderRadius: 10,
            padding: '14px 16px', marginBottom: 16
          }}>
            <div style={{
              fontSize: 11, fontWeight: 700, color: 'var(--text-dim)',
              letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 8
            }}>Description</div>
            <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text-muted)' }}>
              {complaint.description}
            </p>
          </div>

          {/* Meta Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {[
              { label: 'Reported By',      value: complaint.citizen_name },
              { label: 'Department',       value: complaint.department_info?.name || 'Not assigned' },
              { label: 'Address',          value: complaint.address || 'Not provided' },
              { label: 'Community Support',value: `👍 ${upvoteCount} citizen${upvoteCount !== 1 ? 's' : ''} support this` },
              { label: 'Reported On',      value: new Date(complaint.created_at).toLocaleString('en-IN') },
              { label: 'Resolved On',      value: complaint.resolved_at
                  ? new Date(complaint.resolved_at).toLocaleString('en-IN')
                  : 'Not yet resolved' },
            ].map(({ label, value }) => (
              <div key={label} style={{
                background: 'var(--surface2)', borderRadius: 8, padding: '12px 14px'
              }}>
                <div style={{
                  fontSize: 10, fontWeight: 700, color: 'var(--text-dim)',
                  letterSpacing: 1, textTransform: 'uppercase', marginBottom: 4
                }}>{label}</div>
                <div style={{ fontSize: 13, color: 'var(--text)', fontWeight: 500 }}>{value}</div>
              </div>
            ))}
          </div>
        </div>

        {/* GPS Location */}
        {complaint.latitude && complaint.longitude && (
          <div className="card" style={{ marginBottom: 16, animation: 'fadeUp 0.4s ease 0.1s both' }}>
            <h3 style={{ fontSize: 14, marginBottom: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
              📍 Location
            </h3>
            <div style={{
              background: 'var(--surface2)', borderRadius: 8,
              padding: '12px 14px', fontSize: 13, color: 'var(--text-muted)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <span>
                {parseFloat(complaint.latitude).toFixed(4)}, {parseFloat(complaint.longitude).toFixed(4)}
              </span>
              <a
                href={`https://maps.google.com/?q=${complaint.latitude},${complaint.longitude}`}
                target="_blank" rel="noreferrer"
                style={{
                  color: 'var(--accent)', fontWeight: 600,
                  fontSize: 12, textDecoration: 'none',
                  display: 'flex', alignItems: 'center', gap: 4
                }}
              >
                Open in Maps →
              </a>
            </div>
          </div>
        )}

        {/* Community Support Card */}
        <div className="card" style={{
          marginBottom: 16,
          animation: 'fadeUp 0.4s ease 0.15s both',
          border: upvoted ? '1px solid rgba(0,194,255,0.3)' : '1px solid var(--border)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: 16, marginBottom: 4 }}>🤝 Community Support</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {upvoteCount === 0
                  ? 'Be the first to support this complaint'
                  : `${upvoteCount} citizen${upvoteCount !== 1 ? 's' : ''} have supported this issue`}
              </p>
            </div>

            <button
              onClick={handleUpvote}
              disabled={upvoting || user?.role !== 'citizen'}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '14px 24px', borderRadius: 12,
                border: `2px solid ${upvoted ? 'var(--accent)' : 'var(--border)'}`,
                background: upvoted
                  ? 'linear-gradient(135deg, rgba(0,194,255,0.15), rgba(0,136,187,0.1))'
                  : 'var(--surface2)',
                cursor: (upvoting || user?.role !== 'citizen') ? 'not-allowed' : 'pointer',
                transition: 'all 0.25s',
                opacity: user?.role !== 'citizen' ? 0.5 : 1,
              }}
              onMouseEnter={e => {
                if (!upvoting && user?.role === 'citizen') {
                  e.currentTarget.style.transform = 'translateY(-2px)'
                  e.currentTarget.style.boxShadow = upvoted
                    ? '0 4px 20px rgba(0,194,255,0.25)'
                    : '0 4px 20px rgba(0,0,0,0.3)'
                }
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'none'
                e.currentTarget.style.boxShadow = 'none'
              }}
            >
              <span style={{ fontSize: 24 }}>{upvoting ? '⏳' : '👍'}</span>
              <div style={{ textAlign: 'left' }}>
                <div style={{
                  fontFamily: 'Outfit, sans-serif', fontWeight: 800,
                  fontSize: 20, color: upvoted ? 'var(--accent)' : 'var(--text)',
                  lineHeight: 1
                }}>{upvoteCount}</div>
                <div style={{
                  fontSize: 10, fontWeight: 700, letterSpacing: 1,
                  textTransform: 'uppercase',
                  color: upvoted ? 'var(--accent)' : 'var(--text-dim)', marginTop: 2
                }}>
                  {upvoted ? 'SUPPORTED ✓' : 'SUPPORT'}
                </div>
              </div>
            </button>
          </div>

          {user?.role !== 'citizen' && (
            <div style={{
              marginTop: 12, fontSize: 12, color: 'var(--text-dim)',
              textAlign: 'center', padding: '8px',
              background: 'var(--surface2)', borderRadius: 8
            }}>
              ℹ️ Only citizens can support complaints
            </div>
          )}

          {/* Supporter avatars */}
          {upvoteCount > 0 && (
            <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex' }}>
                {Array.from({ length: Math.min(upvoteCount, 8) }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      width: 28, height: 28, borderRadius: '50%',
                      background: `hsl(${(i * 47) % 360}, 55%, 45%)`,
                      display: 'flex', alignItems: 'center',
                      justifyContent: 'center', fontSize: 11,
                      border: '2px solid var(--surface)',
                      marginLeft: i > 0 ? -8 : 0,
                      zIndex: 8 - i, position: 'relative'
                    }}
                  >👤</div>
                ))}
                {upvoteCount > 8 && (
                  <div style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: 'var(--surface2)',
                    border: '2px solid var(--border)',
                    display: 'flex', alignItems: 'center',
                    justifyContent: 'center', fontSize: 10,
                    fontWeight: 700, color: 'var(--text-muted)',
                    marginLeft: -8, zIndex: 0
                  }}>+{upvoteCount - 8}</div>
                )}
              </div>
              <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                supporting this issue
              </span>
            </div>
          )}
        </div>

        {/* Authority Actions */}
        {(user?.role === 'authority' || user?.role === 'admin') && (
          <div className="card" style={{
            borderLeft: '3px solid var(--accent)',
            animation: 'fadeUp 0.4s ease 0.2s both'
          }}>
            <h3 style={{ fontSize: 16, marginBottom: 4 }}>⚙️ Update Status</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
              Current: <strong style={{ color: cfg.color }}>{cfg.label}</strong>
            </p>

            {successMsg && (
              <div style={{
                background: 'rgba(0,229,160,0.1)', color: '#00e5a0',
                border: '1px solid rgba(0,229,160,0.2)',
                padding: '10px 14px', borderRadius: 8,
                fontSize: 14, marginBottom: 16
              }}>✅ {successMsg}</div>
            )}

            {statusError && (
              <div style={{
                background: 'rgba(255,71,87,0.1)', color: '#ff4757',
                border: '1px solid rgba(255,71,87,0.2)',
                padding: '10px 14px', borderRadius: 8,
                fontSize: 14, marginBottom: 16
              }}>⚠️ {statusError}</div>
            )}

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {STATUS_STEPS.filter(s => s !== complaint.status).map(s => {
                const sc = STATUS_CONFIG[s]
                return (
                  <button
                    key={s}
                    onClick={() => handleStatusUpdate(s)}
                    disabled={updating}
                    style={{
                      padding: '9px 18px', borderRadius: 8,
                      border: `1.5px solid ${sc.color}66`,
                      background: sc.bg, color: sc.color,
                      fontWeight: 700, fontSize: 13,
                      cursor: updating ? 'not-allowed' : 'pointer',
                      textTransform: 'capitalize',
                      opacity: updating ? 0.6 : 1,
                      transition: 'all 0.2s',
                      fontFamily: 'IBM Plex Sans, sans-serif'
                    }}
                    onMouseEnter={e => !updating && (e.currentTarget.style.transform = 'translateY(-1px)')}
                    onMouseLeave={e => (e.currentTarget.style.transform = 'none')}
                  >
                    {updating ? '...' : `Mark as ${s.replace('_', ' ')}`}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        <div style={{ height: 32 }} />
      </div>
    </div>
  )
}