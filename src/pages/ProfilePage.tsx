import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, LogOut, Package, RefreshCw, Search, User } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { OrderRecord, OrderStatus, ReservationRecord } from '../types/restaurant';

const ORDER_STEPS: OrderStatus[] = [
  'Placed',
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
];

function OrderProgressBar({ status }: { status: OrderStatus }) {
  if (status === 'Cancelled') {
    return (
      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
        Order Cancelled
      </div>
    );
  }
  const currentIdx = ORDER_STEPS.indexOf(status);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-5 gap-2">
        {ORDER_STEPS.map((step, idx) => {
          const done = idx <= currentIdx;
          return (
            <div key={step} className="space-y-1.5">
              <div className={`h-1.5 rounded-full ${done ? 'bg-[#C89B3C]' : 'bg-[#1C1A17]/10'}`} />
              <p className={`text-[11px] font-medium ${done ? 'text-[#1C1A17] font-semibold' : 'text-[#665E53]'}`}>
                {step}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProfilePage({ defaultTrackMode = false }: { defaultTrackMode?: boolean }) {
  const { user, logout, navigate, apiFetch } = useStore();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const [trackInput, setTrackInput] = useState(() => {
    try {
      return localStorage.getItem('sg_last_order_num') || '';
    } catch {
      return '';
    }
  });
  const [trackedOrder, setTrackedOrder] = useState<Partial<OrderRecord> | null>(null);
  const [trackError, setTrackError] = useState('');

  const loadAccountData = useCallback(async () => {
    if (!user || user.role !== 'customer') return;
    setLoading(true);
    try {
      const [ordRes, resRes] = await Promise.all([
        apiFetch('/api/orders/my'),
        apiFetch('/api/reservations/my'),
      ]);
      const ordData = await ordRes.json();
      const resData = await resRes.json();
      if (Array.isArray(ordData.orders)) setOrders(ordData.orders);
      if (Array.isArray(resData.reservations)) setReservations(resData.reservations);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [user, apiFetch]);

  useEffect(() => {
    loadAccountData();
    if (!user || user.role !== 'customer') return;
    const timer = window.setInterval(loadAccountData, 10000);
    return () => window.clearInterval(timer);
  }, [loadAccountData, user]);

  const handleTrackLookup = useCallback(
    async (orderNumOverride?: string) => {
      const num = (orderNumOverride ?? trackInput).trim().toUpperCase();
      if (!num) return;
      setTrackError('');
      try {
        const res = await fetch(`/api/orders/track/${encodeURIComponent(num)}`);
        const data = await res.json();
        if (!res.ok) {
          setTrackedOrder(null);
          setTrackError(data.error || 'Order not found.');
        } else {
          setTrackedOrder(data.order);
        }
      } catch {
        setTrackError('Could not fetch order status.');
      }
    },
    [trackInput]
  );

  useEffect(() => {
    if (defaultTrackMode && trackInput) {
      handleTrackLookup(trackInput);
    }
  }, [defaultTrackMode, trackInput, handleTrackLookup]);

  return (
    <div className="bg-[#FAF6EE] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Live Order Tracker Box (accessible to both guests & logged-in customers) */}
        <section className="p-6 sm:p-8 rounded-2xl bg-[#141311] text-[#FAF6EE] border border-[#C89B3C]/25 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#E2BA63] mb-1">
                Live Kitchen & Delivery Tracker
              </p>
              <h1 className="font-display text-3xl font-bold">Track Your Order</h1>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <input
                type="text"
                value={trackInput}
                onChange={(e) => setTrackInput(e.target.value.toUpperCase())}
                placeholder="Order # (e.g. SG-2026-1042)"
                className="flex-1 sm:w-60 px-3.5 py-2.5 rounded-lg bg-[#1F1D1A] border border-white/15 text-sm font-mono text-[#FAF6EE] focus:outline-none focus:border-[#C89B3C]"
              />
              <button
                type="button"
                onClick={() => handleTrackLookup()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] text-[#141311] text-xs font-semibold cursor-pointer"
              >
                <Search className="w-4 h-4" />
                Track
              </button>
            </div>
          </div>

          {trackError && <p className="text-xs text-red-300">{trackError}</p>}

          {trackedOrder && trackedOrder.status && (
            <div className="p-5 rounded-xl bg-[#FAF6EE] text-[#1C1A17] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-sm font-bold text-[#9F7825]">{trackedOrder.orderNumber}</span>
                  <span className="mx-2 text-[#665E53]">·</span>
                  <span className="text-xs text-[#665E53]">
                    {trackedOrder.paymentMethod} ({trackedOrder.paymentStatus})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleTrackLookup(trackedOrder.orderNumber)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#9F7825] hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh Status
                </button>
              </div>

              <OrderProgressBar status={trackedOrder.status} />

              <div className="flex flex-wrap justify-between text-xs text-[#665E53] pt-2 border-t border-[#1C1A17]/10">
                <span>
                  {trackedOrder.items?.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                </span>
                <span className="font-bold text-[#1C1A17] tabular-nums">₹{trackedOrder.totalAmount}</span>
              </div>
            </div>
          )}
        </section>

        {/* Customer Account Section */}
        {user && user.role === 'customer' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Profile Sidebar */}
            <aside className="lg:col-span-4 p-6 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#141311] text-[#E2BA63] flex items-center justify-center">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#1C1A17]">{user.fullName}</h2>
                  <p className="text-xs text-[#665E53]">{user.email}</p>
                </div>
              </div>
              <div className="pt-3 border-t border-[#1C1A17]/10 text-xs text-[#665E53] space-y-1">
                <p>Phone: {user.phone || 'Not provided'}</p>
                <p>Orders Placed: <strong className="text-[#1C1A17] tabular-nums">{orders.length}</strong></p>
                <p>Reservations: <strong className="text-[#1C1A17] tabular-nums">{reservations.length}</strong></p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </aside>

            {/* Orders & Reservations */}
            <div className="lg:col-span-8 space-y-8">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold text-[#1C1A17] flex items-center gap-2">
                    <Package className="w-5 h-5 text-[#9F7825]" />
                    <span>Order History & Live Status</span>
                  </h2>
                  <button
                    type="button"
                    onClick={loadAccountData}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9F7825] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh
                  </button>
                </div>

                {loading && orders.length === 0 ? (
                  <p className="text-sm text-[#665E53]">Loading your orders...</p>
                ) : orders.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white border border-[#1C1A17]/10 text-sm text-[#665E53]">
                    You haven’t placed an order yet.{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/menu')}
                      className="text-[#9F7825] font-semibold hover:underline cursor-pointer"
                    >
                      Explore the menu
                    </button>
                    .
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((ord) => (
                      <div key={ord.id} className="p-5 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-mono text-sm font-bold text-[#1C1A17]">
                              {ord.orderNumber}
                            </span>
                            <span className="mx-2 text-[#665E53]">·</span>
                            <span className="text-xs text-[#665E53]">
                              {new Date(ord.createdAt).toLocaleString('en-IN')}
                            </span>
                          </div>
                          <span className="text-sm font-bold tabular-nums text-[#1C1A17]">
                            ₹{ord.totalAmount}
                          </span>
                        </div>

                        <OrderProgressBar status={ord.status} />

                        <div className="text-xs text-[#665E53] space-y-1 pt-2 border-t border-[#1C1A17]/8">
                          <p>
                            <strong className="text-[#1C1A17]">Items:</strong>{' '}
                            {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                          </p>
                          <p>
                            <strong className="text-[#1C1A17]">Payment:</strong> {ord.paymentMethod} ({ord.paymentStatus})
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <h2 className="font-display text-2xl font-bold text-[#1C1A17] flex items-center gap-2">
                  <Clock className="w-5 h-5 text-[#9F7825]" />
                  <span>My Table Reservations</span>
                </h2>
                {reservations.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-white border border-[#1C1A17]/10 text-sm text-[#665E53]">
                    No table reservations found.{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/reservations')}
                      className="text-[#9F7825] font-semibold hover:underline cursor-pointer"
                    >
                      Reserve a table
                    </button>
                    .
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {reservations.map((r) => (
                      <div key={r.id} className="p-5 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-2 text-xs">
                        <div className="flex justify-between font-semibold">
                          <span className="font-mono text-[#1C1A17]">{r.reservationCode}</span>
                          <span className="text-[#9F7825] inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {r.status}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-[#1C1A17]">
                          {r.reservationDate} at {r.reservationTime}
                        </p>
                        <p className="text-[#665E53]">
                          {r.guests} Guests · {r.seatingPreference}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-8 rounded-2xl bg-white border border-[#1C1A17]/10 text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#1C1A17]">
              Sign in to view your full Order History & Reservations
            </h2>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="px-5 py-2.5 rounded-lg bg-[#141311] text-[#E2BA63] text-xs font-semibold cursor-pointer"
              >
                Customer Sign In
              </button>
              <button
                type="button"
                onClick={() => navigate('/register')}
                className="px-5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-xs font-semibold cursor-pointer"
              >
                Create Account
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
