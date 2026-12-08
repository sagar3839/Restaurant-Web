import { useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext';
import type { DishItem } from './types/restaurant';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { DishModal } from './components/DishModal';
import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { MenuPage } from './pages/MenuPage';
import { GalleryPage } from './pages/GalleryPage';
import { ReservationsPage } from './pages/ReservationsPage';
import { ContactPage } from './pages/ContactPage';
import { CustomerLoginPage, CustomerRegisterPage } from './pages/AuthPages';
import { CheckoutPage } from './pages/CheckoutPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboard } from './pages/AdminDashboard';

function ToastStack() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[60] space-y-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-lg border text-xs font-medium ${
            t.tone === 'error'
              ? 'bg-red-950 text-red-100 border-red-700'
              : t.tone === 'info'
              ? 'bg-[#141311] text-[#FAF6EE] border-[#C89B3C]/40'
              : 'bg-[#141311] text-[#E2BA63] border-[#C89B3C]/40'
          }`}
        >
          <div className="flex items-center gap-2">
            {t.tone === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : t.tone === 'info' ? (
              <Info className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{t.text}</span>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function AppShell() {
  const { route } = useStore();
  const [selectedDish, setSelectedDish] = useState<DishItem | null>(null);

  const isAdminRoute = route === '/admin' || route === '/admin/login';

  return (
    <div className="min-h-screen flex flex-col">
      {!isAdminRoute && <Navbar />}

      <main className="flex-1">
        {route === '/' && <HomePage onSelectDish={setSelectedDish} />}
        {route === '/about' && <AboutPage />}
        {route === '/menu' && <MenuPage onSelectDish={setSelectedDish} />}
        {route === '/gallery' && <GalleryPage />}
        {route === '/reservations' && <ReservationsPage />}
        {route === '/contact' && <ContactPage />}
        {route === '/login' && <CustomerLoginPage />}
        {route === '/register' && <CustomerRegisterPage />}
        {route === '/checkout' && <CheckoutPage />}
        {route === '/profile' && <ProfilePage />}
        {route === '/track' && <ProfilePage defaultTrackMode />}
        {route === '/admin/login' && <AdminLoginPage />}
        {route === '/admin' && <AdminDashboard />}
      </main>

      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <CartDrawer />}
      <DishModal dish={selectedDish} onClose={() => setSelectedDish(null)} />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppShell />
    </StoreProvider>
  );
}
