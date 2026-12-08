import { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { DishImage, VegIndicator } from './DishImage';

export function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    coupons,
    settings,
    navigate,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [applying, setApplying] = useState(false);

  if (!cartOpen) return null;

  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const discountedSubtotal = Math.max(0, cartSubtotal - discount);
  const tax = Math.round((discountedSubtotal * settings.taxRatePercent) / 100);
  const deliveryFee =
    cartSubtotal === 0 || cartSubtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryFee;
  const total = discountedSubtotal + tax + deliveryFee;
  const belowMinimum = cartSubtotal > 0 && cartSubtotal < settings.minOrderAmount;

  const handleApplyCoupon = async (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim();
    if (!code) return;
    setCouponError('');
    setApplying(true);
    const result = await applyCoupon(code);
    setApplying(false);
    if (!result.ok) {
      setCouponError(result.error || 'Invalid coupon.');
    } else {
      setCouponInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />

      <aside
        className="relative z-10 w-full max-w-md bg-[#FAF6EE] text-[#1C1A17] h-full flex flex-col shadow-2xl border-l border-[#1C1A17]/10"
        aria-label="Shopping Cart"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#141311] text-[#FAF6EE] flex items-center justify-between border-b border-[#C89B3C]/20">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#E2BA63]" />
            <h2 className="font-display text-xl font-bold">Your Order ({cartCount})</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
            className="p-2 rounded-lg text-[#FAF6EE]/70 hover:text-[#FAF6EE] hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-[#EFE8D8] flex items-center justify-center mb-4 text-[#9F7825]">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="font-display text-2xl font-bold text-[#1C1A17] mb-2">
                Your basket is empty
              </h3>
              <p className="text-sm text-[#665E53] max-w-xs mb-6">
                Explore our 46 handcrafted Indian specialities, biryanis, tandoor starters, and warm desserts.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/menu');
                }}
                className="px-6 py-2.5 rounded-lg bg-[#141311] text-[#E2BA63] text-sm font-semibold hover:bg-[#26231F] transition-colors cursor-pointer"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            <>
              {cartSubtotal < settings.freeDeliveryThreshold && (
                <div className="p-3 rounded-lg bg-[#EFE8D8] border border-[#C89B3C]/30 text-xs text-[#1C1A17]">
                  Add <span className="font-semibold tabular-nums">₹{settings.freeDeliveryThreshold - cartSubtotal}</span> more for{' '}
                  <span className="font-semibold text-[#9F7825]">Free Delivery</span>.
                </div>
              )}

              <div className="divide-y divide-[#1C1A17]/10">
                {cart.map((item) => (
                  <div key={item.cartItemId} className="py-4 flex gap-3.5">
                    <div className="w-18 h-18 rounded-lg overflow-hidden shrink-0 bg-[#141311]">
                      <DishImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <VegIndicator isVeg={item.isVeg} />
                          <h3 className="text-sm font-semibold text-[#1C1A17] truncate">{item.name}</h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.cartItemId)}
                          aria-label={`Remove ${item.name}`}
                          className="text-[#665E53] hover:text-red-700 p-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <p className="text-xs text-[#665E53] mt-1">
                        {item.customization.portion} · {item.customization.spiceLevel} Spice
                        {item.customization.toppings.length > 0 && ` · +${item.customization.toppings.length} topping(s)`}
                      </p>
                      {item.customization.notes && (
                        <p className="text-xs text-[#665E53] italic mt-0.5 truncate">
                          Note: {item.customization.notes}
                        </p>
                      )}

                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#1C1A17]/20 rounded-lg bg-white">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.cartItemId, -1)}
                            aria-label="Decrease quantity"
                            className="p-1.5 hover:bg-[#EFE8D8] rounded-l-lg cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-xs font-semibold tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.cartItemId, 1)}
                            aria-label="Increase quantity"
                            className="p-1.5 hover:bg-[#EFE8D8] rounded-r-lg cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold tabular-nums">
                          ₹{item.unitPrice * item.quantity}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Box */}
              <div className="pt-4 border-t border-[#1C1A17]/10 space-y-2.5">
                <label className="block text-xs font-semibold text-[#1C1A17]">
                  Apply Discount Coupon
                </label>
                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-950/10 border border-emerald-700/30 text-xs">
                    <div className="flex items-center gap-2">
                      <Tag className="w-4 h-4 text-emerald-800" />
                      <span>
                        <strong className="font-mono">{appliedCoupon.coupon.code}</strong> applied (-₹{discount})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-red-700 font-semibold hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Enter code (e.g. SPICE15)"
                        className="flex-1 px-3 py-2 text-xs rounded-lg border border-[#1C1A17]/20 bg-white focus:outline-none focus:border-[#C89B3C] font-mono uppercase"
                      />
                      <button
                        type="button"
                        disabled={applying}
                        onClick={() => handleApplyCoupon()}
                        className="px-4 py-2 rounded-lg bg-[#141311] text-[#E2BA63] text-xs font-semibold hover:bg-[#26231F] disabled:opacity-50 cursor-pointer"
                      >
                        {applying ? '...' : 'Apply'}
                      </button>
                    </div>
                    {couponError && <p className="text-xs text-red-700">{couponError}</p>}
                    {coupons.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {coupons.slice(0, 3).map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => handleApplyCoupon(c.code)}
                            className="text-[11px] font-mono px-2.5 py-1 rounded border border-[#C89B3C]/40 bg-white hover:bg-[#EFE8D8] text-[#1C1A17] cursor-pointer"
                          >
                            {c.code}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* Summary Footer */}
        {cart.length > 0 && (
          <div className="p-6 bg-white border-t border-[#1C1A17]/10 space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#665E53]">
                <span>Item Subtotal</span>
                <span className="tabular-nums">₹{cartSubtotal}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-800 font-medium">
                  <span>Coupon Discount</span>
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
              <div className="pt-2 border-t border-[#1C1A17]/10 flex justify-between text-base font-bold text-[#1C1A17]">
                <span>Total Payable</span>
                <span className="tabular-nums">₹{total}</span>
              </div>
            </div>

            {belowMinimum && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Minimum order amount is ₹{settings.minOrderAmount}. Add ₹{settings.minOrderAmount - cartSubtotal} more to checkout.
              </p>
            )}

            <button
              type="button"
              disabled={belowMinimum}
              onClick={() => {
                setCartOpen(false);
                navigate('/checkout');
              }}
              className="w-full py-3 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] disabled:opacity-50 disabled:cursor-not-allowed text-[#141311] font-semibold text-sm transition-colors cursor-pointer"
            >
              Proceed to Checkout · ₹{total}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
