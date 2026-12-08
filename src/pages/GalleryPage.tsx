import { useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import { RESTAURANT_IMAGES } from '../data/menu-data';
import { DishImage } from '../components/DishImage';

interface GalleryItem {
  id: string;
  title: string;
  category: 'Culinary' | 'Interior' | 'Chef & Kitchen';
  caption: string;
  src: string;
}

const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-1',
    title: 'Royal Copper Handi Feast',
    category: 'Culinary',
    caption: 'Old Delhi Butter Chicken, saffron Dum Biryani, charred garlic naan, and mint-tamarind chutneys.',
    src: RESTAURANT_IMAGES.heroFeast,
  },
  {
    id: 'gal-2',
    title: 'The Main Dining Room',
    category: 'Interior',
    caption: 'Brushed brass pendant lanterns, carved teak jaali screens, and intimate candlelight seating.',
    src: RESTAURANT_IMAGES.interior,
  },
  {
    id: 'gal-3',
    title: 'Executive Chef Arjun Mehra',
    category: 'Chef & Kitchen',
    caption: 'Plating live-fire tandoori prawns and lamb seekh with saffron threads and micro-cilantro.',
    src: RESTAURANT_IMAGES.chef,
  },
  {
    id: 'gal-4',
    title: 'Nizami Dum Biryani & Curries',
    category: 'Culinary',
    caption: 'Sealed-pot aged Basmati layered with birista shallots, cashews, and cucumber burhani raita.',
    src: RESTAURANT_IMAGES.curryBiryani,
  },
  {
    id: 'gal-5',
    title: 'Tandoor Starters & Mysore Dosa',
    category: 'Culinary',
    caption: 'Crispy Punjabi samosas, charred paneer tikka skewers, and golden ghee-roast masala dosa.',
    src: RESTAURANT_IMAGES.startersDosa,
  },
  {
    id: 'gal-6',
    title: 'Saffron Mithai & Alphonso Lassi',
    category: 'Culinary',
    caption: 'Warm gulab jamun dusted with pistachios alongside chilled mango lassi and spiced kulhad chai.',
    src: RESTAURANT_IMAGES.dessertsDrinks,
  },
];

export function GalleryPage() {
  const [filter, setFilter] = useState<'All' | GalleryItem['category']>('All');
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  const visible = filter === 'All' ? GALLERY_ITEMS : GALLERY_ITEMS.filter((i) => i.category === filter);

  return (
    <div className="bg-[#FAF6EE] min-h-screen">
      <section className="bg-[#141311] text-[#FAF6EE] py-14 border-b border-[#C89B3C]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#E2BA63] mb-2">
            Visual Showcase
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold mb-3">
            Dining Room & Culinary Gallery
          </h1>
          <p className="text-sm sm:text-base text-[#FAF6EE]/75 max-w-2xl">
            Step inside Spice Garden—from our glowing charcoal kitchen and copper handi service to the brass-lit Indiranagar dining room.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-wrap gap-2">
          {(['All', 'Culinary', 'Interior', 'Chef & Kitchen'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === cat
                  ? 'bg-[#141311] text-[#E2BA63]'
                  : 'bg-white border border-[#1C1A17]/12 text-[#1C1A17] hover:bg-[#EFE8D8]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {visible.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightbox(item)}
              className="group text-left bg-white rounded-2xl overflow-hidden border border-[#1C1A17]/10 hover:shadow-xl transition-all cursor-pointer flex flex-col"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#141311]">
                <DishImage
                  src={item.src}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity p-2.5 rounded-full bg-[#141311]/85 text-[#E2BA63]">
                    <ZoomIn className="w-5 h-5" />
                  </span>
                </div>
              </div>
              <div className="p-5">
                <p className="text-xs text-[#9F7825] font-semibold mb-1">{item.category}</p>
                <h2 className="font-display text-xl font-bold text-[#1C1A17]">{item.title}</h2>
                <p className="text-xs text-[#665E53] mt-1.5 leading-relaxed">{item.caption}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs">
          <div className="relative max-w-4xl w-full bg-[#141311] rounded-2xl overflow-hidden border border-[#C89B3C]/30 shadow-2xl">
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Close image preview"
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="aspect-[16/10] w-full bg-black">
              <DishImage src={lightbox.src} alt={lightbox.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-6 text-[#FAF6EE]">
              <p className="text-xs text-[#E2BA63] font-semibold mb-1">{lightbox.category}</p>
              <h3 className="font-display text-2xl font-bold">{lightbox.title}</h3>
              <p className="text-sm text-[#FAF6EE]/75 mt-1">{lightbox.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
