import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  CartCustomization,
  CartItem,
  CouponRecord,
  DishItem,
  MenuCategory,
  ReviewRecord,
  UserProfile,
  WebsiteSettings,
} from '../types/restaurant';

export type AppRoute =
  | '/'
  | '/about'
  | '/menu'
  | '/gallery'
  | '/reservations'
  | '/contact'
  | '/login'
  | '/register'
  | '/profile'
  | '/checkout'
  | '/track'
  | '/admin/login'
  | '/admin';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface StoreContextValue {
  route: AppRoute;
  navigate: (to: AppRoute) => void;
  settings: WebsiteSettings;
  categories: MenuCategory[];
  dishes: DishItem[];
  coupons: CouponRecord[];
  reviews: ReviewRecord[];
  loading: boolean;
  user: UserProfile | null;
  authToken: string | null;
  setAuthSession: (user: UserProfile | null, token: string | null) => void;
  logout: () => Promise<void>;
  refreshBootstrap: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  appliedCoupon: { coupon: CouponRecord; discount: number } | null;
  applyCoupon: (code: string) => Promise<{ ok: boolean; error?: string }>;
  removeCoupon: () => void;
  addToCart: (dish: DishItem, customization: CartCustomization, unitPrice: number, quantity?: number) => void;
  updateCartQty: (cartItemId: string, delta: number) => void;
  removeFromCart: (cartItemId: string) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  apiFetch: (input: string, init?: RequestInit) => Promise<Response>;
  showToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
}

const VALID_ROUTES: AppRoute[] = [
  '/',
  '/about',
  '/menu',
  '/gallery',
  '/reservations',
  '/contact',
  '/login',
  '/register',
  '/profile',
  '/checkout',
  '/track',
  '/admin/login',
  '/admin',
];

function normalizeRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (VALID_ROUTES.includes(clean as AppRoute)) {
    return clean as AppRoute;
  }
  return '/';
}

const CART_STORAGE_KEY = 'sg_cart_v1';

const FALLBACK_SETTINGS: WebsiteSettings = {
  restaurantName: 'Spice Garden',
  tagline: 'Authentic Indian Flavours, Unforgettable Experiences.',
  address: '42, 100 Feet Road, Indiranagar, Bengaluru, Karnataka 560038',
  phone: '+91 80 4123 7890',
  email: 'reservations@spicegarden.in',
  whatsappNumber: '918041237890',
  openingHoursWeekday: '11:30 AM – 11:00 PM',
  openingHoursWeekend: '11:30 AM – 11:45 PM',
  deliveryFee: 40,
  freeDeliveryThreshold: 699,
  minOrderAmount: 249,
  taxRatePercent: 5,
  lowStockThreshold: 5,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() => normalizeRoute(window.location.pathname));
  const [settings, setSettings] = useState<WebsiteSettings>(FALLBACK_SETTINGS);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [dishes, setDishes] = useState<DishItem[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<{ coupon: CouponRecord; discount: number } | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: AppRoute) => {
    if (window.location.pathname !== to) {
      window.history.pushState({}, '', to);
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const showToast = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const apiFetch = useCallback(
    async (input: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers || {});
      headers.set('X-Requested-With', 'SpiceGarden');
      if (authToken && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      if (init.body && !headers.has('Content-Type') && typeof init.body === 'string') {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(input, {
        ...init,
        headers,
        credentials: 'include',
      });
    },
    [authToken]
  );

  const refreshBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap', { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      if (data.settings) setSettings(data.settings);
      if (data.categories) setCategories(data.categories);
      if (data.dishes) setDishes(data.dishes);
      if (data.coupons) setCoupons(data.coupons);
      if (data.reviews) setReviews(data.reviews);
    } catch {
      // ignore initial error
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          if (data.user) setUser(data.user);
        }
      } catch {
        // ignore
      }
    })();
  }, [refreshBootstrap]);

  const setAuthSession = useCallback((nextUser: UserProfile | null, nextToken: string | null) => {
    setUser(nextUser);
    setAuthToken(nextToken);
  }, []);

  const logout = useCallback(async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setAuthToken(null);
    showToast('Signed out successfully.', 'info');
  }, [apiFetch, showToast]);

  const addToCart = useCallback(
    (dish: DishItem, customization: CartCustomization, unitPrice: number, quantity = 1) => {
      const sortedToppings = [...customization.toppings].sort().join('|');
      const key = `${dish.id}__${customization.portion}__${customization.spiceLevel}__${sortedToppings}__${(customization.notes || '').trim()}`;
      setCart((prev) => {
        const existing = prev.find((item) => item.cartItemId === key);
        if (existing) {
          return prev.map((item) =>
            item.cartItemId === key
              ? { ...item, quantity: Math.min(30, item.quantity + quantity) }
              : item
          );
        }
        return [
          ...prev,
          {
            cartItemId: key,
            dishId: dish.id,
            name: dish.name,
            category: dish.category,
            isVeg: dish.isVeg,
            basePrice: dish.price,
            unitPrice,
            quantity,
            image: dish.image,
            customization,
          },
        ];
      });
      showToast(`Added ${dish.name} to your cart`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartItemId === cartItemId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0), [cart]);

  const applyCoupon = useCallback(
    async (code: string) => {
      try {
        const res = await apiFetch('/api/coupons/validate', {
          method: 'POST',
          body: JSON.stringify({ code, subtotal: cartSubtotal }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || 'Could not apply coupon.' };
        }
        setAppliedCoupon({ coupon: data.coupon, discount: data.discount });
        showToast(`Coupon ${data.coupon.code} applied (-₹${data.discount})`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error validating coupon.' };
      }
    },
    [apiFetch, cartSubtotal, showToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  // Recalculate discount automatically if cart subtotal changes below minimum
  useEffect(() => {
    if (!appliedCoupon) return;
    if (cartSubtotal < appliedCoupon.coupon.minOrderAmount) {
      setAppliedCoupon(null);
    } else {
      const c = appliedCoupon.coupon;
      const raw = c.discountType === 'percentage' ? Math.round((cartSubtotal * c.discountValue) / 100) : c.discountValue;
      const nextDiscount = Math.min(raw, c.maxDiscount, cartSubtotal);
      if (nextDiscount !== appliedCoupon.discount) {
        setAppliedCoupon({ coupon: c, discount: nextDiscount });
      }
    }
  }, [cartSubtotal, appliedCoupon]);

  const value: StoreContextValue = {
    route,
    navigate,
    settings,
    categories,
    dishes,
    coupons,
    reviews,
    loading,
    user,
    authToken,
    setAuthSession,
    logout,
    refreshBootstrap,
    cart,
    cartCount,
    cartSubtotal,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    cartOpen,
    setCartOpen,
    apiFetch,
    showToast,
    toasts,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
