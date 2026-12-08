import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { clearError, login } from '../store/authSlice'
import HighwayScene from '../components/art/HighwayScene'

const homeFor = { PASSENGER: '/', OPERATOR: '/operator', ADMIN: '/admin' }

const demo = [
  { label: 'Passenger', email: 'passenger@smartseat.in', password: 'passenger123' },
  { label: 'Operator', email: 'operator@smartseat.in', password: 'operator123' },
  { label: 'Admin', email: 'admin@smartseat.in', password: 'admin123' },
]

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const { loading, error, user } = useSelector((s) => s.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => () => dispatch(clearError()), [dispatch])

  useEffect(() => {
    if (user) {
      const back = location.state?.from
      navigate(back && user.role === 'PASSENGER' ? back : homeFor[user.role], { replace: true })
    }
  }, [user, navigate, location.state])

  const submit = (e) => {
    e.preventDefault()
    dispatch(login(form))
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to book seats or manage your fleet.">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" className="field" required value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" className="field" required value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        {error && <p className="text-sm text-signal">{error}</p>}
        <button className="btn-primary w-full" disabled={loading}>{loading ? 'Logging in' : 'Log in'}</button>
      </form>

      <div className="mt-6 rounded-xl border border-dashed border-sign/40 bg-sign-soft/60 p-4">
        <p className="text-sm font-medium">Try a demo account</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {demo.map((d) => (
            <button key={d.label} type="button" className="btn-ghost px-3 py-1.5 text-xs"
              onClick={() => setForm({ email: d.email, password: d.password })}>
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-gravel">
        New here? <Link to="/register" className="font-semibold text-sign underline">Create an account</Link>
      </p>
    </AuthShell>
  )
}

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-[calc(100vh-4.5rem)] lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <HighwayScene className="absolute inset-0" board="LUDHIANA" />
        <div className="relative max-w-md p-12 text-white">
          <p className="type-sign text-3xl font-extrabold leading-tight">Every stop counts.</p>
          <p className="mt-3 text-white/80">
            Pay for the kilometres you travel, keep your e-ticket on your phone and cancel up to an hour before
            boarding.
          </p>
        </div>
      </div>
      <div className="flex items-start justify-center px-4 py-12 sm:items-center">
        <div className="w-full max-w-md">
          <h1 className="type-sign text-3xl font-bold">{title}</h1>
          {subtitle && <p className="mt-1 text-gravel">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  )
}
