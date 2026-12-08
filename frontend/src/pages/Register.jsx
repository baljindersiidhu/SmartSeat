import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { clearError, register } from '../store/authSlice'
import { AuthShell } from './Login'

export default function Register() {
  const [params] = useSearchParams()
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    role: params.get('role') === 'operator' ? 'OPERATOR' : 'PASSENGER',
    companyName: '',
  })
  const { loading, error, user } = useSelector((s) => s.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  useEffect(() => () => dispatch(clearError()), [dispatch])
  useEffect(() => {
    if (user) navigate(user.role === 'OPERATOR' ? '/operator' : '/', { replace: true })
  }, [user, navigate])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })
  const operator = form.role === 'OPERATOR'

  return (
    <AuthShell title="Create your account" subtitle="Free for passengers. Operators are reviewed before going live.">
      <div className="mb-5 grid grid-cols-2 rounded-lg border border-kerb p-1" role="radiogroup" aria-label="Account type">
        {[
          ['PASSENGER', 'I travel'],
          ['OPERATOR', 'I run buses'],
        ].map(([v, label]) => (
          <button key={v} type="button" role="radio" aria-checked={form.role === v}
            onClick={() => setForm({ ...form, role: v })}
            className={`rounded-md py-2 text-sm font-medium ${form.role === v ? 'bg-sign text-white' : 'text-gravel'}`}>
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); dispatch(register(form)) }} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <input id="name" className="field" required autoComplete="name" value={form.fullName} onChange={set('fullName')} />
        </div>
        {operator && (
          <div>
            <label className="label" htmlFor="company">Company name</label>
            <input id="company" className="field" required value={form.companyName} onChange={set('companyName')} />
            <p className="mt-1 text-xs text-gravel">An admin reviews new operators before they can publish trips.</p>
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" className="field" required autoComplete="email" value={form.email} onChange={set('email')} />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone (optional)</label>
          <input id="phone" className="field" autoComplete="tel" value={form.phone} onChange={set('phone')} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" className="field" required minLength={6} autoComplete="new-password"
            value={form.password} onChange={set('password')} />
          <p className="mt-1 text-xs text-gravel">At least 6 characters.</p>
        </div>
        {error && <p className="text-sm text-signal">{error}</p>}
        <button className="btn-primary w-full" disabled={loading}>{loading ? 'Creating account' : 'Create account'}</button>
      </form>
      <p className="mt-6 text-center text-sm text-gravel">
        Already registered? <Link to="/login" className="font-semibold text-sign underline">Log in</Link>
      </p>
    </AuthShell>
  )
}
