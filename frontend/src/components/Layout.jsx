import { Link, Outlet, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Header from './Header'
import Toasts from './Toasts'
import Logo from './Logo'
import { busPhotoCredits, photos } from '../utils/images'

export default function Layout() {
  const user = useSelector((s) => s.auth.user)
  const { pathname } = useLocation()
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="flex-1">
        <div key={pathname} className="page-in">
          <Outlet />
        </div>
      </main>
      <Footer user={user} />
      <Toasts />
    </div>
  )
}

function Footer({ user }) {
  const cols = [
    {
      title: 'Travel',
      links: [
        ['Book a seat', '/'],
        ...(user?.role === 'PASSENGER' ? [['My trips', '/bookings']] : [['Log in', '/login']]),
      ],
    },
    {
      title: 'Operators',
      links: user?.role === 'OPERATOR' ? [['Dashboard', '/operator']] : [['Register your fleet', '/register?role=operator']],
    },
    { title: 'Developers', links: [['API docs (Swagger)', 'http://localhost:8080/swagger-ui.html']] },
  ]
  return (
    <footer className="bg-asphalt text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Link to="/" className="group flex items-center gap-2.5 text-white">
            <Logo className="h-10 w-10" />
            <span className="type-sign text-lg font-bold">SmartSeat</span>
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed">
            Bus seats sold by the stretch across Punjab, Haryana and Delhi. A seat freed at Ludhiana is bookable
            from Ludhiana.
          </p>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="font-semibold text-white">{c.title}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {c.links.map(([label, href]) => (
                <li key={label}>
                  {href.startsWith('http') ? (
                    <a href={href} className="hover:text-white" target="_blank" rel="noreferrer">{label}</a>
                  ) : (
                    <Link to={href} className="hover:text-white">{label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-white/55 sm:flex-row sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} SmartSeat. Built with React and Spring Boot.</p>
          <p>
            Photos from Unsplash by{' '}
            {[...Object.values(photos), ...busPhotoCredits].map((p, i, a) => (
              <span key={p.credit}>
                <a href={p.href} target="_blank" rel="noreferrer" className="underline hover:text-white">{p.credit}</a>
                {i < a.length - 1 ? ', ' : ''}
              </span>
            ))}
          </p>
        </div>
      </div>
    </footer>
  )
}
