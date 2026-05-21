import { useState, useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate, Link } from 'react-router-dom'
import { setCredentials } from '../store/authSlice'
import { loginUser } from '../services/authService'

export default function Login() {
  const dispatch    = useDispatch()
  const navigate    = useNavigate()
  const [form, setForm]       = useState({ email: '', password: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => { setTimeout(() => setVisible(true), 50) }, [])

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await loginUser(form)
      dispatch(setCredentials(res.data))
      const role = res.data.user.role
      if (role === 'citizen')   navigate('/dashboard')
      if (role === 'authority') navigate('/authority')
      if (role === 'admin')     navigate('/admin-panel')
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid credentials. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0f1117',
      display: 'flex',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background grid */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `
          linear-gradient(rgba(0,194,255,0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,194,255,0.03) 1px, transparent 1px)
        `,
        backgroundSize: '48px 48px',
        pointerEvents: 'none',
      }} />

      {/* Glow orbs */}
      <div style={{
        position: 'absolute', top: '-200px', left: '-200px',
        width: 600, height: 600, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(0,194,255,0.07) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: '-200px', right: '-100px',
        width: 500, height: 500, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(167,139,250,0.07) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Left panel */}
      <div style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        justifyContent: 'center', padding: '80px 60px',
        opacity: visible ? 1 : 0,
        transform: visible ? 'none' : 'translateX(-20px)',
        transition: 'all 0.6s ease',
      }}>
        <div style={{ maxWidth: 480 }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 60 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: 'linear-gradient(135deg, #00c2ff, #0088bb)',
              display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontSize: 22,
              boxShadow: '0 0 20px rgba(0,194,255,0.3)',
            }}>🏙️</div>
            <div>
              <div style={{
                fontFamily: 'Outfit, sans-serif', fontWeight: 800,
                fontSize: 20, color: '#f0f2f8',
                letterSpacing: '-0.5px'
              }}>CivicSolve</div>
              <div style={{ fontSize: 11, color: '#555870', letterSpacing: 1 }}>
                PLATFORM v1.0
              </div>
            </div>
          </div>

          {/* Headline */}
          <h1 style={{
            fontSize: 48, fontWeight: 900, lineHeight: 1.1,
            marginBottom: 16, letterSpacing: '-1px',
            fontFamily: 'Outfit, sans-serif',
            background: 'linear-gradient(135deg, #f0f2f8 0%, #00c2ff 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
            Report.<br />Track.<br />Resolve.
          </h1>

          <p style={{
            fontSize: 16, color: '#8b90a7',
            lineHeight: 1.6, marginBottom: 48, maxWidth: 360
          }}>
            India's AI-powered civic issue management platform. Submit complaints, track resolution in real-time.
          </p>

          {/* Stats */}
          <div style={{ display: 'flex', gap: 32 }}>
            {[
              { value: '2.4K+', label: 'Issues Resolved' },
              { value: '98%',   label: 'Resolution Rate' },
              { value: '4.2h',  label: 'Avg Response' },
            ].map(({ value, label }) => (
              <div key={label}>
                <div style={{
                  fontFamily: 'Outfit, sans-serif', fontWeight: 800,
                  fontSize: 24, color: '#00c2ff'
                }}>{value}</div>
                <div style={{ fontSize: 12, color: '#555870', marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div style={{
        width: 480, display: 'flex', alignItems: 'center',
        justifyContent: 'center', padding: '40px 48px',
        borderLeft: '1px solid #2a2d3a',
        background: '#1a1d27',
        opacity: visible ? 1 : 0,
        transform: visible ? 'none' : 'translateX(20px)',
        transition: 'all 0.6s ease 0.1s',
      }}>
        <div style={{ width: '100%', maxWidth: 360 }}>
          <h2 style={{
            fontSize: 28, marginBottom: 8,
            fontFamily: 'Outfit, sans-serif', color: '#f0f2f8'
          }}>Sign in</h2>
          <p style={{ color: '#8b90a7', fontSize: 14, marginBottom: 32 }}>
            Welcome back. Enter your credentials.
          </p>

          {error && (
            <div style={{
              background: 'rgba(255,71,87,0.1)', color: '#ff4757',
              border: '1px solid rgba(255,71,87,0.2)',
              padding: '12px 16px', borderRadius: 10,
              fontSize: 14, marginBottom: 20,
              display: 'flex', alignItems: 'center', gap: 8
            }}>
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 18 }}>
              <label style={{
                fontSize: 11, fontWeight: 600,
                color: '#8b90a7', display: 'block',
                marginBottom: 8, letterSpacing: 1,
                textTransform: 'uppercase'
              }}>Email Address</label>
              <input
                type="email" name="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div style={{ marginBottom: 28 }}>
              <label style={{
                fontSize: 11, fontWeight: 600,
                color: '#8b90a7', display: 'block',
                marginBottom: 8, letterSpacing: 1,
                textTransform: 'uppercase'
              }}>Password</label>
              <input
                type="password" name="password"
                placeholder="••••••••"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', padding: '13px', fontSize: 15 }}
              disabled={loading}
            >
              {loading ? (
                <span style={{
                  display: 'flex', alignItems: 'center',
                  justifyContent: 'center', gap: 8
                }}>
                  <span style={{
                    width: 16, height: 16,
                    border: '2px solid #0f1117',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    display: 'inline-block',
                    animation: 'spin 0.8s linear infinite'
                  }} />
                  Signing in...
                </span>
              ) : 'Sign in →'}
            </button>
          </form>

          <div style={{
            marginTop: 24, paddingTop: 24,
            borderTop: '1px solid #2a2d3a',
            textAlign: 'center', fontSize: 14,
            color: '#8b90a7'
          }}>
            No account?{' '}
            <Link to="/register" style={{ color: '#00c2ff', fontWeight: 600 }}>
              Register here
            </Link>
          </div>

          {/* Demo credentials */}
          <div style={{
            marginTop: 20, padding: '14px 16px',
            background: 'rgba(0,194,255,0.05)',
            border: '1px solid rgba(0,194,255,0.15)',
            borderRadius: 10, fontSize: 12,
            color: '#8b90a7', lineHeight: 1.8
          }}>
            <div style={{ fontWeight: 700, color: '#00c2ff', marginBottom: 6, fontSize: 11, letterSpacing: 1 }}>
              🔑 DEMO CREDENTIALS
            </div>
            <div>Citizen: citizen@civic.com / civic1234</div>
            <div>Authority: authority@civic.com / civic1234</div>
            <div>Admin: admin@civic.com / civic1234</div>
          </div>
        </div>
      </div>
    </div>
  )
}