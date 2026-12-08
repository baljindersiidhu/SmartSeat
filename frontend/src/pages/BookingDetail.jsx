import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronLeft, Mail, Printer } from 'lucide-react'
import { useSelector } from 'react-redux'
import { QRCodeSVG } from 'qrcode.react'
import BusArt from '../components/art/BusArt'
import Photo from '../components/Photo'
import { photoForCity } from '../utils/images'
import { Countdown } from '../components/motion'
import api, { errorMessage } from '../api/client'
import { ErrorBox, Modal, Spinner, StatusPill } from '../components/ui'
import { toast } from '../store'
import { dateTime, duration, money, time } from '../utils/format'

export default function BookingDetail() {
  const { bookingId } = useParams()
  const [b, setB] = useState(null)
  const [error, setError] = useState('')
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [busy, setBusy] = useState(false)
  const user = useSelector((s) => s.auth.user)

  const load = useCallback(() => {
    api.get(`/bookings/${bookingId}`).then(({ data }) => setB(data)).catch((e) => setError(errorMessage(e)))
  }, [bookingId])
  useEffect(load, [load])

  const cancel = async () => {
    setBusy(true)
    try {
      const { data } = await api.post(`/bookings/${bookingId}/cancel`)
      setB(data)
      toast('Booking cancelled. The refund goes back to your payment method, and we have emailed you the details.', 'success')
    } catch (e) {
      toast(errorMessage(e), 'error')
    } finally {
      setBusy(false)
      setConfirmCancel(false)
    }
  }

  if (error) return <div className="mx-auto max-w-3xl px-4 py-10"><ErrorBox message={error} /></div>
  if (!b) return <Spinner />

  const minutes = Math.round((new Date(b.arriveAt) - new Date(b.departAt)) / 60000)
  const canCancel = (b.status === 'CONFIRMED' || b.status === 'HELD') && new Date(b.departAt) - Date.now() > 3600_000

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link to="/bookings" className="inline-flex items-center gap-1 text-sm text-gravel hover:text-asphalt">
          <ChevronLeft size={16} /> My trips
        </Link>
        {b.status === 'CONFIRMED' && (
          <button onClick={() => window.print()} className="btn-ghost py-2">
            <Printer size={16} /> Print ticket
          </button>
        )}
      </div>

      {/* The ticket: photo header, journey, perforation, passengers and QR stub */}
      <article className="overflow-hidden rounded-3xl bg-white shadow-[0_30px_60px_-30px_rgba(10,67,41,0.45)] ring-1 ring-kerb">
        <header className="relative h-36 text-white">
          <Photo name={photoForCity(b.toStop.city)} width={1000} className="absolute inset-0" />
          <div className="absolute inset-0 bg-gradient-to-r from-sign-dark/95 to-sign-dark/40" />
          <div className="relative flex h-full items-end justify-between gap-3 p-6">
            <div>
              <p className="text-sm text-white/75">PNR</p>
              <p className="type-sign text-3xl font-extrabold tracking-wide">{b.pnr}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <StatusPill status={b.status} />
              {b.status === 'CONFIRMED' && new Date(b.departAt) > Date.now() && <Countdown to={b.departAt} />}
            </div>
          </div>
        </header>

        <div className="grid gap-6 px-6 py-6 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
          <div>
            <p className="type-sign text-4xl font-bold">{time(b.departAt)}</p>
            <p className="font-semibold">{b.fromStop.city}</p>
            <p className="text-sm text-gravel">{b.fromStop.name}</p>
          </div>
          <div className="flex flex-col items-center text-sm text-gravel">
            <BusArt variant="VOLVO_AC" board={b.toStop.city.toUpperCase()} className="w-28" />
            <p className="mt-1">{duration(minutes)}, {b.distanceKm} km</p>
          </div>
          <div className="sm:text-right">
            <p className="type-sign text-4xl font-bold">{time(b.arriveAt)}</p>
            <p className="font-semibold">{b.toStop.city}</p>
            <p className="text-sm text-gravel">{b.toStop.name}</p>
          </div>
        </div>

        {/* perforation with side notches */}
        <div className="ticket-notch relative h-6">
          <div className="absolute inset-x-6 top-1/2 border-t-2 border-dashed border-kerb" />
        </div>

        <div className="grid gap-6 px-6 pb-6 pt-2 sm:grid-cols-[1fr_auto]">
          <div>
            <p className="text-sm text-gravel">
              {dateTime(b.departAt)}. {b.operatorName}, {b.busName} ({b.busRegistration})
            </p>
            <table className="mt-4 w-full text-sm">
              <thead>
                <tr className="text-left text-gravel">
                  <th className="pb-2 font-normal">Traveller</th>
                  <th className="pb-2 font-normal">Seat</th>
                  <th className="pb-2 text-right font-normal">Fare</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kerb">
                {b.passengers.map((p, i) => (
                  <tr key={i}>
                    <td className="py-2.5">
                      {p.name} <span className="text-gravel">({p.age}, {p.gender.toLowerCase()})</span>
                    </td>
                    <td className="py-2.5">
                      {p.legs.map((l, j) => (
                        <div key={j}>
                          <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-md bg-sign px-1.5 font-bold text-white">{l.seatNumber}</span>
                          {p.legs.length > 1 && (
                            <span className="ml-1.5 text-gravel">{l.fromStop.split(' ')[0]} to {l.toStop.split(' ')[0]}</span>
                          )}
                        </div>
                      ))}
                    </td>
                    <td className="py-2.5 text-right">{money(p.legs.reduce((s, l) => s + Number(l.fare), 0))}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2} className="pt-3 font-semibold">Total paid</td>
                  <td className="type-sign pt-3 text-right text-xl font-bold">{money(b.totalAmount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          {b.status === 'CONFIRMED' && (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-road p-4 sm:border-l-2 sm:border-dashed sm:border-kerb">
              <QRCodeSVG value={`SMARTSEAT:${b.pnr}:${b.tripId}`} size={132} fgColor="#22272E" bgColor="transparent" level="M" />
              <p className="mt-2 text-xs text-gravel">Show this to the conductor</p>
            </div>
          )}
        </div>
      </article>

      {b.status === 'CONFIRMED' && user?.email && (
        <p className="mt-4 flex items-center gap-2 text-sm text-gravel print:hidden">
          <Mail size={16} className="text-sign" /> A copy of this e-ticket was emailed to <b className="text-asphalt">{user.email}</b>
        </p>
      )}
      {b.status === 'CANCELLED' && user?.email && (
        <p className="mt-4 flex items-center gap-2 text-sm text-gravel print:hidden">
          <Mail size={16} className="text-sign" /> Cancellation and refund details were emailed to <b className="text-asphalt">{user.email}</b>
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-3 print:hidden">
        {b.status === 'HELD' && (
          <Link to={`/checkout/${b.id}`} className="btn-accent">Complete payment</Link>
        )}
        {canCancel && (
          <button onClick={() => setConfirmCancel(true)} className="btn-danger">Cancel booking</button>
        )}
      </div>

      {confirmCancel && (
        <Modal title="Cancel this booking?" onClose={() => setConfirmCancel(false)}>
          <p className="text-sm leading-relaxed text-gravel">
            Your seats go back on sale straight away and {money(b.totalAmount)} is refunded to your original payment
            method. This cannot be undone.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button className="btn-ghost" onClick={() => setConfirmCancel(false)}>Keep booking</button>
            <button className="btn bg-signal text-white" disabled={busy} onClick={cancel}>
              {busy ? 'Cancelling' : 'Cancel booking'}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
