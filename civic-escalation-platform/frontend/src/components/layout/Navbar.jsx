import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, Link, useLocation } from 'react-router-dom'
import { logout } from '../../store/authSlice'

export default function Navbar() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useSelector((state) => state.auth)

  const handleLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  const roleConfig = {
    citizen:   { color: 'var(--accent)',   label: 'Citizen' },
    authority: { color: 'var(--warning)',  label: 'Authority' },
    admin:     { color: 'var(--danger)',   label: 'Admin' },
  }

  const rc = roleConfig[user?.role] || { color: 'var(--text-muted)', label: 'User' }

  const navLinks = {
    citizen: [
      { to: '/feed',        label: '🗺️ Community Feed' },
      { to: '/dashboard',   label: 'My Complaints' },
      { to: '/leaderboard', label: '🏆 Leaderboard' },
      { to: '/submit',      label: '+ Report Issue' },
    ],
    authority: [
      { to: '/authority', label: 'Queue' },
    ],
    admin: [
      { to: '/admin-panel', label: 'Dashboard' },
    ],
  }

  const links = navLinks[user?.role] || []

  return (
    <>
      <style>{`
        .nav-public-link {
          text-decoration: none;
          color: var(--text-muted);
          font-size: 14px;
          font-weight: 500;
          padding: 6px 14px;
          border-radius: 8px;
          background: transparent;
          border: 1px solid transparent;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 5px;
        }
        .nav-public-link:hover {
          color: var(--accent);
          background: var(--accent-dim);
          border: 1px solid #00c2ff22;
        }
      `}</style>

      <nav style={{
        background: 'var(--surface)',
        borderBottom: '1px solid var(--border)',
        padding: '0 32px',
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0, zIndex: 100,
        boxShadow: '0 1px 0 var(--border)',
      }}>

        {/* Logo */}
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: 'linear-gradient(135deg, var(--accent), #0088bb)',
            display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: 16,
          }}>🏙️</div>
          <span style={{
            fontFamily: 'Outfit', fontWeight: 800,
            fontSize: 18, color: 'var(--text)', letterSpacing: '-0.3px'
          }}>CivicSolve</span>
        </Link>

        {/* Nav Links */}
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          {links.map(({ to, label }) => {
            const active = location.pathname === to
            return (
              <Link key={to} to={to} style={{
                textDecoration: 'none',
                color: active ? 'var(--accent)' : 'var(--text-muted)',
                fontSize: 14, fontWeight: 500,
                padding: '6px 14px', borderRadius: 8,
                background: active ? 'var(--accent-dim)' : 'transparent',
                border: active ? '1px solid #00c2ff22' : '1px solid transparent',
                transition: 'all 0.2s',
              }}>
                {label}
              </Link>
            )
          })}

          {/* Public View */}
          <Link
            to="/public"
            target="_blank"
            rel="noreferrer"
            className="nav-public-link"
          >
            🌐 Public View
          </Link>
        </div>

        {/* User info + logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 34, height: 34, borderRadius: '50%',
              background: rc.color + '22',
              border: `2px solid ${rc.color}44`,
              display: 'flex', alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'Outfit', fontWeight: 800,
              fontSize: 14, color: rc.color,
            }}>
              {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
                {user?.full_name}
              </div>
              <div style={{
                fontSize: 10, fontWeight: 700,
                color: rc.color, letterSpacing: 1,
                textTransform: 'uppercase'
              }}>{rc.label}</div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="btn-outline"
            style={{ padding: '7px 16px', fontSize: 12 }}
          >
            Logout
          </button>
        </div>
      </nav>
    </>
  )
}