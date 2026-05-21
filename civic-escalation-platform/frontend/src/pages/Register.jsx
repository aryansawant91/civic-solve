import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate, Link } from 'react-router-dom'
import { setCredentials } from '../store/authSlice'
import { registerUser } from '../services/authService'

export default function Register() {
  const dispatch  = useDispatch()
  const navigate  = useNavigate()
  const [form, setForm]     = useState({
    email: '', full_name: '', phone: '', password: '', password2: ''
  })
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.password2) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await registerUser(form)
      dispatch(setCredentials(res.data))
      navigate('/dashboard')
    } catch (err) {
      const errors = err.response?.data
      setError(typeof errors === 'object'
        ? Object.values(errors).flat().join(' ')
        : 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      background: 'linear-gradient(135deg, #1a56db11 0%, #f0f4f8 100%)',
      padding: '40px 20px'
    }}>
      <div style={{ width: '100%', maxWidth: 440 }}>

        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56, borderRadius: 16,
            background: 'var(--primary)', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px', fontSize: 28
          }}>🏙️</div>
          <h1 style={{ fontSize: 26 }}>CivicSolve</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>
            Create your citizen account
          </p>
        </div>

        <div className="card">
          <h2 style={{ fontSize: 20, marginBottom: 24 }}>Register</h2>

          {error && (
            <div style={{
              background: '#fde8e8', color: 'var(--danger)',
              padding: '10px 14px', borderRadius: 8,
              fontSize: 14, marginBottom: 16
            }}>{error}</div>
          )}

          <form onSubmit={handleSubmit}>
            {[
              { label: 'Full Name',    name: 'full_name', type: 'text',     placeholder: 'John Doe' },
              { label: 'Email',        name: 'email',     type: 'email',    placeholder: 'you@example.com' },
              { label: 'Phone',        name: 'phone',     type: 'tel',      placeholder: '9876543210' },
              { label: 'Password',     name: 'password',  type: 'password', placeholder: '••••••••' },
              { label: 'Confirm Password', name: 'password2', type: 'password', placeholder: '••••••••' },
            ].map(({ label, name, type, placeholder }) => (
              <div key={name} style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 13, fontWeight: 600, display: 'block', marginBottom: 6 }}>
                  {label}
                </label>
                <input
                  type={type} name={name}
                  placeholder={placeholder}
                  value={form[name]}
                  onChange={handleChange}
                  required={name !== 'phone'}
                />
              </div>
            ))}

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%', padding: '12px', fontSize: 15, marginTop: 8 }}
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Create Account →'}
            </button>
          </form>

          <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--text-muted)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}