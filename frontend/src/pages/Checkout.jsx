import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { ShieldCheck, Timer } from 'lucide-react'
import api, { errorMessage } from '../api/client'
import { ErrorBox, Spinner } from '../components/ui'
import PaymentSheet from '../components/PaymentSheet'
import { toast } from '../store'
import { dateTime, money } from '../utils/format'

function useCountdown(expiresAt) {
  const [left, setLeft] = useState(() => (expiresAt ? new Date(expiresAt) - Date.now() : 0))
  useEffect(() => {
    if (!expiresAt) return undefined
    const id = setInterval(() => setLeft(new Date(expiresAt) - Date.now()), 1000)
    return () => clearInterval(id)
  }, [expiresAt])
  return Math.max(0, left)
}

function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true)
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = () => resolve(true)
    s.onerror = () => resolve(false)
    document.body.appendChild(s)
  })
}

export default function Checkout() {
  const { bookingId } = useParams()
  const navigate = useNavigate()
  const user = useSelector((s) => s.auth.user)
  const [booking, setBooking] = useState(null)
  const [error, setError] = useState('')
  const [order, setOrder] = useState(null)
  const [paying, setPaying] = useState(false)
  const left = useCountdown(booking?.holdExpiresAt)

  const load = useCallback(() => {
    api
      .get(`/bookings/${bookingId}`)
      .then(({ data }) => {
        if (data.status === 'CONFIRMED') navigate(`/bookings/${data.id}`, { replace: true })
        setBooking(data)
      })
      .catch((e) => setError(errorMessage(e)))
  }, [bookingId, navigate])

  useEffect(load, [load])

  const [external, setExternal] = useState(null) // Razorpay result to verify

  /** Verifies the payment on the server; the sheet shows progress, success or failure. */
  const confirm = async (payload) => {
    try {
      const { data } = await api.post('/payments/verify', payload)
      return data
    } catch (e) {
      throw new Error(errorMessage(e))
    }
  }

  const pay = async () => {
    setPaying(true)
    try {
      const { data } = await api.post('/payments/order', { bookingId: Number(bookingId) })
      if (data.provider === 'RAZORPAY') {
        const ok = await loadRazorpay()
        if (!ok) throw new Error('Could not load the Razorpay checkout. Check your connection.')
        const rzp = new window.Razorpay({
          key: data.keyId,
          amount: data.amountInPaise,
          currency: data.currency,
          name: 'SmartSeat',
          description: `Booking ${data.pnr}`,
          order_id: data.orderId,
          prefill: { name: user?.fullName, email: user?.email, contact: booking.contactPhone || '' },
          theme: { color: '#0F5E3C' },
          handler: (res) => {
            setOrder(data)
            setExternal({ orderId: res.razorpay_order_id, paymentId: res.razorpay_payment_id, signature: res.razorpay_signature })
          },
          modal: { ondismiss: () => setPaying(false) },
        })
        rzp.open()
      } else {
        setOrder(data) // opens the test-mode payment sheet
      }
    } catch (e) {
      toast(e.response ? errorMessage(e) : e.message, 'error')
      setPaying(false)
    }
  }

  if (error) return <div className="mx-auto max-w-3xl px-4 py-10"><ErrorBox message={error} /></div>
  if (!booking) return <Spinner />

  const expired = booking.status !== 'HELD' || left === 0
  const mm = String(Math.floor(left / 60000)).padStart(2, '0')
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, '0')

  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_340px]">
      <section className="panel p-6">
        <h1 className="type-sign text-2xl font-bold">Review and pay</h1>
        <p className="mt-1 text-sm text-gravel">
          {booking.fromStop.city} to {booking.toStop.city}, {dateTime(booking.departAt)}
        </p>

        <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
          <Item k="Bus" v={`${booking.operatorName}, ${booking.busName}`} />
          <Item k="Distance" v={`${booking.distanceKm} km`} />
          <Item k="Boarding" v={`${booking.fromStop.name}, ${dateTime(booking.departAt)}`} />
          <Item k="Drop" v={`${booking.toStop.name}, ${dateTime(booking.arriveAt)}`} />
        </dl>

        <h2 className="mt-8 font-semibold">Travellers</h2>
        <ul className="mt-2 divide-y divide-kerb">
          {booking.passengers.map((p, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <span>
                {p.name}, {p.age}
              </span>
              <span className="text-gravel">
                {p.legs.map((l) => (p.legs.length > 1 ? `Seat ${l.seatNumber} to ${l.toStop.split(' ')[0]}` : `Seat ${l.seatNumber}`)).join(', then ')}
              </span>
            </li>
          ))}
        </ul>
        {booking.hasSeatChange && (
          <p className="mt-3 rounded-md bg-milestone-soft px-3 py-2 text-sm">
            This booking includes a seat change. The conductor will show you to your next seat at the stop.
          </p>
        )}
      </section>

      <aside className="space-y-4">
        <div className={`rounded-xl border-2 p-4 ${expired ? 'border-signal/40' : 'border-milestone'}`}>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Timer size={16} /> {expired ? 'Seat hold expired' : 'Seats held for you'}
          </p>
          {expired ? (
            <>
              <p className="mt-1 text-sm text-gravel">The seats went back on sale. Pick them again to book.</p>
              <Link to="/" className="btn-ghost mt-3 w-full">Search again</Link>
            </>
          ) : (
            <p className="type-sign mt-1 text-3xl font-bold tabular-nums" aria-live="off">
              {mm}:{ss}
            </p>
          )}
        </div>

        <div className="panel p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-gravel">Amount to pay</span>
            <span className="type-sign text-2xl font-bold">{money(booking.totalAmount)}</span>
          </div>
          <button onClick={pay} disabled={expired || paying} className="btn-accent mt-4 w-full py-3 text-base">
            {paying ? 'Opening payment' : `Pay ${money(booking.totalAmount)}`}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-gravel">
            <ShieldCheck size={14} /> Payment is verified on the server before your seat is confirmed.
          </p>
        </div>
        <p className="text-center text-xs text-gravel">PNR {booking.pnr}</p>
      </aside>

      {order && (
        <PaymentSheet
          order={order}
          booking={booking}
          user={user}
          external={external}
          onConfirm={confirm}
          onClose={() => {
            setOrder(null)
            setExternal(null)
            setPaying(false)
            load()
          }}
        />
      )}
    </div>
  )
}

function Item({ k, v }) {
  return (
    <div>
      <dt className="text-gravel">{k}</dt>
      <dd className="mt-0.5 font-medium">{v}</dd>
    </div>
  )
}
