import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Navbar from '../components/layout/Navbar'
import { getAllComplaints } from '../services/complaintService'
import { useToast } from '../components/ui/Toast'

const STATUS_CONFIG = {
  pending:     { color: '#ffb547', bg: 'rgba(255,181,71,0.1)' },
  assigned:    { color: '#00c2ff', bg: 'rgba(0,194,255,0.1)' },
  in_progress: { color: '#a78bfa', bg: 'rgba(167,139,250,0.1)' },
  resolved:    { color: '#00e5a0', bg: 'rgba(0,229,160,0.1)' },
  closed:      { color: '#555870', bg: 'rgba(85,88,112,0.1)' },
}

const CATEGORY_ICONS = {
  pothole: '🕳️', water_leak: '💧', streetlight: '💡',
  garbage: '🗑️', sewage: '🚿', electricity: '⚡',
  road_damage: '🛣️', other: '📋'
}

export default function AuthorityDashboard() {
  const navigate = useNavigate()
  const toast    = useToast()
  const [complaints, setComplaints]         = useState([])
  const [loading, setLoading]               = useState(true)
  const [filter, setFilter]                 = useState('all')
  const [search, setSearch]                 = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  useEffect(() => {
    getAllComplaints()
      .then(res => {
        setComplaints(res.data)
        const urgent = res.data.filter(c => c.priority === 1 && c.status === 'pending').length
        if (urgent > 0) toast(`⚠️ ${urgent} P1 critical complaint${urgent > 1 ? 's' : ''} need attention!`, 'error')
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
      c.citizen_name?.toLowerCase().includes(search.toLowerCase()) ||
      c.address?.toLowerCase().includes(search.toLowerCase())
    )

  const stats = {
    total:      complaints.length,
    pending:    complaints.filter(c => c.status === 'pending').length,
    inProgress: complaints.filter(c => c.status === 'in_progress').length,
    resolved:   complaints.filter(c => c.status === 'resolved').length,
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '36px 24px' }}>

        {/* Header */}
        <div style={{ marginBottom: 36, animation: 'fadeUp 0.4s ease' }}>
          <div style={{
            fontSize: 11, color: 'var(--text-dim)',
            letterSpacing: 2, textTransform: 'uppercase', marginBottom: 6
          }}>Authority Portal</div>
          <h1 style={{ fontSize: 32, letterSpacing: '-0.5px' }}>Complaint Queue</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>
            Manage and resolve civic complaints in your department
          </p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 36 }}>
          {[
            { label: 'Total',       value: stats.total,      color: 'var(--accent)',  icon: '📋' },
            { label: 'Pending',     value: stats.pending,    color: 'var(--warning)', icon: '⏳' },
            { label: 'In Progress', value: stats.inProgress, color: 'var(--purple)',  icon: '🔧' },
            { label: 'Resolved',    value: stats.resolved,   color: 'var(--success)', icon: '✅' },
          ].map(({ label, value, color, icon }, i) => (
            <div key={label} className="card" style={{ animation: `fadeUp 0.4s ease ${i * 0.08}s both` }}>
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

        {/* Search + Filter */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <span style={{
              position: 'absolute', left: 12, top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-dim)', fontSize: 14, pointerEvents: 'none'
            }}>🔍</span>
            <input
              placeholder="Search by title, citizen, address..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
          </div>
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
          {(search || categoryFilter !== 'all') && (
            <button
              className="btn-outline"
              onClick={() => { setSearch(''); setCategoryFilter('all') }}
              style={{ padding: '10px 14px', fontSize: 12 }}
            >
              ✕ Clear
            </button>
          )}
        </div>

        {/* Status Filter Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
          {['all', 'pending', 'assigned', 'in_progress', 'resolved', 'closed'].map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              style={{
                padding: '6px 16px', borderRadius: 20,
                border: '1px solid',
                borderColor: filter === s ? 'var(--accent)' : 'var(--border)',
                background: filter === s ? 'var(--accent-dim)' : 'transparent',
                color: filter === s ? 'var(--accent)' : 'var(--text-muted)',
                fontSize: 12, fontWeight: 600, cursor: 'pointer',
                textTransform: 'capitalize', transition: 'all 0.2s'
              }}
            >
              {s.replace('_', ' ')}
              {s !== 'all' && (
                <span style={{
                  marginLeft: 6, fontSize: 10,
                  background: 'rgba(255,255,255,0.1)',
                  padding: '1px 6px', borderRadius: 10
                }}>
                  {complaints.filter(c => c.status === s).length}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Table */}
        {loading ? (
          <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading complaints...
          </div>
        ) : filtered.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px 40px' }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
            <h3 style={{ color: 'var(--text)' }}>No complaints found</h3>
            <p style={{ color: 'var(--text-muted)', marginTop: 8 }}>
              {search || categoryFilter !== 'all' ? 'Try adjusting filters' : 'All clear in this category!'}
            </p>
          </div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table className="data-table">
              <thead>
                <tr>
                  {['Issue', 'Category', 'Citizen', 'Department', 'Priority', 'Status', 'Date', ''].map(h => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => {
                  const cfg = STATUS_CONFIG[c.status] || STATUS_CONFIG.closed
                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ fontSize: 18 }}>{CATEGORY_ICONS[c.category]}</span>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)' }}>
                              {c.title}
                            </div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {c.address?.slice(0, 35) || 'No address'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontSize: 13, textTransform: 'capitalize', color: 'var(--text-muted)' }}>
                        {c.category.replace('_', ' ')}
                      </td>
                      <td style={{ fontSize: 13, color: 'var(--text)' }}>{c.citizen_name}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {c.department_info?.name || '—'}
                      </td>
                      <td>
                        <span className={`badge badge-p${c.priority}`}>P{c.priority}</span>
                      </td>
                      <td>
                        <span style={{
                          background: cfg.bg, color: cfg.color,
                          padding: '3px 10px', borderRadius: 20,
                          fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
                          display: 'inline-flex', alignItems: 'center', gap: 5
                        }}>
                          <span className={`status-dot dot-${c.status}`} />
                          {c.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {new Date(c.created_at).toLocaleDateString('en-IN')}
                      </td>
                      <td>
                        <button
                          className="btn-outline"
                          onClick={() => navigate(`/complaints/${c.id}`)}
                          style={{ padding: '6px 14px', fontSize: 12 }}
                        >
                          View →
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}