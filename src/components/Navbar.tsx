import { useState } from 'react';
import { Menu, ShoppingBag, User, X } from 'lucide-react';
import { useStore, type AppRoute } from '../context/StoreContext';

const NAV_LINKS: { label: string; to: AppRoute }[] = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Menu', to: '/menu' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Reservations', to: '/reservations' },
  { label: 'Contact', to: '/contact' },
];

export function Navbar() {
  const { route, navigate, cartCount, setCartOpen, user } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (to: AppRoute) => {
    navigate(to);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#141311]/95 backdrop-blur-md border-b border-[#C89B3C]/20 text-[#FAF6EE]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="font-display text-2xl font-bold tracking-wide text-[#E2BA63] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C89B3C] rounded"
        >
          Spice Garden
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium">
          {NAV_LINKS.map((link) => {
            const active = route === link.to;
            return (
              <button
                key={link.to}
                type="button"
                onClick={() => handleNav(link.to)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#E2BA63]' : 'text-[#FAF6EE]/80 hover:text-[#FAF6EE]'
                }`}
              >
                {link.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#C89B3C]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Cart & Account Actions */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Open shopping cart"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#C89B3C]/30 bg-[#1F1D1A] hover:border-[#C89B3C] text-sm font-medium text-[#FAF6EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-[#E2BA63]" />
            <span className="tabular-nums">Cart ({cartCount})</span>
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => handleNav(user.role === 'admin' ? '/admin' : '/profile')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] text-[#141311] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span className="max-w-[120px] truncate">
                {user.role === 'admin' ? 'Admin Panel' : user.fullName.split(' ')[0]}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleNav('/login')}
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg bg-[#C89B3C] hover:bg-[#E2BA63] text-[#141311] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-lg border border-white/15 text-[#FAF6EE] hover:bg-white/10 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#141311] px-4 py-4 space-y-2">
          {NAV_LINKS.map((link) => (
            <button
              key={link.to}
              type="button"
              onClick={() => handleNav(link.to)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                route === link.to
                  ? 'bg-[#C89B3C]/15 text-[#E2BA63]'
                  : 'text-[#FAF6EE]/85 hover:bg-white/5'
              }`}
            >
              {link.label}
            </button>
          ))}
          <div className="pt-2 border-t border-white/10 flex flex-wrap gap-2">
            {user ? (
              <button
                type="button"
                onClick={() => handleNav(user.role === 'admin' ? '/admin' : '/profile')}
                className="flex-1 px-4 py-2.5 rounded-lg bg-[#C89B3C] text-[#141311] text-sm font-semibold text-center cursor-pointer"
              >
                {user.role === 'admin' ? 'Admin Dashboard' : 'My Profile & Orders'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleNav('/login')}
                  className="flex-1 px-4 py-2.5 rounded-lg bg-[#C89B3C] text-[#141311] text-sm font-semibold cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => handleNav('/register')}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-white/20 text-[#FAF6EE] text-sm font-semibold cursor-pointer"
                >
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
