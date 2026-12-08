import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import type { DishItem } from '../types/restaurant';
import { DishImage, VegIndicator } from '../components/DishImage';

interface MenuPageProps {
  onSelectDish: (dish: DishItem) => void;
}

export function MenuPage({ onSelectDish }: MenuPageProps) {
  const { dishes, categories, addToCart, settings } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'nonveg'>('all');
  const [priceFilter, setPriceFilter] = useState<'all' | 'under200' | '200to350' | 'above350'>('all');
  const [sortBy, setSortBy] = useState<'popular' | 'priceAsc' | 'priceDesc' | 'rating'>('popular');

  const activeCategoryNames = useMemo(
    () => categories.filter((c) => c.active).map((c) => c.name),
    [categories]
  );

  const filteredDishes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dishes
      .filter((d) => {
        if (selectedCategory !== 'All' && d.category !== selectedCategory) return false;
        if (selectedCategory === 'All' && activeCategoryNames.length > 0 && !activeCategoryNames.includes(d.category)) {
          return false;
        }
        if (dietFilter === 'veg' && !d.isVeg) return false;
        if (dietFilter === 'nonveg' && d.isVeg) return false;
        if (priceFilter === 'under200' && d.price >= 200) return false;
        if (priceFilter === '200to350' && (d.price < 200 || d.price > 350)) return false;
        if (priceFilter === 'above350' && d.price <= 350) return false;
        if (
          q &&
          !d.name.toLowerCase().includes(q) &&
          !d.description.toLowerCase().includes(q) &&
          !d.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'priceAsc') return a.price - b.price;
        if (sortBy === 'priceDesc') return b.price - a.price;
        if (sortBy === 'rating') return b.rating - a.rating;
        return b.popularity - a.popularity;
      });
  }, [dishes, selectedCategory, activeCategoryNames, dietFilter, priceFilter, searchQuery, sortBy]);

  return (
    <div className="bg-[#FAF6EE] min-h-screen">
      {/* Header Banner */}
      <section className="bg-[#141311] text-[#FAF6EE] py-12 border-b border-[#C89B3C]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#E2BA63] mb-2">
              Curated Kitchen Selection
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold">
              Our Complete Menu ({dishes.length} Dishes)
            </h1>
          </div>
          <p className="text-sm text-[#FAF6EE]/75 max-w-md">
            Customize portion sizes, spice heat, and extra toppings on any dish. Min order ₹{settings.minOrderAmount} · Free delivery above ₹{settings.freeDeliveryThreshold}.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#141311] text-[#E2BA63]'
                : 'bg-white border border-[#1C1A17]/12 text-[#1C1A17] hover:bg-[#EFE8D8]'
            }`}
          >
            All Categories ({dishes.length})
          </button>
          {categories
            .filter((c) => c.active)
            .map((cat) => {
              const count = dishes.filter((d) => d.category === cat.name).length;
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#141311] text-[#E2BA63]'
                      : 'bg-white border border-[#1C1A17]/12 text-[#1C1A17] hover:bg-[#EFE8D8]'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
        </div>

        {/* Search & Filters Bar */}
        <div className="p-4 rounded-2xl bg-white border border-[#1C1A17]/10 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#665E53] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search biryani, dosa, paneer, naan..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#1C1A17]/15 bg-[#FAF6EE] text-sm focus:outline-none focus:border-[#C89B3C]"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-1 p-1 bg-[#FAF6EE] rounded-lg border border-[#1C1A17]/10">
            {([
              { id: 'all', label: 'All' },
              { id: 'veg', label: 'Veg' },
              { id: 'nonveg', label: 'Non-Veg' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDietFilter(opt.id)}
                className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  dietFilter === opt.id
                    ? 'bg-[#141311] text-[#E2BA63]'
                    : 'text-[#665E53] hover:text-[#1C1A17]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by price"
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value as typeof priceFilter)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#1C1A17]/15 bg-[#FAF6EE] text-xs font-medium text-[#1C1A17] focus:outline-none focus:border-[#C89B3C]"
            >
              <option value="all">All Prices</option>
              <option value="under200">Under ₹200</option>
              <option value="200to350">₹200 – ₹350</option>
              <option value="above350">Above ₹350</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#665E53] shrink-0 hidden sm:block" />
            <select
              aria-label="Sort dishes"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#1C1A17]/15 bg-[#FAF6EE] text-xs font-medium text-[#1C1A17] focus:outline-none focus:border-[#C89B3C]"
            >
              <option value="popular">Most Popular</option>
              <option value="priceAsc">Price: Low to High</option>
              <option value="priceDesc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between text-xs text-[#665E53]">
          <span>
            Showing <strong className="text-[#1C1A17] tabular-nums">{filteredDishes.length}</strong> dish(es)
            {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
          </span>
          {(selectedCategory !== 'All' || searchQuery || dietFilter !== 'all' || priceFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
                setDietFilter('all');
                setPriceFilter('all');
              }}
              className="text-[#9F7825] font-semibold hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Dish Grid */}
        {filteredDishes.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-[#1C1A17]/10">
            <h3 className="font-display text-2xl font-bold text-[#1C1A17] mb-2">
              No dishes match your filters
            </h3>
            <p className="text-sm text-[#665E53] mb-5">
              Try clearing your search term or selecting another price range.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
                setDietFilter('all');
                setPriceFilter('all');
              }}
              className="px-5 py-2.5 rounded-lg bg-[#141311] text-[#E2BA63] text-xs font-semibold cursor-pointer"
            >
              Show All Dishes
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredDishes.map((dish) => {
              const outOfStock = !dish.available || dish.stock <= 0;
              const lowStock = dish.available && dish.stock > 0 && dish.stock <= settings.lowStockThreshold;
              return (
                <article
                  key={dish.id}
                  className={`group bg-white rounded-2xl overflow-hidden border border-[#1C1A17]/8 hover:shadow-lg transition-all duration-200 flex flex-col ${
                    outOfStock ? 'opacity-75' : ''
                  }`}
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
                    <div className="flex items-center justify-between gap-2 text-xs text-[#665E53] mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <VegIndicator isVeg={dish.isVeg} />
                        <span className="truncate">{dish.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{dish.prepTime}</span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[#9F7825] font-semibold shrink-0">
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

                    <div className="mt-2 text-xs">
                      {outOfStock ? (
                        <span className="text-red-700 font-semibold">Sold Out</span>
                      ) : lowStock ? (
                        <span className="text-amber-700 font-medium">
                          Only {dish.stock} left today
                        </span>
                      ) : (
                        <span className="text-[#665E53]">
                          Default Spice: {dish.spiceDefault}
                        </span>
                      )}
                    </div>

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
                          disabled={outOfStock}
                          onClick={() =>
                            addToCart(
                              dish,
                              { portion: 'Regular', spiceLevel: dish.spiceDefault, toppings: [] },
                              dish.price,
                              1
                            )
                          }
                          className="px-4 py-2 rounded-lg bg-[#141311] hover:bg-[#2B2722] disabled:opacity-40 text-[#E2BA63] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          {outOfStock ? 'Unavailable' : 'Add to Cart'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
