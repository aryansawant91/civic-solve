import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Navbar from '../components/layout/Navbar'
import { getMyComplaints } from '../services/complaintService'
import { useToast } from '../components/ui/Toast'

const CATEGORY_ICONS = {
  pothole: '🕳️', water_leak: '💧', streetlight: '💡',
  garbage: '🗑️', sewage: '🚿', electricity: '⚡',
  road_damage: '🛣️', other: '📋'
}

const PRIORITY_LABELS = { 1: 'P1', 2: 'P2', 3: 'P3', 4: 'P4' }

export default function CitizenDashboard() {
  const navigate = useNavigate()
  const { user } = useSelector(s => s.auth)
  const toast    = useToast()
  const [complaints, setComplaints]       = useState([])
  const [loading, setLoading]             = useState(true)
  const [filter, setFilter]               = useState('all')
  const [search, setSearch]               = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  useEffect(() => {
    getMyComplaints()
      .then(res => {
        setComplaints(res.data)
        const pending = res.data.filter(c => c.status === 'pending').length
        if (pending > 0) toast(`You have ${pending} pending complaint${pending > 1 ? 's' : ''}`, 'info')
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const filtered = complaints
    .filter(c => filter === 'all' || c.status === filter)
    .filter(c => categoryFilter === 'all' || c.category === categoryFilter)
    .filter(c =>
      search === '' ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description?.toLowerCase().includes(search.toLowerCase()) ||
      c.address?.toLowerCase().includes(search.toLowerCase())
    )

  const stats = {
    total:      complaints.length,
    pending:    complaints.filter(c => c.status === 'pending').length,
    inProgress: complaints.filter(c => ['assigned', 'in_progress'].includes(c.status)).length,
    resolved:   complaints.filter(c => c.status === 'resolved').length,
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '36px 24px' }}>

        {/* Header */}
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'flex-start', marginBottom: 36,
          animation: 'fadeUp 0.4s ease'
        }}>
          <div>
            <div style={{
              fontSize: 11, color: 'var(--text-dim)',
              letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6
            }}>
              Citizen Portal
            </div>
            <h1 style={{ fontSize: 32, letterSpacing: '-0.5px' }}>
              Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
              <span style={{ color: 'var(--accent)' }}>{user?.full_name?.split(' ')[0]}</span>
            </h1>
            <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>
              {complaints.length === 0
                ? 'No complaints yet. Report your first civic issue.'
                : `You have ${stats.pending} pending and ${stats.inProgress} in-progress issues.`}
            </p>
          </div>
          <button
            className="btn-primary"
            onClick={() => navigate('/submit')}
            style={{ padding: '12px 24px', fontSize: 14, whiteSpace: 'nowrap' }}
          >
            + Report Issue
          </button>
        </div>

        {/* Stats */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 16, marginBottom: 36,
        }}>
          {[
            { label: 'Total',       value: stats.total,      color: 'var(--accent)',  icon: '📋', key: 'all' },
            { label: 'Pending',     value: stats.pending,    color: 'var(--warning)', icon: '⏳', key: 'pending' },
            { label: 'In Progress', value: stats.inProgress, color: 'var(--purple)',  icon: '🔧', key: 'in_progress' },
            { label: 'Resolved',    value: stats.resolved,   color: 'var(--success)', icon: '✅', key: 'resolved' },
          ].map(({ label, value, color, icon, key }, i) => (
            <div
              key={label}
              onClick={() => setFilter(key)}
              className="card"
              style={{
                cursor: 'pointer',
                border: filter === key ? `1px solid ${color}66` : '1px solid var(--border)',
                background: filter === key ? color + '11' : 'var(--surface)',
                transition: 'all 0.2s',
                animation: `fadeUp 0.4s ease ${i * 0.08}s both`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{
                    fontFamily: 'Outfit, sans-serif', fontWeight: 800,
                    fontSize: 36, color, lineHeight: 1
                  }}>{value}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>{label}</div>
                </div>
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: color + '22',
                  display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 18
                }}>{icon}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Search + Filter Bar */}
        <div style={{
          display: 'flex', gap: 12, marginBottom: 20,
          flexWrap: 'wrap', alignItems: 'center'
        }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <span style={{
              position: 'absolute', left: 12, top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-dim)', fontSize: 14,
              pointerEvents: 'none'
            }}>🔍</span>
            <input
              placeholder="Search complaints..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
          </div>
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            style={{ width: 'auto', minWidth: 140 }}
          >
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="assigned">Assigned</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            style={{ width: 'auto', minWidth: 160 }}
          >
            <option value="all">All Categories</option>
            <option value="pothole">🕳️ Pothole</option>
            <option value="water_leak">💧 Water Leak</option>
            <option value="streetlight">💡 Streetlight</option>
            <option value="garbage">🗑️ Garbage</option>
            <option value="sewage">🚿 Sewage</option>
            <option value="electricity">⚡ Electricity</option>
            <option value="road_damage">🛣️ Road Damage</option>
            <option value="other">📋 Other</option>
          </select>
          {(search || filter !== 'all' || categoryFilter !== 'all') && (
            <button
              className="btn-outline"
              onClick={() => { setSearch(''); setFilter('all'); setCategoryFilter('all') }}
              style={{ padding: '10px 14px', fontSize: 12 }}
            >
              ✕ Clear
            </button>
          )}
        </div>

        {/* Complaints List */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3].map(i => (
              <div key={i} className="card" style={{ height: 80 }}>
                <div className="skeleton" style={{ height: 16, width: '60%', marginBottom: 10 }} />
                <div className="skeleton" style={{ height: 12, width: '40%' }} />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px 40px' }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>📭</div>
            <h3 style={{ marginBottom: 8, color: 'var(--text)' }}>No complaints found</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
              {search || filter !== 'all' || categoryFilter !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Report your first civic issue to get started'}
            </p>
            {!search && filter === 'all' && categoryFilter === 'all' && (
              <button className="btn-primary" onClick={() => navigate('/submit')}>
                + Report an Issue
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {filtered.map((c, i) => (
              <div
                key={c.id}
                onClick={() => navigate(`/complaints/${c.id}`)}
                className="card"
                style={{
                  cursor: 'pointer', padding: '18px 22px',
                  display: 'flex', alignItems: 'center', gap: 16,
                  transition: 'all 0.2s',
                  animation: `fadeUp 0.3s ease ${i * 0.05}s both`,
                  border: '1px solid var(--border)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = 'var(--border2)'
                  e.currentTarget.style.transform = 'translateY(-1px)'
                  e.currentTarget.style.boxShadow = '0 8px 40px rgba(0,0,0,0.5)'
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = 'var(--border)'
                  e.currentTarget.style.transform = 'none'
                  e.currentTarget.style.boxShadow = '0 4px 24px rgba(0,0,0,0.3)'
                }}
              >
                <div style={{
                  width: 44, height: 44, borderRadius: 12,
                  background: 'var(--surface2)',
                  display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 20, flexShrink: 0
                }}>
                  {CATEGORY_ICONS[c.category] || '📋'}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 3, color: 'var(--text)' }}>
                    {c.title}
                  </div>
                  <div style={{
                    color: 'var(--text-muted)', fontSize: 12,
                    display: 'flex', gap: 12, flexWrap: 'wrap'
                  }}>
                    <span>📍 {c.address || 'No address'}</span>
                    <span>🕐 {new Date(c.created_at).toLocaleDateString('en-IN')}</span>
                    {c.department_info && <span>🏛️ {c.department_info.name}</span>}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                  <span className={`badge badge-p${c.priority}`}>
                    {PRIORITY_LABELS[c.priority]}
                  </span>
                  <span className={`badge badge-${c.status}`}>
                    <span className={`status-dot dot-${c.status}`} />
                    {c.status.replace('_', ' ')}
                  </span>
                </div>

                <div style={{ color: 'var(--text-dim)', fontSize: 18, flexShrink: 0 }}>›</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}