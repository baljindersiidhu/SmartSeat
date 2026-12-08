import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Building2, Check, CreditCard, Landmark, Lock, Mail, ShieldCheck, Smartphone, Wallet, X, XCircle } from 'lucide-react'
import BusArt from './art/BusArt'
import { money } from '../utils/format'

/**
 * Checkout experience for SmartSeat's built-in TEST gateway (and the success screen after Razorpay).
 * Nothing typed here leaves the browser: the test gateway only needs an order id and a generated payment id.
 *
 * Flow: choose method -> (UPI: wait for app) -> processing steps -> success with ticket / failure with retry.
 */

const methods = [
  { key: 'upi', label: 'UPI', hint: 'GPay, PhonePe, Paytm, BHIM', icon: Smartphone },
  { key: 'card', label: 'Card', hint: 'Debit or credit card', icon: CreditCard },
  { key: 'netbanking', label: 'Net banking', hint: 'All major banks', icon: Landmark },
  { key: 'wallet', label: 'Wallet', hint: 'Paytm, Amazon Pay', icon: Wallet },
]

const banks = ['State Bank', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Punjab National Bank', 'Kotak Bank']
const wallets = ['Paytm Wallet', 'Amazon Pay', 'Mobikwik', 'Freecharge']

const stepsFor = (method, booking) => [
  method === 'upi' ? 'Payment received from your UPI app' : 'Contacting your bank',
  `Authorising ${money(booking.totalAmount)}`,
  `Confirming seat${seatList(booking).includes(',') ? 's' : ''} ${seatList(booking)}`,
  'Sending your e-ticket',
]

function seatList(b) {
  return [...new Set(b.passengers.flatMap((p) => p.legs.map((l) => l.seatNumber)))].join(', ')
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

export default function PaymentSheet({ order, booking, user, onClose, onConfirm, external }) {
  const navigate = useNavigate()
  const [method, setMethod] = useState('upi')
  const [stage, setStage] = useState(external ? 'processing' : 'choose') // choose | upi | processing | success | failed
  const [step, setStep] = useState(0)
  const [result, setResult] = useState(null)
  const [failure, setFailure] = useState('')
  const [bank, setBank] = useState(banks[0])
  const [walletName, setWalletName] = useState(wallets[0])
  const started = useRef(false)

  const upiLink = `upi://pay?pa=smartseat.test@upi&pn=SmartSeat&am=${Number(booking.totalAmount).toFixed(2)}&cu=INR&tn=${order?.pnr || booking.pnr}`

  const run = async ({ fail = false, payload } = {}) => {
    setStage('processing')
    setStep(0)
    try {
      await wait(900)
      setStep(1)
      await wait(1000)
      if (fail) throw new Error('Your bank declined this test payment. No money was taken.')
      setStep(2)
      const data = await onConfirm(payload || { orderId: order.orderId, paymentId: `pay_mock_${Date.now()}` })
      setStep(3)
      await wait(700)
      setResult(data)
      setStage('success')
    } catch (e) {
      setFailure(e.message || 'Payment failed.')
      setStage('failed')
    }
  }

  // Razorpay already collected the payment: go straight to processing + verification
  useEffect(() => {
    if (external && !started.current) {
      started.current = true
      run({ payload: external })
    }
  }, [external]) // eslint-disable-line react-hooks/exhaustive-deps

  const busy = stage === 'processing'
  const close = () => !busy && onClose()

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-asphalt/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Payment"
        onClick={(e) => e.stopPropagation()}
        className="sheet-in relative max-h-[94vh] w-full overflow-hidden overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:max-w-4xl sm:rounded-3xl"
      >
        {stage === 'success' && result ? (
          <Success result={result} user={user} onView={() => navigate(`/bookings/${result.id}`, { replace: true })} onHome={() => navigate('/')} />
        ) : (
          <div className="grid md:grid-cols-[1fr_300px]">
            {/* ------------------------------------------------ main column */}
            <div className="p-6 sm:p-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lock size={16} className="text-sign" />
                  <p className="font-semibold">Secure checkout</p>
                  {!external && <span className="rounded-full bg-milestone px-2 py-0.5 text-[11px] font-bold text-asphalt">TEST MODE</span>}
                </div>
                {!busy && (
                  <button onClick={close} aria-label="Close" className="rounded-full p-1.5 text-gravel hover:bg-road hover:text-asphalt">
                    <X size={20} />
                  </button>
                )}
              </div>

              {stage === 'choose' && (
                <>
                  <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4" role="tablist" aria-label="Payment method">
                    {methods.map(({ key, label, hint, icon: Icon }) => (
                      <button
                        key={key}
                        role="tab"
                        aria-selected={method === key}
                        onClick={() => setMethod(key)}
                        className={`rounded-2xl border-2 p-3 text-left transition-all ${
                          method === key ? 'border-sign bg-sign-soft shadow-[0_8px_20px_-12px_rgba(10,67,41,0.6)]' : 'border-kerb hover:border-gravel/40'
                        }`}
                      >
                        <Icon size={20} className={method === key ? 'text-sign' : 'text-gravel'} />
                        <p className="mt-2 text-sm font-semibold">{label}</p>
                        <p className="text-[11px] leading-tight text-gravel">{hint}</p>
                      </button>
                    ))}
                  </div>

                  <div key={method} className="page-in mt-6">
                    {method === 'upi' && (
                      <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
                        <div className="rounded-2xl border border-kerb p-3">
                          <QRCodeSVG value={upiLink} size={148} fgColor="#22272E" level="M" />
                        </div>
                        <div>
                          <p className="font-semibold">Scan with any UPI app</p>
                          <p className="mt-1 text-sm text-gravel">or pay from the UPI app on this phone. In test mode, no money is moved.</p>
                          <button onClick={() => setStage('upi')} className="btn-primary mt-4">I&apos;m paying in my UPI app</button>
                        </div>
                      </div>
                    )}

                    {method === 'card' && (
                      <div className="grid items-center gap-6 sm:grid-cols-[260px_1fr]">
                        <TestCard name={user?.fullName} />
                        <div className="text-sm">
                          <p className="font-semibold">Test card</p>
                          <p className="mt-1 text-gravel">
                            SmartSeat&apos;s test gateway uses this card automatically, so you never type a real card
                            number here. With Razorpay enabled, the real Razorpay checkout handles cards.
                          </p>
                          <p className="mt-3 flex items-center gap-1.5 text-xs text-gravel"><ShieldCheck size={14} className="text-sign" /> 3-D Secure OTP is skipped in test mode</p>
                        </div>
                      </div>
                    )}

                    {method === 'netbanking' && (
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {banks.map((b) => (
                          <button key={b} onClick={() => setBank(b)} aria-pressed={bank === b}
                            className={`flex items-center gap-2 rounded-xl border-2 px-3 py-3 text-left text-sm font-medium transition-colors ${bank === b ? 'border-sign bg-sign-soft' : 'border-kerb hover:border-gravel/40'}`}>
                            <Building2 size={16} className="shrink-0 text-sign" /> {b}
                          </button>
                        ))}
                      </div>
                    )}

                    {method === 'wallet' && (
                      <div className="grid grid-cols-2 gap-2">
                        {wallets.map((w) => (
                          <button key={w} onClick={() => setWalletName(w)} aria-pressed={walletName === w}
                            className={`flex items-center gap-2 rounded-xl border-2 px-3 py-3 text-left text-sm font-medium transition-colors ${walletName === w ? 'border-sign bg-sign-soft' : 'border-kerb hover:border-gravel/40'}`}>
                            <Wallet size={16} className="shrink-0 text-sign" /> {w}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {method !== 'upi' && (
                    <button onClick={() => run()} className="btn-accent mt-8 w-full py-3.5 text-base">
                      Pay {money(booking.totalAmount)}
                      {method === 'netbanking' ? ` with ${bank}` : method === 'wallet' ? ` with ${walletName}` : ''}
                    </button>
                  )}
                  {!external && (
                    <button onClick={() => run({ fail: true })} className="mt-3 w-full text-center text-xs text-gravel underline hover:text-signal">
                      Simulate a declined payment
                    </button>
                  )}
                </>
              )}

              {stage === 'upi' && <UpiWaiting amount={booking.totalAmount} onPaid={() => run()} onBack={() => setStage('choose')} />}

              {stage === 'processing' && <Processing steps={stepsFor(external ? 'card' : method, booking)} step={step} />}

              {stage === 'failed' && (
                <div className="page-in py-10 text-center">
                  <XCircle size={56} className="mx-auto text-signal" strokeWidth={1.5} />
                  <p className="type-sign mt-4 text-2xl font-bold">Payment didn&apos;t go through</p>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-gravel">{failure} Your seats are still held, so you can try again.</p>
                  <button onClick={() => setStage('choose')} className="btn-primary mt-6">Try again</button>
                </div>
              )}
            </div>

            {/* ------------------------------------------------ summary column */}
            <aside className="relative overflow-hidden bg-sign-dark p-6 text-white sm:p-8">
              <p className="text-sm text-white/65">You pay</p>
              <p className="type-sign nums mt-1 text-4xl font-extrabold">{money(booking.totalAmount)}</p>
              <div className="mt-6 space-y-3 text-sm">
                <Row k="Journey" v={`${booking.fromStop.city} to ${booking.toStop.city}`} />
                <Row k="Seats" v={seatList(booking)} />
                <Row k="Travellers" v={booking.passengers.length} />
                <Row k="PNR" v={booking.pnr} />
              </div>
              <div className="mt-6 border-t border-white/10 pt-4 text-xs text-white/60">
                Payment is verified on our server before your seat is confirmed.
              </div>
              <BusArt variant="VOLVO_AC" board={booking.toStop.city.toUpperCase()} moving={busy} className={`pointer-events-none absolute -bottom-3 -right-10 w-56 opacity-90 ${busy ? 'bus-bob' : ''}`} />
            </aside>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

function Row({ k, v }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-white/60">{k}</span>
      <span className="text-right font-semibold">{v}</span>
    </div>
  )
}

function TestCard({ name }) {
  return (
    <div className="card-tilt relative aspect-[1.586] w-full overflow-hidden rounded-2xl bg-gradient-to-br from-sign via-sign-dark to-[#062a1a] p-4 text-white shadow-[0_20px_40px_-20px_rgba(10,67,41,0.8)]">
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-milestone/25" />
      <div className="absolute -bottom-12 -left-6 h-28 w-28 rounded-full bg-white/10" />
      <div className="relative flex h-full flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="h-7 w-10 rounded-md bg-gradient-to-br from-[#F7DC7C] to-[#C9A227]" />
          <span className="text-xs font-bold tracking-widest text-white/80">TEST</span>
        </div>
        <p className="nums whitespace-nowrap font-mono text-[15px] tracking-[0.12em]">4111 1111 1111 1111</p>
        <div className="flex justify-between text-[10px] uppercase text-white/70">
          <span className="truncate">{name || 'SmartSeat traveller'}</span>
          <span className="nums">12/30</span>
        </div>
      </div>
    </div>
  )
}

function UpiWaiting({ amount, onPaid, onBack }) {
  const [left, setLeft] = useState(300)
  useEffect(() => {
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [])
  return (
    <div className="page-in py-8 text-center">
      <div className="relative mx-auto h-24 w-24">
        <span className="absolute inset-0 animate-ping rounded-full bg-sign/20" />
        <span className="relative flex h-24 w-24 items-center justify-center rounded-full bg-sign-soft text-sign">
          <Smartphone size={36} />
        </span>
      </div>
      <p className="type-sign mt-6 text-xl font-bold">Approve {money(amount)} in your UPI app</p>
      <p className="mt-1 text-sm text-gravel">
        Request expires in <span className="nums font-semibold text-asphalt">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button onClick={onPaid} className="btn-primary">Simulate approval in app</button>
        <button onClick={onBack} className="btn-ghost">Choose another method</button>
      </div>
    </div>
  )
}

function Processing({ steps, step }) {
  return (
    <div className="page-in py-6">
      <div className="mx-auto h-1.5 w-full overflow-hidden rounded-full bg-kerb">
        <div className="h-full rounded-full bg-sign transition-[width] duration-700 ease-out" style={{ width: `${((step + 1) / steps.length) * 100}%` }} />
      </div>
      <ol className="mt-8 space-y-4">
        {steps.map((s, i) => {
          const done = i < step
          const active = i === step
          return (
            <li key={s} className={`flex items-center gap-3 transition-opacity duration-300 ${i > step ? 'opacity-35' : ''}`}>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${done ? 'bg-sign text-white' : active ? 'border-2 border-sign' : 'border-2 border-kerb'}`}>
                {done ? <Check size={16} strokeWidth={3} /> : active ? <span className="h-3 w-3 animate-spin rounded-full border-2 border-sign border-t-transparent" /> : null}
              </span>
              <span className={`text-[15px] ${active ? 'font-semibold' : ''}`}>{s}</span>
            </li>
          )
        })}
      </ol>
      <p className="mt-8 text-center text-xs text-gravel">Please don&apos;t close this window.</p>
    </div>
  )
}

function Confetti() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 400,
        duration: 1600 + Math.random() * 1400,
        rotate: Math.random() * 720 - 360,
        drift: Math.random() * 160 - 80,
        color: ['#0F5E3C', '#F2C230', '#4ADE80', '#22272E', '#FDE68A'][i % 5],
        w: 6 + Math.random() * 6,
        round: i % 3 === 0,
      })),
    [],
  )
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className="confetti absolute -top-4"
          style={{
            left: `${p.left}%`,
            width: p.w,
            height: p.round ? p.w : p.w * 0.45,
            background: p.color,
            borderRadius: p.round ? '50%' : 2,
            animationDelay: `${p.delay}ms`,
            animationDuration: `${p.duration}ms`,
            '--rot': `${p.rotate}deg`,
            '--drift': `${p.drift}px`,
          }}
        />
      ))}
    </div>
  )
}

function Success({ result, user, onView, onHome }) {
  return (
    <div className="relative overflow-hidden px-6 pb-8 pt-10 text-center sm:px-10">
      <Confetti />
      <svg viewBox="0 0 80 80" className="mx-auto h-20 w-20" aria-hidden="true">
        <circle cx="40" cy="40" r="36" fill="#E3F0E8" />
        <circle cx="40" cy="40" r="36" fill="none" stroke="#0F5E3C" strokeWidth="4" className="draw-circle" />
        <path d="M25 41l10 10 20-22" fill="none" stroke="#0F5E3C" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="draw-check" />
      </svg>
      <h2 className="type-sign mt-5 text-3xl font-extrabold">You&apos;re booked!</h2>
      <p className="mt-1 text-gravel">
        {money(result.totalAmount)} paid. Have a good trip, {user?.fullName?.split(' ')[0] || 'traveller'}.
      </p>

      <div className="ticket-rise mx-auto mt-7 max-w-md overflow-hidden rounded-2xl text-left shadow-[0_24px_50px_-24px_rgba(10,67,41,0.6)] ring-1 ring-kerb">
        <div className="flex items-center justify-between bg-sign px-5 py-3 text-white">
          <span className="text-sm text-white/75">PNR</span>
          <span className="type-sign nums text-xl font-extrabold tracking-wide">{result.pnr}</span>
        </div>
        <div className="flex items-center justify-between gap-4 bg-white px-5 py-4">
          <div>
            <p className="font-semibold">{result.fromStop.city} to {result.toStop.city}</p>
            <p className="text-sm text-gravel">
              {new Date(result.departAt).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })}
            </p>
            <p className="mt-2 flex flex-wrap gap-1.5">
              {[...new Set(result.passengers.flatMap((p) => p.legs.map((l) => l.seatNumber)))].map((s) => (
                <span key={s} className="rounded-md bg-sign px-2 py-0.5 text-sm font-bold text-white">{s}</span>
              ))}
            </p>
          </div>
          <QRCodeSVG value={`SMARTSEAT:${result.pnr}:${result.tripId}`} size={84} fgColor="#22272E" />
        </div>
      </div>

      {user?.email && (
        <p className="mt-5 flex items-center justify-center gap-2 text-sm text-gravel">
          <Mail size={15} className="text-sign" /> E-ticket sent to <b className="text-asphalt">{user.email}</b>
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button onClick={onView} className="btn-primary px-6">View e-ticket</button>
        <button onClick={onHome} className="btn-ghost">Book another trip</button>
      </div>
    </div>
  )
}
