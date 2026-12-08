import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, Users } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { ReservationRecord } from '../types/restaurant';

const TIME_SLOTS = [
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '06:30 PM',
  '07:30 PM',
  '08:30 PM',
  '09:30 PM',
  '10:15 PM',
];

const SEATING_OPTIONS = [
  'Main Dining Hall',
  'Private Jaali Alcove',
  'Garden Courtyard',
  'Chef’s Counter',
];

export function ReservationsPage() {
  const { user, apiFetch, showToast } = useStore();
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Build next 14 days for visual calendar strip
  const upcomingDays = useMemo(() => {
    const days: { dateStr: string; dayName: string; dayNum: string; month: string }[] = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(Date.now() + i * 86400000);
      days.push({
        dateStr: d.toISOString().slice(0, 10),
        dayName: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        dayNum: d.toLocaleDateString('en-IN', { day: '2-digit' }),
        month: d.toLocaleDateString('en-IN', { month: 'short' }),
      });
    }
    return days;
  }, []);

  const [reservationDate, setReservationDate] = useState(todayStr);
  const [reservationTime, setReservationTime] = useState('07:30 PM');
  const [guests, setGuests] = useState(2);
  const [seatingPreference, setSeatingPreference] = useState(SEATING_OPTIONS[0]);
  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedReservation, setConfirmedReservation] = useState<ReservationRecord | null>(null);
  const [slotCounts, setSlotCounts] = useState<Record<string, number>>({});
  const [myReservations, setMyReservations] = useState<ReservationRecord[]>([]);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.fullName);
      setEmail((prev) => prev || user.email);
      setPhone((prev) => prev || user.phone);
    }
  }, [user]);

  useEffect(() => {
    fetch(`/api/reservations/availability?date=${encodeURIComponent(reservationDate)}`)
      .then((r) => r.json())
      .then((data) => {
        const map: Record<string, number> = {};
        if (Array.isArray(data.slots)) {
          for (const s of data.slots) {
            map[s.reservation_time] = Number(s.booked_guests) || 0;
          }
        }
        setSlotCounts(map);
      })
      .catch(() => {});
  }, [reservationDate, confirmedReservation]);

  useEffect(() => {
    if (!user || user.role !== 'customer') return;
    apiFetch('/api/reservations/my')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.reservations)) setMyReservations(d.reservations);
      })
      .catch(() => {});
  }, [user, apiFetch, confirmedReservation]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (reservationDate < todayStr) {
      setError('Cannot reserve a table for a past date.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          email,
          phone,
          reservationDate,
          reservationTime,
          guests,
          seatingPreference,
          specialRequests,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to complete reservation.');
      } else {
        setConfirmedReservation(data.reservation);
        showToast(`Table requested! Reference ${data.reservation.reservationCode}`);
      }
    } catch {
      setError('Network error submitting reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAF6EE] min-h-screen">
      <section className="bg-[#141311] text-[#FAF6EE] py-14 border-b border-[#C89B3C]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#E2BA63] mb-2">
            Reserve Your Evening
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold mb-3">
            Table Reservations & Calendar
          </h1>
          <p className="text-sm sm:text-base text-[#FAF6EE]/75 max-w-2xl">
            Check real-time dining availability across our Main Hall, Private Jaali Alcoves, and Garden Courtyard.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Interactive Calendar + Booking Form */}
        <div className="lg:col-span-8 space-y-8">
          {confirmedReservation && (
            <div className="p-6 rounded-2xl bg-emerald-950/5 border border-emerald-700/30 space-y-3">
              <div className="flex items-center gap-2.5 text-emerald-900">
                <CheckCircle2 className="w-6 h-6" />
                <h2 className="font-display text-2xl font-bold">Reservation Request Confirmed</h2>
              </div>
              <p className="text-sm text-[#1C1A17]">
                Reference Code:{' '}
                <strong className="font-mono text-[#9F7825]">{confirmedReservation.reservationCode}</strong> · Status:{' '}
                <strong>{confirmedReservation.status}</strong>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs text-[#665E53]">
                <div>
                  <span className="block text-[#1C1A17] font-semibold">Date</span>
                  {confirmedReservation.reservationDate}
                </div>
                <div>
                  <span className="block text-[#1C1A17] font-semibold">Time</span>
                  {confirmedReservation.reservationTime}
                </div>
                <div>
                  <span className="block text-[#1C1A17] font-semibold">Party Size</span>
                  {confirmedReservation.guests} Guest(s)
                </div>
                <div>
                  <span className="block text-[#1C1A17] font-semibold">Seating</span>
                  {confirmedReservation.seatingPreference}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-6">
            {/* Visual Reservation Calendar Strip */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-semibold text-[#1C1A17] flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-[#9F7825]" />
                  <span>1. Select Date</span>
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={reservationDate}
                  onChange={(e) => setReservationDate(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-[#1C1A17]/20 text-xs font-medium focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
              <div className="grid grid-cols-7 gap-2">
                {upcomingDays.map((d) => {
                  const active = reservationDate === d.dateStr;
                  return (
                    <button
                      key={d.dateStr}
                      type="button"
                      onClick={() => setReservationDate(d.dateStr)}
                      className={`p-2 rounded-xl border text-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#141311] border-[#C89B3C] text-[#FAF6EE]'
                          : 'bg-[#FAF6EE] border-[#1C1A17]/10 hover:border-[#C89B3C]/60'
                      }`}
                    >
                      <div className={`text-[10px] ${active ? 'text-[#E2BA63]' : 'text-[#665E53]'}`}>
                        {d.dayName}
                      </div>
                      <div className="text-sm font-bold tabular-nums">{d.dayNum}</div>
                      <div className={`text-[10px] ${active ? 'text-[#FAF6EE]/70' : 'text-[#665E53]'}`}>
                        {d.month}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Time Slot Availability */}
            <div>
              <label className="text-sm font-semibold text-[#1C1A17] flex items-center gap-2 mb-3">
                <Clock className="w-4 h-4 text-[#9F7825]" />
                <span>2. Select Time Slot</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {TIME_SLOTS.map((slot) => {
                  const booked = slotCounts[slot] || 0;
                  const seatsLeft = Math.max(0, 40 - booked);
                  const active = reservationTime === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      disabled={seatsLeft < guests}
                      onClick={() => setReservationTime(slot)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer disabled:opacity-40 ${
                        active
                          ? 'bg-[#141311] border-[#C89B3C] text-[#FAF6EE]'
                          : 'bg-[#FAF6EE] border-[#1C1A17]/12 hover:border-[#C89B3C]/60'
                      }`}
                    >
                      <div className="text-xs font-semibold tabular-nums">{slot}</div>
                      <div className={`text-[11px] mt-0.5 tabular-nums ${active ? 'text-[#E2BA63]' : 'text-[#665E53]'}`}>
                        {seatsLeft} seats open
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Guests & Seating */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-[#1C1A17] mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#9F7825]" />
                    Number of Guests
                  </span>
                </label>
                <select
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 bg-[#FAF6EE] text-sm focus:outline-none focus:border-[#C89B3C]"
                >
                  {Array.from({ length: 16 }, (_, idx) => idx + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-[#1C1A17] mb-2">
                  Seating Area
                </label>
                <select
                  value={seatingPreference}
                  onChange={(e) => setSeatingPreference(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 bg-[#FAF6EE] text-sm focus:outline-none focus:border-[#C89B3C]"
                >
                  {SEATING_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Guest Info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ananya Deshmukh"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="guest@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">Mobile Number</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98450 00000"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1C1A17] mb-1.5">
                Special Requests (Occasion, High Chair, Allergies)
              </label>
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Birthday celebration, Jain preparation, quiet corner..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
              />
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] text-[#141311] font-semibold text-sm transition-colors cursor-pointer"
            >
              {submitting ? 'Confirming Reservation...' : `Confirm Table for ${guests} Guest(s)`}
            </button>
          </form>
        </div>

        {/* Right: Dining Guidelines & Customer's Reservations */}
        <div className="lg:col-span-4 space-y-6">
          <div className="p-6 rounded-2xl bg-[#141311] text-[#FAF6EE] border border-[#C89B3C]/25 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#E2BA63]">Dining Guidelines</h2>
            <ul className="space-y-3 text-xs text-[#FAF6EE]/80 leading-relaxed">
              <li>Tables are held for 15 minutes past the scheduled reservation time.</li>
              <li>For parties larger than 12 guests, our Private Jaali Alcove can be arranged upon confirmation.</li>
              <li>Jain and gluten-free preparations are available across most curries and biryanis.</li>
            </ul>
          </div>

          {myReservations.length > 0 && (
            <div className="p-6 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#1C1A17]">Your Recent Bookings</h2>
              <div className="space-y-3">
                {myReservations.slice(0, 4).map((r) => (
                  <div key={r.id} className="p-3.5 rounded-xl bg-[#FAF6EE] border border-[#1C1A17]/10 text-xs">
                    <div className="flex justify-between font-semibold text-[#1C1A17]">
                      <span className="font-mono">{r.reservationCode}</span>
                      <span className="text-[#9F7825]">{r.status}</span>
                    </div>
                    <p className="text-[#665E53] mt-1">
                      {r.reservationDate} · {r.reservationTime} · {r.guests} Guests
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
