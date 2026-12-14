import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { BadgeIndianRupee, Clock3, QrCode, RotateCcw, Shuffle } from 'lucide-react'
import SearchForm, { searchUrl, useStops } from '../components/SearchForm'
import HighwayScene from '../components/art/HighwayScene'
import BusArt from '../components/art/BusArt'
import { SearchArt, SeatArt, TicketArt } from '../components/art/SpotArt'
import Photo from '../components/Photo'
import { photos } from '../utils/images'
import DepartureBoard from '../components/DepartureBoard'
import { Reveal, useInView } from '../components/motion'

const popular = [
  { from: 'CHD', to: 'ASR', title: 'Chandigarh to Amritsar', photo: 'amritsar', fare: 576, time: '5h 15m', note: 'Six departures a day via Ludhiana and Jalandhar' },
  { from: 'DEL', to: 'ASR', title: 'Delhi to Amritsar', photo: 'jallianwala', fare: 765, time: '8h 40m', note: 'Day buses and overnight Volvos, six a day' },
  { from: 'CHD', to: 'PTK', title: 'Chandigarh to Pathankot', photo: 'pathankot', fare: 417, time: '5h 25m', note: 'Through Ropar, Hoshiarpur and Mukerian' },
  { from: 'CHD', to: 'BTI', title: 'Chandigarh to Bathinda', photo: 'bathinda', fare: 391, time: '4h 30m', note: 'Via Patiala, Sangrur and Barnala' },
]

const perks = [
  { icon: BadgeIndianRupee, title: 'Pay per kilometre', text: 'Your fare covers only the stretch you ride.' },
  { icon: Clock3, title: '10-minute seat hold', text: 'Nobody can take your seat while you pay.' },
  { icon: QrCode, title: 'Instant e-ticket', text: 'Show the QR code to the conductor.' },
  { icon: RotateCcw, title: 'Full refund', text: 'Cancel up to an hour before boarding.' },
]

const demoStops = ['Chandigarh', 'Kharar', 'Ludhiana', 'Phagwara', 'Jalandhar', 'Amritsar']
const demoRiders = [
  { name: 'Simran', from: 0, to: 2, fare: '₹315' },
  { name: 'Arjun', from: 2, to: 4, fare: '₹165' },
  { name: 'Neha', from: 4, to: 5, fare: '₹240' },
]

export default function Home() {
  const user = useSelector((s) => s.auth.user)
  const stops = useStops()
  const navigate = useNavigate()
  const go = (r) => {
    const url = searchUrl(stops, r.from, r.to)
    if (url) navigate(url)
  }

  return (
    <>
      {/* ---------------------------------------------------------------- hero */}
      <section className="relative">
        <HighwayScene className="absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-56 pt-32 sm:px-6 sm:pb-64 sm:pt-40 lg:pb-72">
          <div className="rise max-w-2xl">
            <h1 className="type-sign text-4xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-6xl">
              Book the stretch you ride.
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-white/85">
              Getting off at Ludhiana? Pay to Ludhiana. SmartSeat sells every bus seat by the segment, so the next
              passenger can take it from there.
            </p>
          </div>
          <div className="rise mt-8 [animation-delay:150ms]">
            <SearchForm />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- perks */}
      <section className="border-b border-kerb bg-white">
        <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-5 px-4 py-7 sm:px-6 lg:grid-cols-4">
          {perks.map(({ icon: Icon, title, text }, i) => (
            <Reveal as="li" key={title} delay={i * 90} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sign-soft text-sign">
                <Icon size={20} />
              </span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="text-sm text-gravel">{text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* ---------------------------------------------------------------- popular routes */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="type-sign text-3xl font-bold">Popular routes</h2>
            <p className="mt-1 text-gravel">Buses run every day. Prices are for the whole route; shorter stretches cost less.</p>
          </div>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-4 md:grid-rows-2">
          {popular.map((r, i) => (
            <Reveal
              as="button"
              key={r.title}
              delay={i * 110}
              onClick={() => go(r)}
              className={`group relative overflow-hidden rounded-2xl text-left shadow-[0_20px_40px_-28px_rgba(10,67,41,0.6)] transition-shadow duration-500 hover:shadow-[0_30px_60px_-24px_rgba(10,67,41,0.65)] ${i === 0 ? 'min-h-[22rem] md:col-span-2 md:row-span-2' : i === 1 ? 'min-h-[13rem] md:col-span-2' : 'min-h-[13rem]'}`}
            >
              <Photo name={r.photo} width={i === 0 ? 1200 : 800} className="absolute inset-0" imgClassName="transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <span className="absolute right-4 top-4 -translate-y-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-sign opacity-0 shadow-lg transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                See buses
              </span>
              {photos[r.photo]?.credit && (
                <span className="absolute left-4 top-4 rounded bg-black/30 px-1.5 py-0.5 text-[10px] text-white/70">
                  Photo: {photos[r.photo].credit}{photos[r.photo].license ? `, ${photos[r.photo].license}` : ''}
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                <p className={`type-sign font-bold leading-tight ${i === 0 ? 'text-3xl' : 'text-xl'}`}>{r.title}</p>
                <p className="mt-1 text-sm text-white/80">{r.note}</p>
                <div className="mt-3 flex items-center gap-2 text-sm">
                  <span className="rounded-full bg-milestone px-2.5 py-1 font-semibold text-asphalt">from ₹{r.fare}</span>
                  <span className="rounded-full bg-white/15 px-2.5 py-1 backdrop-blur">{r.time}</span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- live board */}
      <section className="border-y border-kerb bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <h2 className="type-sign text-3xl font-bold leading-tight">Leaving soon</h2>
            <p className="mt-3 max-w-md leading-relaxed text-gravel">
              Buses run on the same timetable every day. Tap a departure to see its seats, including the ones
              that free up at stops along the way.
            </p>
            <ul className="mt-6 space-y-2 text-sm">
              <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#22C55E]" /> Times update live, to the second</li>
              <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-milestone" /> Boarding shows 30 minutes before departure</li>
            </ul>
          </Reveal>
          <Reveal delay={150}>
            <DepartureBoard />
          </Reveal>
        </div>
      </section>

      {/* ---------------------------------------------------------------- seat sharing */}
      <section className="bg-milestone-soft">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <h2 className="type-sign text-3xl font-bold leading-tight">One seat. Three passengers. Same bus.</h2>
            <p className="mt-4 max-w-lg leading-relaxed text-asphalt/80">
              Most booking sites sell seat 14 once, Chandigarh to Amritsar, even when the passenger gets off halfway.
              SmartSeat tracks every seat stop by stop and sells the empty stretches again.
            </p>
            <div className="mt-6 flex items-start gap-3 rounded-xl bg-white/70 p-4">
              <Shuffle className="mt-0.5 shrink-0 text-sign" size={20} />
              <p className="text-sm leading-relaxed">
                <b>No seat free the whole way?</b> We plan the fewest seat changes for you, like seat 17 to Ludhiana,
                then seat 3 to Amritsar, and show it before you pay.
              </p>
            </div>
          </Reveal>
          <SeatStory />
        </div>
      </section>

      {/* ---------------------------------------------------------------- how it works */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="type-sign text-3xl font-bold">Three steps to your seat</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            { art: SearchArt, title: 'Search your stretch', text: 'Pick where you board and where you get off. Every stop on the route counts.' },
            { art: SeatArt, title: 'Pick a seat', text: 'The strip under each seat shows exactly which part of the route is free.' },
            { art: TicketArt, title: 'Pay and board', text: 'Pay by UPI or card. Your e-ticket and QR code arrive instantly.' },
          ].map(({ art: Art, title, text }, i) => (
            <Reveal as="li" key={title} delay={i * 130} className="group rounded-2xl border border-kerb bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-sign/40 hover:shadow-[0_20px_40px_-24px_rgba(10,67,41,0.45)]">
              <Art className="h-32 w-full" />
              <p className="mt-5 flex items-center gap-2 font-semibold">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sign text-xs text-white">{i + 1}</span>
                {title}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-gravel">{text}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* ---------------------------------------------------------------- operators */}
      {(!user || user.role === 'OPERATOR') && (
        <section className="relative overflow-hidden bg-sign-dark text-white">
          <div className="absolute inset-y-0 right-0 hidden w-1/2 opacity-[0.07] lg:block" aria-hidden="true">
            <svg viewBox="0 0 400 400" className="h-full w-full"><path d="M0 200h400M200 0v400" stroke="#fff" strokeWidth="80" /></svg>
          </div>
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
            <div>
              <h2 className="type-sign text-3xl font-bold leading-tight">Run buses? Sell the empty kilometres.</h2>
              <p className="mt-4 max-w-lg text-white/80">
                Add your fleet, schedule trips on any route, print passenger manifests and see exactly how much
                revenue segment resale brings in.
              </p>
              <Link to={user ? '/operator' : '/register?role=operator'} className="btn-accent mt-7">
                {user ? 'Open your dashboard' : 'Register as an operator'}
              </Link>
            </div>
            <DashboardPreview />
          </div>
        </section>
      )}
    </>
  )
}

/** Seat 14 on one bus, sold three times without any overlap. */
function SeatStory() {
  const segments = demoStops.length - 1
  const [ref, inView] = useInView()
  return (
    <div ref={ref} className="rounded-2xl bg-white p-5 shadow-[0_20px_50px_-24px_rgba(34,39,46,0.35)] sm:p-6">
      <div className="flex items-center gap-4">
        <BusArt variant="VOLVO_AC" board="AMRITSAR" className="w-28 shrink-0" />
        <div>
          <p className="type-sign text-lg font-bold">Seat 14, tomorrow 06:15</p>
          <p className="text-sm text-gravel">Sold three times: ₹720 in fares instead of ₹315</p>
        </div>
      </div>

      <div className="relative mt-6">
        <div className="absolute left-0 right-0 top-[11px] h-1.5 rounded bg-kerb" />
        <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${segments}, 1fr) 0` }}>
          {demoStops.map((s, i) => (
            <li key={s} className={`flex flex-col ${i === demoStops.length - 1 ? 'items-end' : 'items-start'}`}>
              <svg viewBox="0 0 20 28" className={`h-7 w-5 ${i === demoStops.length - 1 ? '-mr-2.5' : '-ml-2.5'}`} aria-hidden="true">
                <path d="M2 2h16v16a8 8 0 0 1-16 0z" fill="#fff" stroke="#0F5E3C" strokeWidth="2" />
                <path d="M3 3h14v5H3z" fill="#F2C230" />
              </svg>
              <span className={`mt-1 whitespace-nowrap text-[11px] text-gravel ${i === 0 ? '-ml-2' : i === demoStops.length - 1 ? '-mr-1' : '-ml-5'}`}>{s}</span>
            </li>
          ))}
        </ol>
      </div>

      <ul className="mt-4 space-y-2.5">
        {demoRiders.map((r, idx) => (
          <li key={r.name} className="grid" style={{ gridTemplateColumns: `repeat(${segments}, 1fr)` }}>
            <div
              className={`${inView ? 'strip-fill' : 'scale-x-0'} mx-0.5 flex h-10 origin-left items-center justify-between gap-2 overflow-hidden rounded-lg bg-sign px-3 text-sm text-white`}
              style={{ gridColumn: `${r.from + 1} / ${r.to + 1}`, animationDelay: `${300 + idx * 450}ms` }}
            >
              <span className="font-semibold">{r.name}</span>
              <span className="text-xs text-white/80">{r.fare}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Static illustration of the operator dashboard for the marketing band. */
function DashboardPreview() {
  const bars = [62, 88, 45, 100, 71, 54, 93]
  const [ref, inView] = useInView()
  return (
    <div ref={ref} className="relative" aria-hidden="true">
      <div className="rounded-2xl bg-white p-5 text-asphalt shadow-2xl">
        <div className="flex items-center justify-between">
          <p className="font-semibold">Revenue from resold segments</p>
          <span className="rounded-full bg-sign-soft px-2 py-0.5 text-xs font-semibold text-sign">This week</span>
        </div>
        <p className="type-sign mt-2 text-3xl font-extrabold text-sign">+23%</p>
        <div className="mt-4 flex h-28 items-end gap-2">
          {bars.map((h, i) => (
            <div key={i} className="flex-1 rounded-t-md bg-milestone transition-[height] duration-700 ease-out" style={{ height: inView ? `${h}%` : '4%', transitionDelay: `${i * 80}ms` }} />
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-gravel">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d}>{d}</span>)}
        </div>
      </div>
      <div className="absolute -bottom-14 -left-6 hidden w-56 rounded-xl bg-white p-3 text-asphalt shadow-xl sm:block">
        <BusArt variant="AC_SEATER" board="BATHINDA" className="w-full" />
        <p className="mt-1 text-xs font-semibold">CH01 GH8765, 92% full</p>
      </div>
    </div>
  )
}
