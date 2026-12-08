import { Award, ChefHat, Leaf, ShieldCheck } from 'lucide-react';
import { RESTAURANT_IMAGES } from '../data/menu-data';
import { useStore } from '../context/StoreContext';
import { DishImage } from '../components/DishImage';

export function AboutPage() {
  const { navigate } = useStore();

  return (
    <div className="bg-[#FAF6EE]">
      {/* Header */}
      <section className="bg-[#141311] text-[#FAF6EE] py-16 border-b border-[#C89B3C]/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#E2BA63] mb-3">
            Our Heritage
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold max-w-2xl mb-4">
            A Culinary Journey Across India’s Royal Kitchens
          </h1>
          <p className="text-base text-[#FAF6EE]/75 max-w-2xl leading-relaxed">
            Founded in Bengaluru in 2014, Spice Garden was born from a simple conviction: regional Indian cuisine deserves slow-cooked patience, heirloom whole spices, and warm hospitality.
          </p>
        </div>
      </section>

      {/* Story & Interior */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
          <div className="flex flex-col justify-center space-y-5">
            <h2 className="font-display text-3xl font-bold text-[#1C1A17]">
              From Old Delhi’s Tandoor Alleys to Bengaluru’s Table
            </h2>
            <p className="text-sm sm:text-base text-[#665E53] leading-relaxed">
              Our founders spent two years travelling from Lucknow and Old Delhi to Madurai and Kochi—documenting heirloom family spice blends, clay-pot dum techniques, and fermented dosa batters before opening our Indiranagar flagship dining room.
            </p>
            <p className="text-sm sm:text-base text-[#665E53] leading-relaxed">
              Today, our kitchen prepares 46 curated dishes across eight Indian and Indo-Chinese traditions—each cooked to order with A2 cow ghee, stone-ground masalas, and hand-picked produce delivered before dawn.
            </p>
            <div className="grid grid-cols-2 gap-6 pt-4 border-t border-[#1C1A17]/10">
              <div>
                <h3 className="font-display text-xl font-bold text-[#9F7825] mb-1">Our Mission</h3>
                <p className="text-xs text-[#665E53] leading-relaxed">
                  To honour authentic regional Indian recipes without shortcuts, artificial colours, or pre-cooked bases.
                </p>
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-[#9F7825] mb-1">Our Vision</h3>
                <p className="text-xs text-[#665E53] leading-relaxed">
                  To be India’s most trusted dining room and online kitchen for unforgettable celebrations and everyday meals alike.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden bg-[#141311] min-h-[340px]">
            <DishImage
              src={RESTAURANT_IMAGES.interior}
              alt="Spice Garden dining hall interior"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Chef Introduction */}
      <section className="bg-[#EFE8D8] py-16 border-y border-[#1C1A17]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
          <div className="rounded-2xl overflow-hidden bg-[#141311] min-h-[360px]">
            <DishImage
              src={RESTAURANT_IMAGES.chef}
              alt="Executive Chef Arjun Mehra plating tandoori dishes"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-center space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#9F7825]">
              <ChefHat className="w-4 h-4" />
              <span>Executive Chef</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1C1A17]">
              Chef Arjun Mehra
            </h2>
            <p className="text-sm sm:text-base text-[#665E53] leading-relaxed">
              With 19 years leading luxury hotel kitchens in New Delhi, Hyderabad, and Mumbai, Chef Arjun oversees every spice roast, biryani handi seal, and tandoor marinade at Spice Garden.
            </p>
            <p className="text-sm sm:text-base text-[#665E53] leading-relaxed">
              His signature approach balances robust smoky flavours with delicate aromatics—whether a 24-hour black urad Dal Makhani or a coconut-milk Malabar Prawn Moilee.
            </p>
            <div>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="px-6 py-3 rounded-lg bg-[#141311] text-[#E2BA63] text-sm font-semibold hover:bg-[#26231F] cursor-pointer"
              >
                Taste Chef’s Menu
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Ingredients & Quality */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#9F7825] mb-2">
            Ingredient Provenance
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#1C1A17]">
            Fresh Ingredients & Uncompromising Quality
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          <div className="p-6 rounded-2xl bg-white border border-[#1C1A17]/8 space-y-3">
            <Leaf className="w-6 h-6 text-[#9F7825]" />
            <h3 className="font-display text-xl font-bold text-[#1C1A17]">Single-Estate Spices</h3>
            <p className="text-sm text-[#665E53] leading-relaxed">
              Pampore saffron, Idukki green cardamom, Guntur chilies, and Tellicherry pepper roasted weekly in small batches.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-white border border-[#1C1A17]/8 space-y-3">
            <ShieldCheck className="w-6 h-6 text-[#9F7825]" />
            <h3 className="font-display text-xl font-bold text-[#1C1A17]">FSSAI Hygiene Grade A+</h3>
            <p className="text-sm text-[#665E53] leading-relaxed">
              Dedicated vegetarian and non-vegetarian cutting boards, cold-chain seafood storage, and filtered RO water cooking.
            </p>
          </div>
          <div className="p-6 rounded-2xl bg-white border border-[#1C1A17]/8 space-y-3">
            <Award className="w-6 h-6 text-[#9F7825]" />
            <h3 className="font-display text-xl font-bold text-[#1C1A17]">House-Churned Dairy</h3>
            <p className="text-sm text-[#665E53] leading-relaxed">
              Fresh paneer pressed each morning, cultured white butter for makhani, and thick curd for lassis and marinades.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
