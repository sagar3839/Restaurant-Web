import { useEffect, useState } from 'react';
import { Banknote, Building2, CheckCircle2, CreditCard, ShieldCheck, Smartphone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { OrderRecord, PaymentMethod } from '../types/restaurant';

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; hint: string; icon: typeof Smartphone }[] = [
  { id: 'UPI', label: 'UPI (GPay / PhonePe / BHIM)', hint: 'Instant simulated UPI payment', icon: Smartphone },
  { id: 'Credit Card', label: 'Credit Card', hint: 'Visa, Mastercard, RuPay (Demo)', icon: CreditCard },
  { id: 'Debit Card', label: 'Debit Card', hint: 'All major Indian banks (Demo)', icon: CreditCard },
  { id: 'Net Banking', label: 'Net Banking', hint: 'HDFC, ICICI, SBI, Axis (Demo)', icon: Building2 },
  { id: 'Cash on Delivery', label: 'Cash on Delivery (COD)', hint: 'Pay upon delivery arrival', icon: Banknote },
];

export function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    appliedCoupon,
    settings,
    user,
    apiFetch,
    clearCart,
    refreshBootstrap,
    navigate,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('Bengaluru');
  const [pincode, setPincode] = useState('560038');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [upiId, setUpiId] = useState('guest@okaxis');
  const [cardLast4, setCardLast4] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((p) => p || user.fullName);
      setCustomerEmail((p) => p || user.email);
      setCustomerPhone((p) => p || user.phone);
    }
  }, [user]);

  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discount);
  const tax = Math.round((discountedSubtotal * settings.taxRatePercent) / 100);
  const deliveryFee =
    cartSubtotal === 0 || cartSubtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryFee;
  const finalTotal = discountedSubtotal + tax + deliveryFee;

  if (placedOrder) {
    return (
      <div className="bg-[#FAF6EE] min-h-[82vh] py-14 px-4">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-[#1C1A17]/10 p-8 space-y-6">
          <div className="flex items-center gap-3 text-emerald-800">
            <CheckCircle2 className="w-8 h-8 shrink-0" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">Order Confirmed</p>
              <h1 className="font-display text-3xl font-bold text-[#1C1A17]">
                Order {placedOrder.orderNumber} Placed
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#665E53]">
            Thank you, <strong>{placedOrder.customerName}</strong>! Our kitchen has received your order. Payment Method:{' '}
            <strong>{placedOrder.paymentMethod}</strong> ({placedOrder.paymentStatus} · Ref{' '}
            <span className="font-mono">{placedOrder.paymentReference}</span>).
          </p>

          <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#1C1A17]/10 space-y-2 text-sm">
            {placedOrder.items.map((item, i) => (
              <div key={i} className="flex justify-between">
                <span>
                  {item.quantity} × {item.name} ({item.customization.portion})
                </span>
                <span className="font-semibold tabular-nums">₹{item.lineTotal}</span>
              </div>
            ))}
            <div className="pt-2 border-t border-[#1C1A17]/10 flex justify-between font-bold text-base">
              <span>Total Amount</span>
              <span className="tabular-nums">₹{placedOrder.totalAmount}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('/track')}
              className="px-6 py-3 rounded-lg bg-[#141311] text-[#E2BA63] text-sm font-semibold cursor-pointer"
            >
              Track Live Status
            </button>
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="px-6 py-3 rounded-lg border border-[#1C1A17]/20 text-[#1C1A17] text-sm font-semibold cursor-pointer"
            >
              Continue Browsing
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="bg-[#FAF6EE] min-h-[75vh] flex flex-col items-center justify-center px-4 text-center">
        <h1 className="font-display text-3xl font-bold text-[#1C1A17] mb-2">Your cart is empty</h1>
        <p className="text-sm text-[#665E53] mb-6">Add dishes from the Spice Garden menu before checking out.</p>
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="px-6 py-3 rounded-lg bg-[#141311] text-[#E2BA63] text-sm font-semibold cursor-pointer"
        >
          Browse Menu
        </button>
      </div>
    );
  }

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (cartSubtotal < settings.minOrderAmount) {
      setError(`Minimum order amount is ₹${settings.minOrderAmount}.`);
      return;
    }
    setProcessing(true);
    try {
      const res = await apiFetch('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          deliveryAddress,
          landmark,
          city,
          pincode,
          deliveryNotes,
          paymentMethod,
          couponCode: appliedCoupon?.coupon.code || null,
          items: cart.map((item) => ({
            dishId: item.dishId,
            quantity: item.quantity,
            customization: item.customization,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not place order.');
      } else {
        try {
          localStorage.setItem('sg_last_order_num', data.order.orderNumber);
        } catch {
          // ignore
        }
        setPlacedOrder(data.order);
        clearCart();
        refreshBootstrap();
        showToast(`Order ${data.order.orderNumber} confirmed!`);
      }
    } catch {
      setError('Network error placing order.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="bg-[#FAF6EE] min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9F7825] mb-1">
            Secure Server-Verified Checkout
          </p>
          <h1 className="font-display text-4xl font-bold text-[#1C1A17]">Delivery & Payment</h1>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#1C1A17]">1. Delivery Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Email</label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Street Address & House/Flat No.</label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Flat 402, Emerald Courtyard, 12th Main..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Landmark (Optional)</label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Near Metro Pillar"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">6-Digit Pincode</label>
                  <input
                    type="text"
                    required
                    pattern="\d{5,6}"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm font-mono focus:outline-none focus:border-[#C89B3C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Delivery Instructions</label>
                <input
                  type="text"
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="Ring doorbell once, leave at reception..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </div>

            {/* Payment Selection */}
            <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-bold text-[#1C1A17]">2. Payment Method</h2>
                <span className="text-xs font-medium text-[#9F7825]">
                  Simulated Demo Gateway (Razorpay-ready)
                </span>
              </div>

              <div className="space-y-2.5">
                {PAYMENT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = paymentMethod === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-colors ${
                        selected ? 'border-[#C89B3C] bg-[#FAF6EE]' : 'border-[#1C1A17]/12 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="paymentMethod"
                          checked={selected}
                          onChange={() => setPaymentMethod(opt.id)}
                          className="accent-[#C89B3C]"
                        />
                        <Icon className="w-5 h-5 text-[#9F7825]" />
                        <div>
                          <p className="text-sm font-semibold text-[#1C1A17]">{opt.label}</p>
                          <p className="text-xs text-[#665E53]">{opt.hint}</p>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {paymentMethod === 'UPI' && (
                <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#1C1A17]/10 space-y-2">
                  <label className="block text-xs font-semibold text-[#1C1A17]">UPI ID (Demo)</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="yourname@okhdfcbank"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#1C1A17]/20 bg-white text-sm font-mono focus:outline-none focus:border-[#C89B3C]"
                  />
                </div>
              )}

              {(paymentMethod === 'Credit Card' || paymentMethod === 'Debit Card') && (
                <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#1C1A17]/10 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1A17] mb-1">
                      Test Card Last 4 Digits
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value)}
                      placeholder="4242"
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20 bg-white text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1C1A17] mb-1">Expiry (Demo)</label>
                    <input
                      type="text"
                      defaultValue="08/29"
                      className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20 bg-white text-sm font-mono"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'Net Banking' && (
                <div className="p-4 rounded-xl bg-[#FAF6EE] border border-[#1C1A17]/10">
                  <label className="block text-xs font-semibold text-[#1C1A17] mb-1">Select Bank (Demo)</label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20 bg-white text-sm"
                  >
                    <option>HDFC Bank</option>
                    <option>ICICI Bank</option>
                    <option>State Bank of India</option>
                    <option>Axis Bank</option>
                    <option>Kotak Mahindra Bank</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Right Order Summary */}
          <div className="lg:col-span-5 p-6 sm:p-7 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-5 sticky top-24">
            <h2 className="font-display text-2xl font-bold text-[#1C1A17]">Order Summary</h2>
            <div className="divide-y divide-[#1C1A17]/10 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.cartItemId} className="py-3 flex justify-between gap-3 text-sm">
                  <div>
                    <p className="font-semibold text-[#1C1A17]">
                      {item.quantity} × {item.name}
                    </p>
                    <p className="text-xs text-[#665E53]">
                      {item.customization.portion} · {item.customization.spiceLevel}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums">₹{item.unitPrice * item.quantity}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[#1C1A17]/10 space-y-2 text-sm">
              <div className="flex justify-between text-[#665E53]">
                <span>Subtotal</span>
                <span className="tabular-nums">₹{cartSubtotal}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-800 font-medium">
                  <span>Discount ({appliedCoupon?.coupon.code})</span>
                  <span className="tabular-nums">-₹{discount}</span>
                </div>
              )}
              <div className="flex justify-between text-[#665E53]">
                <span>GST ({settings.taxRatePercent}%)</span>
                <span className="tabular-nums">₹{tax}</span>
              </div>
              <div className="flex justify-between text-[#665E53]">
                <span>Delivery Fee</span>
                <span className="tabular-nums">{deliveryFee === 0 ? 'Free' : `₹${deliveryFee}`}</span>
              </div>
              <div className="pt-3 border-t border-[#1C1A17]/10 flex justify-between text-lg font-bold text-[#1C1A17]">
                <span>Final Amount</span>
                <span className="tabular-nums">₹{finalTotal}</span>
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={processing}
              className="w-full py-3.5 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] text-[#141311] font-semibold text-sm transition-colors cursor-pointer"
            >
              {processing
                ? 'Verifying & Placing Order...'
                : paymentMethod === 'Cash on Delivery'
                ? `Place COD Order · ₹${finalTotal}`
                : `Pay ₹${finalTotal} (Simulated)`}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#665E53]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#9F7825]" />
              Prices, stock, and coupons verified securely on server
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
