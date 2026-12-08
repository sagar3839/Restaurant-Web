import { useState } from 'react';
import { ArrowRight, Award, Clock, Flame, ShieldCheck, Star, Truck, Copy, Check } from 'lucide-react';
import { RESTAURANT_IMAGES } from '../data/menu-data';
import { useStore } from '../context/StoreContext';
import type { DishItem } from '../types/restaurant';
import { DishImage, VegIndicator } from '../components/DishImage';

interface HomePageProps {
  onSelectDish: (dish: DishItem) => void;
}

export function HomePage({ onSelectDish }: HomePageProps) {
  const { navigate, dishes, coupons, reviews, settings, addToCart, showToast } = useStore();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const popularDishes = dishes.filter((d) => d.available).slice(0, 6);

  const handleCopyCoupon = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    showToast(`Copied coupon code ${code}`);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="bg-[#FAF6EE]">
      {/* 1. Hero Section */}
      <section className="relative min-h-[600px] lg:min-h-[660px] flex items-center bg-[#141311] overflow-hidden">
        <img
          src={RESTAURANT_IMAGES.heroFeast}
          alt="Spice Garden authentic Indian feast in hammered copper vessels"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#141311]/95 via-[#141311]/75 to-[#141311]/30" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#E2BA63] mb-4">
              {settings.restaurantName} · Indiranagar, Bengaluru
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#FAF6EE] leading-[1.08] text-balance mb-6">
              Authentic Indian Flavours, Made with Love.
            </h1>
            <p className="text-base sm:text-lg text-[#FAF6EE]/85 leading-relaxed mb-8 max-w-xl">
              {settings.tagline} From 24-hour simmered Dal Makhani and saffron Hyderabadi Dum Biryani to charcoal-fired tandoori kebabs, crafted fresh to order.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] text-[#141311] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Explore Menu
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/reservations')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg border border-[#FAF6EE]/30 hover:border-[#E2BA63] text-[#FAF6EE] hover:text-[#E2BA63] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Reserve a Table
              </button>
            </div>

            <div className="mt-10 pt-6 border-t border-white/15 flex flex-wrap gap-x-8 gap-y-2 text-xs text-[#FAF6EE]/75">
              <span>Open Daily · {settings.openingHoursWeekday}</span>
              <span>Free Delivery Above ₹{settings.freeDeliveryThreshold}</span>
              <span>46 Handcrafted Dishes</span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Popular Dishes Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9F7825] mb-2">
              Guest Favourites
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1C1A17]">
              Signature Popular Dishes
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#1C1A17] hover:text-[#9F7825] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            View All 46 Dishes
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {popularDishes.map((dish) => (
            <article
              key={dish.id}
              className="group bg-white rounded-2xl overflow-hidden border border-[#1C1A17]/8 hover:shadow-lg transition-all duration-200 flex flex-col"
            >
              <button
                type="button"
                onClick={() => onSelectDish(dish)}
                className="relative aspect-[4/3] w-full overflow-hidden bg-[#141311] cursor-pointer text-left"
              >
                <DishImage
                  src={dish.image}
                  alt={dish.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </button>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center gap-2 text-xs text-[#665E53] mb-1.5">
                  <VegIndicator isVeg={dish.isVeg} />
                  <span>{dish.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#9F7825] font-semibold">
                    <Star className="w-3.5 h-3.5 fill-[#C89B3C] text-[#C89B3C]" />
                    {dish.rating}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectDish(dish)}
                  className="text-left font-display text-xl font-bold text-[#1C1A17] hover:text-[#9F7825] transition-colors cursor-pointer"
                >
                  {dish.name}
                </button>

                <p className="text-sm text-[#665E53] mt-1.5 line-clamp-2 flex-1">
                  {dish.description}
                </p>

                <div className="mt-4 pt-4 border-t border-[#1C1A17]/8 flex items-center justify-between gap-3">
                  <span className="text-base font-bold text-[#1C1A17] tabular-nums">
                    ₹{dish.price}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectDish(dish)}
                      className="px-3 py-2 rounded-lg border border-[#1C1A17]/15 text-xs font-semibold text-[#1C1A17] hover:bg-[#EFE8D8] transition-colors cursor-pointer"
                    >
                      Customize
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        addToCart(
                          dish,
                          { portion: 'Regular', spiceLevel: dish.spiceDefault, toppings: [] },
                          dish.price,
                          1
                        )
                      }
                      className="px-4 py-2 rounded-lg bg-[#141311] hover:bg-[#2B2722] text-[#E2BA63] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 3. Special Offers & Coupons */}
      {coupons.length > 0 && (
        <section className="bg-[#141311] text-[#FAF6EE] py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#E2BA63] mb-2">
                  Seasonal Privileges
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold">
                  Special Offers & Dining Discounts
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="text-sm font-semibold text-[#E2BA63] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Order Now & Save
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {coupons.slice(0, 3).map((coupon) => (
                <div
                  key={coupon.id}
                  className="p-6 rounded-2xl bg-[#1F1D1A] border border-[#C89B3C]/30 flex flex-col justify-between"
                >
                  <div>
                    <h3 className="font-display text-2xl font-bold text-[#E2BA63] mb-2">
                      {coupon.title}
                    </h3>
                    <p className="text-sm text-[#FAF6EE]/80 mb-5">{coupon.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-white/10">
                    <span className="font-mono text-sm font-semibold tracking-wider text-[#FAF6EE]">
                      {coupon.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCoupon(coupon.code)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C89B3C]/15 hover:bg-[#C89B3C]/25 text-[#E2BA63] text-xs font-semibold cursor-pointer"
                    >
                      {copiedCode === coupon.code ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy Code
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. About & Why Choose Us */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
          <div className="rounded-2xl overflow-hidden bg-[#141311] min-h-[340px]">
            <DishImage
              src={RESTAURANT_IMAGES.interior}
              alt="Spice Garden luxury Indian restaurant dining room"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9F7825] mb-2">
              The Spice Garden Standard
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1C1A17] mb-4">
              Why Guests Return to Our Table
            </h2>
            <p className="text-base text-[#665E53] leading-relaxed mb-8">
              Every morning begins in our spice room—roasting whole Malabar peppercorns, Pampore saffron, and Guntur chilies before they touch our copper pots and live charcoal tandoor.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
              <div className="space-y-1.5">
                <Flame className="w-5 h-5 text-[#9F7825]" />
                <h3 className="text-sm font-bold text-[#1C1A17]">Live Charcoal Tandoor</h3>
                <p className="text-xs text-[#665E53] leading-relaxed">
                  Hand-kneaded naans and smoky kebabs baked fresh in glowing clay ovens.
                </p>
              </div>
              <div className="space-y-1.5">
                <Award className="w-5 h-5 text-[#9F7825]" />
                <h3 className="text-sm font-bold text-[#1C1A17]">Single-Origin Spices</h3>
                <p className="text-xs text-[#665E53] leading-relaxed">
                  Zero artificial food colours or pre-mixed curry bases—100% pure whole spices.
                </p>
              </div>
              <div className="space-y-1.5">
                <Truck className="w-5 h-5 text-[#9F7825]" />
                <h3 className="text-sm font-bold text-[#1C1A17]">Thermal-Sealed Delivery</h3>
                <p className="text-xs text-[#665E53] leading-relaxed">
                  Free delivery above ₹{settings.freeDeliveryThreshold}; ₹{settings.deliveryFee} flat otherwise.
                </p>
              </div>
              <div className="space-y-1.5">
                <ShieldCheck className="w-5 h-5 text-[#9F7825]" />
                <h3 className="text-sm font-bold text-[#1C1A17]">Hygienic Open Kitchen</h3>
                <p className="text-xs text-[#665E53] leading-relaxed">
                  Separate vegetarian and non-vegetarian prep stations for complete peace of mind.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="px-5 py-2.5 rounded-lg bg-[#141311] text-[#E2BA63] text-sm font-semibold hover:bg-[#26231F] cursor-pointer"
              >
                Read Our Story
              </button>
              <button
                type="button"
                onClick={() => navigate('/track')}
                className="px-5 py-2.5 rounded-lg border border-[#1C1A17]/20 text-[#1C1A17] text-sm font-semibold hover:bg-[#EFE8D8] cursor-pointer"
              >
                Track Existing Order
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Customer Reviews & Opening Hours */}
      <section className="bg-[#EFE8D8] py-16 border-t border-[#1C1A17]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
            <div className="lg:col-span-2">
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9F7825] mb-2">
                Verified Guest Voices
              </p>
              <h2 className="font-display text-3xl font-bold text-[#1C1A17] mb-6">
                What Our Guests Say
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {reviews.slice(0, 4).map((rev) => (
                  <div key={rev.id} className="p-5 rounded-2xl bg-white border border-[#1C1A17]/8">
                    <div className="flex items-center justify-between text-xs text-[#665E53] mb-2">
                      <span className="font-semibold text-[#1C1A17]">{rev.customerName}</span>
                      <span className="inline-flex items-center gap-1 text-[#9F7825] font-semibold">
                        <Star className="w-3.5 h-3.5 fill-[#C89B3C] text-[#C89B3C]" />
                        {rev.rating}.0
                      </span>
                    </div>
                    {rev.dishName && (
                      <p className="text-xs text-[#9F7825] font-medium mb-1.5">{rev.dishName}</p>
                    )}
                    <p className="text-sm text-[#665E53] leading-relaxed">“{rev.comment}”</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Opening Hours & Delivery Info Box */}
            <div className="p-7 rounded-2xl bg-[#141311] text-[#FAF6EE] border border-[#C89B3C]/30 space-y-5">
              <div className="flex items-center gap-2.5 text-[#E2BA63]">
                <Clock className="w-5 h-5" />
                <h3 className="font-display text-2xl font-bold">Hours & Delivery</h3>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between pb-2.5 border-b border-white/10">
                  <span className="text-[#FAF6EE]/70">Monday – Friday</span>
                  <span className="font-medium tabular-nums">{settings.openingHoursWeekday}</span>
                </div>
                <div className="flex justify-between pb-2.5 border-b border-white/10">
                  <span className="text-[#FAF6EE]/70">Saturday – Sunday</span>
                  <span className="font-medium tabular-nums">{settings.openingHoursWeekend}</span>
                </div>
                <div className="flex justify-between pb-2.5 border-b border-white/10">
                  <span className="text-[#FAF6EE]/70">Minimum Order</span>
                  <span className="font-medium tabular-nums">₹{settings.minOrderAmount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#FAF6EE]/70">Delivery Charge</span>
                  <span className="font-medium tabular-nums">
                    ₹{settings.deliveryFee} (Free &ge; ₹{settings.freeDeliveryThreshold})
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/reservations')}
                className="w-full py-3 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] text-[#141311] text-sm font-semibold transition-colors cursor-pointer"
              >
                Book Dining Table
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
