import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import Navbar from '../components/layout/Navbar'
import { getAllComplaints } from '../services/complaintService'

const COLORS = ['#1a56db', '#c27803', '#e02424', '#057a55', '#6b7280']

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [complaints, setComplaints] = useState([])
  const [loading, setLoading]       = useState(true)
  const [filter, setFilter]         = useState('all')

  useEffect(() => {
    getAllComplaints()
      .then(res => setComplaints(res.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const filtered = filter === 'all'
    ? complaints
    : complaints.filter(c => c.status === filter)

  const categoryData = Object.entries(
    complaints.reduce((acc, c) => {
      acc[c.category] = (acc[c.category] || 0) + 1
      return acc
    }, {})
  ).map(([name, value]) => ({ name: name.replace('_', ' '), value }))

  const statusData = ['pending', 'assigned', 'in_progress', 'resolved', 'closed'].map(s => ({
    name: s.replace('_', ' '),
    value: complaints.filter(c => c.status === s).length
  })).filter(d => d.value > 0)

  const stats = {
    total:      complaints.length,
    pending:    complaints.filter(c => c.status === 'pending').length,
    inProgress: complaints.filter(c => c.status === 'in_progress').length,
    resolved:   complaints.filter(c => c.status === 'resolved').length,
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>

        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 28 }}>Admin Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>
            Full system overview and complaint management
          </p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
          {[
            { label: 'Total Complaints', value: stats.total,      color: '#1a56db', bg: '#e1effe', icon: '📋' },
            { label: 'Pending',          value: stats.pending,    color: '#c27803', bg: '#fdf6b2', icon: '⏳' },
            { label: 'In Progress',      value: stats.inProgress, color: '#e02424', bg: '#fde8e8', icon: '🔧' },
            { label: 'Resolved',         value: stats.resolved,   color: '#057a55', bg: '#def7ec', icon: '✅' },
          ].map(({ label, value, color, bg, icon }) => (
            <div key={label} className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{
                  width: 52, height: 52, borderRadius: 14,
                  background: bg, display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                  fontSize: 24, flexShrink: 0
                }}>{icon}</div>
                <div>
                  <div style={{
                    fontSize: 28, fontWeight: 800,
                    fontFamily: 'Syne', color
                  }}>{value}</div>
                  <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{label}</div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Charts */}
        {complaints.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 32 }}>
            <div className="card">
              <h3 style={{ fontSize: 16, marginBottom: 20 }}>Complaints by Category</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={categoryData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#1a56db" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="card">
              <h3 style={{ fontSize: 16, marginBottom: 20 }}>Status Distribution</h3>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%" cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {statusData.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Filter Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {['all', 'pending', 'assigned', 'in_progress', 'resolved', 'closed'].map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              style={{
                padding: '7px 16px', borderRadius: 20,
                border: '1.5px solid',
                borderColor: filter === s ? 'var(--primary)' : 'var(--border)',
                background: filter === s ? 'var(--primary)' : 'white',
                color: filter === s ? 'white' : 'var(--text-muted)',
                fontSize: 13, fontWeight: 600, cursor: 'pointer',
                textTransform: 'capitalize'
              }}
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* All Complaints Table */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: 60, color: 'var(--text-muted)' }}>
            Loading...
          </div>
        ) : (
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)' }}>
                  {['Issue', 'Citizen', 'Department', 'Priority', 'Status', 'Date', ''].map((h, i) => (
                    <th key={i} style={{
                      padding: '12px 16px', textAlign: 'left',
                      fontSize: 11, fontWeight: 700,
                      color: 'var(--text-muted)', letterSpacing: 1,
                      textTransform: 'uppercase'
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((c, i) => (
                  <tr
                    key={c.id}
                    style={{
                      borderBottom: i < filtered.length - 1 ? '1px solid var(--border)' : 'none',
                    }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--bg)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'white'}
                  >
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{c.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                        {c.category.replace('_', ' ')}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 13 }}>{c.citizen_name}</td>
                    <td style={{ padding: '14px 16px', fontSize: 12, color: 'var(--text-muted)' }}>
                      {c.department_info?.name || '—'}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span className={`badge badge-p${c.priority}`}>P{c.priority}</span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span className={`badge badge-${c.status}`}>
                        {c.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', fontSize: 12, color: 'var(--text-muted)' }}>
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <button
                        className="btn-outline"
                        onClick={() => navigate(`/complaints/${c.id}`)}
                        style={{ padding: '6px 14px', fontSize: 12 }}
                      >
                        View →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}