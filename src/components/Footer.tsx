import { Mail, MapPin, Phone, Clock } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Footer() {
  const { navigate, settings } = useStore();

  return (
    <footer className="bg-[#141311] text-[#FAF6EE]/80 border-t border-[#C89B3C]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#E2BA63] mb-3">
            {settings.restaurantName}
          </h2>
          <p className="text-sm leading-relaxed text-[#FAF6EE]/70 mb-4">
            {settings.tagline} Crafted daily with freshly stone-ground spices, slow-simmered gravies, and charcoal tandoor mastery.
          </p>
          <p className="text-xs text-[#FAF6EE]/50">
            Min. Order ₹{settings.minOrderAmount} · Free delivery above ₹{settings.freeDeliveryThreshold}
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold tracking-wide text-[#FAF6EE] mb-4">Explore</h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <button type="button" onClick={() => navigate('/menu')} className="hover:text-[#E2BA63] transition-colors cursor-pointer">
                Full 46-Dish Menu
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/reservations')} className="hover:text-[#E2BA63] transition-colors cursor-pointer">
                Reserve a Table
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/track')} className="hover:text-[#E2BA63] transition-colors cursor-pointer">
                Track Live Order
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/about')} className="hover:text-[#E2BA63] transition-colors cursor-pointer">
                Our Story & Chef
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/gallery')} className="hover:text-[#E2BA63] transition-colors cursor-pointer">
                Dining Gallery
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold tracking-wide text-[#FAF6EE] mb-4">Opening Hours</h3>
          <ul className="space-y-2.5 text-sm text-[#FAF6EE]/70">
            <li className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#C89B3C] mt-0.5 shrink-0" />
              <div>
                <p className="text-[#FAF6EE]">Mon – Fri</p>
                <p>{settings.openingHoursWeekday}</p>
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#C89B3C] mt-0.5 shrink-0" />
              <div>
                <p className="text-[#FAF6EE]">Sat – Sun & Holidays</p>
                <p>{settings.openingHoursWeekend}</p>
              </div>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold tracking-wide text-[#FAF6EE] mb-4">Contact</h3>
          <ul className="space-y-2.5 text-sm text-[#FAF6EE]/70">
            <li className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#C89B3C] mt-0.5 shrink-0" />
              <span>{settings.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#C89B3C] shrink-0" />
              <span>{settings.phone}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#C89B3C] shrink-0" />
              <span>{settings.email}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF6EE]/55">
          <p>© {new Date().getFullYear()} {settings.restaurantName}. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => navigate('/contact')} className="hover:text-[#E2BA63] cursor-pointer">
              Contact Us
            </button>
            <button type="button" onClick={() => navigate('/login')} className="hover:text-[#E2BA63] cursor-pointer">
              Customer Portal
            </button>
            <button type="button" onClick={() => navigate('/admin/login')} className="hover:text-[#E2BA63] cursor-pointer">
              Owner Admin Login
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
