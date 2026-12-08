import { useEffect, useState } from 'react';
import { Star, X, Plus, Minus } from 'lucide-react';
import { EXTRA_TOPPINGS, PORTION_UPCHARGES } from '../data/menu-data';
import { useStore } from '../context/StoreContext';
import type { DishItem, ReviewRecord } from '../types/restaurant';
import { DishImage, VegIndicator } from './DishImage';

interface DishModalProps {
  dish: DishItem | null;
  onClose: () => void;
}

export function DishModal({ dish, onClose }: DishModalProps) {
  const { addToCart, apiFetch, showToast, user, refreshBootstrap } = useStore();
  const [tab, setTab] = useState<'customize' | 'reviews'>('customize');
  const [portion, setPortion] = useState<'Regular' | 'Large' | 'Family Pack'>('Regular');
  const [spiceLevel, setSpiceLevel] = useState<'Mild' | 'Medium' | 'Spicy' | 'Extra Hot'>('Medium');
  const [toppings, setToppings] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [dishReviews, setDishReviews] = useState<ReviewRecord[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!dish) return;
    setTab('customize');
    setPortion('Regular');
    setSpiceLevel(dish.spiceDefault);
    setToppings([]);
    setNotes('');
    setQuantity(1);
    setReviewerName(user?.fullName || '');

    setLoadingReviews(true);
    fetch(`/api/reviews?dishId=${encodeURIComponent(dish.id)}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.reviews)) setDishReviews(data.reviews);
      })
      .catch(() => {})
      .finally(() => setLoadingReviews(false));
  }, [dish, user]);

  if (!dish) return null;

  const toppingsCost = EXTRA_TOPPINGS.filter((t) => toppings.includes(t.label)).reduce((s, t) => s + t.price, 0);
  const unitPrice = dish.price + PORTION_UPCHARGES[portion] + toppingsCost;
  const total = unitPrice * quantity;

  const toggleTopping = (label: string) => {
    setToppings((prev) => (prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]));
  };

  const handleAdd = () => {
    addToCart(
      dish,
      { portion, spiceLevel, toppings, notes: notes.trim() || undefined },
      unitPrice,
      quantity
    );
    onClose();
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          dishId: dish.id,
          customerName: reviewerName,
          rating,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not post review.', 'error');
      } else {
        setDishReviews((prev) => [data.review, ...prev]);
        setComment('');
        showToast('Thank you for reviewing this dish!');
        refreshBootstrap();
      }
    } catch {
      showToast('Network error submitting review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/70 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-2xl bg-[#FAF6EE] text-[#1C1A17] rounded-2xl overflow-hidden shadow-2xl border border-[#C89B3C]/25 max-h-[90vh] flex flex-col">
        {/* Top Hero Image */}
        <div className="relative h-52 sm:h-60 bg-[#141311] shrink-0">
          <DishImage src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141311] via-[#141311]/40 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-4 left-6 right-6 text-[#FAF6EE]">
            <div className="flex items-center gap-2 text-xs text-[#E2BA63] mb-1">
              <VegIndicator isVeg={dish.isVeg} />
              <span>{dish.category}</span>
              <span aria-hidden="true">·</span>
              <span>{dish.prepTime}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-[#E2BA63] text-[#E2BA63]" />
                {dish.rating} ({dish.reviewCount})
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">{dish.name}</h2>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#1C1A17]/10 bg-[#EFE8D8]/60 px-6">
          <button
            type="button"
            onClick={() => setTab('customize')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'customize'
                ? 'border-[#C89B3C] text-[#1C1A17]'
                : 'border-transparent text-[#665E53] hover:text-[#1C1A17]'
            }`}
          >
            Customize Dish
          </button>
          <button
            type="button"
            onClick={() => setTab('reviews')}
            className={`py-3 px-4 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'reviews'
                ? 'border-[#C89B3C] text-[#1C1A17]'
                : 'border-transparent text-[#665E53] hover:text-[#1C1A17]'
            }`}
          >
            Reviews ({dishReviews.length})
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {tab === 'customize' ? (
            <>
              <p className="text-sm text-[#665E53] leading-relaxed">{dish.description}</p>

              {/* Portion Size */}
              <div>
                <h3 className="text-sm font-semibold text-[#1C1A17] mb-2.5">Portion Size</h3>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['Regular', 'Large', 'Family Pack'] as const).map((opt) => {
                    const extra = PORTION_UPCHARGES[opt];
                    const selected = portion === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setPortion(opt)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#C89B3C] bg-[#141311] text-[#FAF6EE]'
                            : 'border-[#1C1A17]/15 bg-white hover:border-[#C89B3C]/60'
                        }`}
                      >
                        <div className="text-xs font-semibold">{opt}</div>
                        <div className={`text-xs mt-0.5 tabular-nums ${selected ? 'text-[#E2BA63]' : 'text-[#665E53]'}`}>
                          {extra === 0 ? 'Base Price' : `+₹${extra}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Spice Level */}
              <div>
                <h3 className="text-sm font-semibold text-[#1C1A17] mb-2.5">Spice Preference</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['Mild', 'Medium', 'Spicy', 'Extra Hot'] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setSpiceLevel(level)}
                      className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        spiceLevel === level
                          ? 'border-[#C89B3C] bg-[#C89B3C] text-[#141311] font-semibold'
                          : 'border-[#1C1A17]/15 bg-white text-[#1C1A17] hover:border-[#C89B3C]/60'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              {/* Extra Toppings */}
              <div>
                <h3 className="text-sm font-semibold text-[#1C1A17] mb-2.5">Optional Accompaniments & Toppings</h3>
                <div className="space-y-2">
                  {EXTRA_TOPPINGS.map((t) => {
                    const checked = toppings.includes(t.label);
                    return (
                      <label
                        key={t.id}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                          checked ? 'border-[#C89B3C] bg-[#EFE8D8]/60' : 'border-[#1C1A17]/12 bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleTopping(t.label)}
                            className="accent-[#C89B3C] w-4 h-4"
                          />
                          <span className="text-sm text-[#1C1A17]">{t.label}</span>
                        </div>
                        <span className="text-xs font-semibold tabular-nums text-[#665E53]">+₹{t.price}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Special Cooking Notes */}
              <div>
                <label className="block text-sm font-semibold text-[#1C1A17] mb-2">
                  Kitchen Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={140}
                  placeholder="e.g. Less oil, no raw onions, extra crispy..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#1C1A17]/20 bg-white text-sm focus:outline-none focus:border-[#C89B3C]"
                />
              </div>
            </>
          ) : (
            <div className="space-y-6">
              <form onSubmit={handleSubmitReview} className="p-4 rounded-xl bg-white border border-[#1C1A17]/10 space-y-3">
                <h3 className="text-sm font-semibold text-[#1C1A17]">Rate & Review {dish.name}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="Your Name"
                    className="px-3 py-2 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                  />
                  <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#1C1A17]/20 bg-[#FAF6EE]">
                    <span className="text-xs text-[#665E53] mr-1">Rating:</span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="cursor-pointer"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= rating ? 'fill-[#C89B3C] text-[#C89B3C]' : 'text-[#665E53]/40'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  required
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share how this dish tasted..."
                  className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20 text-sm focus:outline-none focus:border-[#C89B3C]"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="px-4 py-2 rounded-lg bg-[#141311] text-[#E2BA63] text-xs font-semibold hover:bg-[#26231F] cursor-pointer"
                >
                  {submittingReview ? 'Submitting...' : 'Post Review'}
                </button>
              </form>

              {loadingReviews ? (
                <p className="text-sm text-[#665E53]">Loading customer reviews...</p>
              ) : dishReviews.length === 0 ? (
                <p className="text-sm text-[#665E53]">
                  No dish-specific reviews yet. Be the first guest to review {dish.name}.
                </p>
              ) : (
                <div className="space-y-3">
                  {dishReviews.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-xl bg-white border border-[#1C1A17]/10">
                      <div className="flex items-center justify-between text-xs text-[#665E53] mb-1.5">
                        <span className="font-semibold text-[#1C1A17]">{rev.customerName}</span>
                        <span className="inline-flex items-center gap-1 text-[#9F7825] font-semibold">
                          <Star className="w-3.5 h-3.5 fill-[#C89B3C] text-[#C89B3C]" />
                          {rev.rating}.0
                        </span>
                      </div>
                      <p className="text-sm text-[#1C1A17]/85">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Action Bar */}
        {tab === 'customize' && (
          <div className="p-5 bg-white border-t border-[#1C1A17]/10 flex items-center justify-between gap-4">
            <div className="inline-flex items-center border border-[#1C1A17]/20 rounded-lg bg-[#FAF6EE]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2.5 hover:bg-[#EFE8D8] rounded-l-lg cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 text-sm font-semibold tabular-nums">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(dish.stock, q + 1))}
                className="p-2.5 hover:bg-[#EFE8D8] rounded-r-lg cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!dish.available || dish.stock <= 0}
              onClick={handleAdd}
              className="flex-1 py-3 px-6 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] disabled:opacity-50 text-[#141311] font-semibold text-sm transition-colors cursor-pointer"
            >
              {!dish.available || dish.stock <= 0
                ? 'Currently Sold Out'
                : `Add to Cart · ₹${total}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
