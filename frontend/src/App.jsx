import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Layout from './components/Layout'
import Home from './pages/Home'
import SearchResults from './pages/SearchResults'
import TripSeats from './pages/TripSeats'
import Checkout from './pages/Checkout'
import BookingDetail from './pages/BookingDetail'
import MyBookings from './pages/MyBookings'
import Login from './pages/Login'
import Register from './pages/Register'
import NotFound from './pages/NotFound'
import { Spinner } from './components/ui'

// dashboards pull in the charting library, so they load on demand
const OperatorDashboard = lazy(() => import('./pages/operator/OperatorDashboard'))
const AdminPanel = lazy(() => import('./pages/admin/AdminPanel'))

/** Sends visitors to log in, and keeps each role inside its own area. */
function RequireRole({ roles, children }) {
  const user = useSelector((s) => s.auth.user)
  if (!user) return <Navigate to="/login" replace state={{ from: window.location.pathname + window.location.search }} />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="search" element={<SearchResults />} />
        <Route path="trip/:tripId" element={<TripSeats />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="checkout/:bookingId" element={<RequireRole roles={['PASSENGER']}><Checkout /></RequireRole>} />
        <Route path="bookings" element={<RequireRole roles={['PASSENGER']}><MyBookings /></RequireRole>} />
        <Route path="bookings/:bookingId" element={<RequireRole roles={['PASSENGER']}><BookingDetail /></RequireRole>} />
        <Route path="operator/*" element={<RequireRole roles={['OPERATOR']}><Suspense fallback={<Spinner />}><OperatorDashboard /></Suspense></RequireRole>} />
        <Route path="admin/*" element={<RequireRole roles={['ADMIN']}><Suspense fallback={<Spinner />}><AdminPanel /></Suspense></RequireRole>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
