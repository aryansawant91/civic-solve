import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Login              from './pages/Login'
import Register           from './pages/Register'
import CitizenDashboard   from './pages/CitizenDashboard'
import SubmitComplaint    from './pages/SubmitComplaint'
import ComplaintDetail    from './pages/ComplaintDetail'
import AuthorityDashboard from './pages/AuthorityDashboard'
import AdminDashboard     from './pages/AdminDashboard'
import NotFound           from './pages/NotFound'
import CommunityFeed      from './pages/CommunityFeed'
import PublicDashboard    from './pages/PublicDashboard'
import Leaderboard from './pages/Leaderboard'

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user } = useSelector((state) => state.auth)
  if (!isAuthenticated) return <Navigate to="/login" />
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/login" />
  }
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public — no login needed */}
        <Route path="/public"   element={<PublicDashboard />} />
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Citizen */}
        <Route path="/dashboard" element={
          <ProtectedRoute allowedRoles={['citizen']}>
            <CitizenDashboard />
          </ProtectedRoute>
        }/>
        <Route path="/submit" element={
          <ProtectedRoute allowedRoles={['citizen']}>
            <SubmitComplaint />
          </ProtectedRoute>
        }/>
        <Route path="/complaints/:id" element={
          <ProtectedRoute allowedRoles={['citizen', 'authority', 'admin']}>
            <ComplaintDetail />
          </ProtectedRoute>
        }/>

        {/* Authority */}
        <Route path="/authority" element={
          <ProtectedRoute allowedRoles={['authority']}>
            <AuthorityDashboard />
          </ProtectedRoute>
        }/>

        {/* Admin */}
        <Route path="/admin-panel" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }/>

        {/* Community Feed */}
        <Route path="/feed" element={
          <ProtectedRoute allowedRoles={['citizen', 'authority', 'admin']}>
            <CommunityFeed />
          </ProtectedRoute>
        }/>

        {/* Default → Public Dashboard */}
        <Route path="/" element={<Navigate to="/public" />} />
        <Route path="*" element={<NotFound />} />

        <Route path="/leaderboard" element={<Leaderboard />} />
      </Routes>
    </BrowserRouter>
  )
}