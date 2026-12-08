import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { ChevronDown, LayoutDashboard, LogOut, Menu, ShieldCheck, Ticket, X } from 'lucide-react'
import { logout } from '../store/authSlice'
import Logo from './Logo'

const navByRole = {
  PASSENGER: [{ to: '/bookings', label: 'My trips', icon: Ticket }],
  OPERATOR: [{ to: '/operator', label: 'Dashboard', icon: LayoutDashboard }],
  ADMIN: [{ to: '/admin', label: 'Admin', icon: ShieldCheck }],
}

const roleLabel = { PASSENGER: 'Passenger', OPERATOR: 'Operator', ADMIN: 'Admin' }

/** Scroll position and reading progress (0..1) of the page. */
function useScroll() {
  const [state, setState] = useState({ y: 0, progress: 0 })
  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - window.innerHeight
        setState({ y: window.scrollY, progress: max > 0 ? Math.min(1, window.scrollY / max) : 0 })
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])
  return state
}

function initials(name = '') {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

export default function Header() {
  const user = useSelector((s) => s.auth.user)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { y, progress } = useScroll()
  const [mobileOpen, setMobileOpen] = useState(false)

  const overHero = pathname === '/' && y < 40 && !mobileOpen
  const compact = y > 40
  const links = [{ to: '/', label: 'Book a seat', end: true }, ...(user ? navByRole[user.role] || [] : [])]

  // close the mobile menu whenever the route changes
  useEffect(() => setMobileOpen(false), [pathname])

  const signOut = () => {
    dispatch(logout())
    navigate('/')
  }

  return (
    <>
      <a href="#main" className="sr-only z-50 rounded bg-milestone px-3 py-2 text-asphalt focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <header
        className={`fixed inset-x-0 top-0 z-40 text-white transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
          mobileOpen
            ? 'bg-sign-dark shadow-2xl'
            : overHero
              ? 'bg-transparent'
              : 'bg-gradient-to-r from-sign-dark/95 via-sign/95 to-sign-dark/95 shadow-[0_10px_30px_-12px_rgba(10,67,41,0.7)] backdrop-blur-md'
        }`}
      >
        <div className={`mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 transition-[height] duration-300 sm:px-6 ${compact ? 'h-14' : 'h-[4.5rem]'}`}>
          {/* brand */}
          <Link to="/" className="group flex items-center gap-2.5" aria-label="SmartSeat home">
            <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15 transition-transform duration-300 group-hover:-rotate-6">
              <Logo className="h-7 w-7" />
            </span>
            <span className="leading-none">
              <span className="type-sign block text-lg font-extrabold tracking-tight">SmartSeat</span>
              <span className={`block overflow-hidden text-[11px] text-white/65 transition-all duration-300 ${compact ? 'max-h-0 opacity-0' : 'mt-0.5 max-h-4 opacity-100'}`}>
                Seats by the stretch
              </span>
            </span>
          </Link>

          {/* main nav */}
          <nav className="hidden items-center gap-1 rounded-full bg-black/10 p-1 ring-1 ring-white/10 md:flex" aria-label="Main">
            {links.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.end}
                className={({ isActive }) =>
                  `group relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                    isActive ? 'bg-white text-sign shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {l.label}
                    <span
                      className={`absolute -bottom-[5px] left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full bg-milestone transition-transform duration-300 ${
                        isActive ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* account */}
          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <UserMenu user={user} onSignOut={signOut} />
            ) : (
              <>
                <Link to="/login" className="rounded-full px-4 py-2 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white">
                  Log in
                </Link>
                <Link to="/register" className="btn-accent rounded-full px-5 py-2 shadow-[0_6px_20px_-6px_rgba(242,194,48,0.8)]">
                  Create account
                </Link>
              </>
            )}
          </div>

          <button
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 md:hidden"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {/* mobile menu */}
        <div className={`grid transition-[grid-template-rows] duration-300 md:hidden ${mobileOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
          <div className="overflow-hidden">
            <nav className="flex flex-col gap-1 border-t border-white/10 px-4 pb-5 pt-3" aria-label="Mobile">
              {user && (
                <div className="mb-2 flex items-center gap-3 rounded-xl bg-white/10 p-3">
                  <Avatar user={user} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{user.fullName}</p>
                    <p className="truncate text-xs text-white/70">{user.email}</p>
                  </div>
                </div>
              )}
              {links.map((l) => (
                <NavLink
                  key={l.to}
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) => `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-white text-sign' : 'text-white/85'}`}
                >
                  {l.label}
                </NavLink>
              ))}
              {user ? (
                <button onClick={signOut} className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-white/85">
                  <LogOut size={16} /> Log out
                </button>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link to="/login" className="btn border border-white/30 text-white">Log in</Link>
                  <Link to="/register" className="btn-accent">Create account</Link>
                </div>
              )}
            </nav>
          </div>
        </div>

        {/* reading progress, in milestone yellow, instead of a static border */}
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/10" aria-hidden="true">
          <div className="h-full origin-left bg-milestone transition-transform duration-150" style={{ transform: `scaleX(${progress})` }} />
        </div>
      </header>

      {/* keeps content below the fixed header, except on the home page where the hero sits behind it */}
      {pathname !== '/' && <div className="h-[4.5rem]" aria-hidden="true" />}
    </>
  )
}

function Avatar({ user, size = 'h-9 w-9' }) {
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center rounded-full bg-milestone text-sm font-bold text-asphalt ring-2 ring-white/30`}>
      {initials(user.role === 'OPERATOR' && user.companyName ? user.companyName : user.fullName)}
    </span>
  )
}

function UserMenu({ user, onSignOut }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const items = navByRole[user.role] || []
  const display = user.role === 'OPERATOR' && user.companyName ? user.companyName : user.fullName

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2.5 rounded-full bg-white/10 py-1 pl-1 pr-3 ring-1 ring-white/15 transition-colors hover:bg-white/15"
      >
        <Avatar user={user} size="h-8 w-8" />
        <span className="max-w-[10rem] truncate text-sm font-medium">{display}</span>
        <ChevronDown size={15} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      <div
        role="menu"
        className={`absolute right-0 top-[calc(100%+10px)] w-64 origin-top-right rounded-2xl bg-white p-2 text-asphalt shadow-2xl ring-1 ring-black/5 transition-all duration-150 ${
          open ? 'visible scale-100 opacity-100' : 'invisible scale-95 opacity-0'
        }`}
      >
        <div className="flex items-center gap-3 rounded-xl bg-road p-3">
          <Avatar user={user} size="h-10 w-10" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.fullName}</p>
            <p className="truncate text-xs text-gravel">{user.email}</p>
          </div>
        </div>
        <p className="px-3 pb-1 pt-3 text-xs text-gravel">
          Signed in as <span className="rounded-full bg-sign-soft px-2 py-0.5 font-semibold text-sign">{roleLabel[user.role]}</span>
        </p>
        {items.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} role="menuitem" onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm hover:bg-road">
            <Icon size={16} className="text-sign" /> {label}
          </Link>
        ))}
        <div className="my-1 h-px bg-kerb" />
        <button role="menuitem" onClick={onSignOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-signal hover:bg-signal/5">
          <LogOut size={16} /> Log out
        </button>
      </div>
    </div>
  )
}
