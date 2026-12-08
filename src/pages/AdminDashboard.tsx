import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarDays,
  CreditCard,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  TrendingUp,
  Users,
  UtensilsCrossed,
  Edit3,
  X,
  ArrowLeft,
} from 'lucide-react';
import { RESTAURANT_IMAGES } from '../data/menu-data';
import { useStore } from '../context/StoreContext';
import type {
  AdminNotification,
  CouponRecord,
  DishItem,
  MenuCategory,
  MenuCategoryName,
  OrderRecord,
  OrderStatus,
  ReservationRecord,
  UserProfile,
  WebsiteSettings,
} from '../types/restaurant';
import { DishImage, VegIndicator } from '../components/DishImage';

type AdminTab =
  | 'overview'
  | 'menu'
  | 'categories'
  | 'orders'
  | 'reservations'
  | 'customers'
  | 'coupons'
  | 'payments'
  | 'settings';

interface DashboardPayload {
  stats: {
    totalOrders: number;
    totalCustomers: number;
    totalReservations: number;
    totalRevenue: number;
    pendingOrders: number;
    completedOrders: number;
    dailySales: number;
    weeklySales: number;
    monthlySales: number;
  };
  bestSellers: { dishId: string; name: string; units: number; revenue: number }[];
  lowStockDishes: DishItem[];
  settings: WebsiteSettings;
  dishes: DishItem[];
  categories: MenuCategory[];
  orders: OrderRecord[];
  reservations: ReservationRecord[];
  customers: UserProfile[];
  coupons: CouponRecord[];
  notifications: AdminNotification[];
}

const SIDEBAR_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'menu', label: 'Manage Menu', icon: UtensilsCrossed },
  { id: 'categories', label: 'Categories', icon: FolderKanban },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'reservations', label: 'Reservations', icon: CalendarDays },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'coupons', label: 'Discount Coupons', icon: Tag },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'settings', label: 'Website Settings', icon: Settings },
];

export function AdminDashboard() {
  const { user, navigate, logout, apiFetch, showToast, refreshBootstrap } = useStore();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [salesWindow, setSalesWindow] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [notifOpen, setNotifOpen] = useState(false);

  // Filters
  const [menuSearch, setMenuSearch] = useState('');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [resViewMode, setResViewMode] = useState<'table' | 'calendar'>('table');
  const [customerSearch, setCustomerSearch] = useState('');

  // Dish Add / Edit Modal
  const [dishModalOpen, setDishModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<DishItem | null>(null);
  const [dishForm, setDishForm] = useState({
    name: '',
    category: 'North Indian' as MenuCategoryName,
    description: '',
    price: 290,
    isVeg: true,
    stock: 25,
    available: true,
    prepTime: '18 mins',
    spiceDefault: 'Medium' as DishItem['spiceDefault'],
    image: RESTAURANT_IMAGES.curryBiryani,
  });

  // New Category Form
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // New Coupon Form
  const [couponForm, setCouponForm] = useState({
    code: '',
    title: '',
    description: '',
    discountType: 'percentage' as 'percentage' | 'flat',
    discountValue: 10,
    minOrderAmount: 400,
    maxDiscount: 150,
    expiresAt: '2027-12-31',
  });

  // Settings form
  const [settingsForm, setSettingsForm] = useState<WebsiteSettings | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await apiFetch('/api/admin/dashboard');
      if (res.status === 401 || res.status === 403) {
        navigate('/admin/login');
        return;
      }
      if (!res.ok) return;
      const json = (await res.json()) as DashboardPayload;
      setData(json);
      setSettingsForm(json.settings);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [apiFetch, navigate]);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/admin/login');
      return;
    }
    fetchDashboard();
  }, [user, navigate, fetchDashboard]);

  const unreadNotifs = useMemo(
    () => (data?.notifications || []).filter((n) => !n.isRead).length,
    [data]
  );

  // Sales breakdown buckets for chart
  const salesBars = useMemo(() => {
    if (!data) return [];
    const nonCancelled = data.orders.filter((o) => o.status !== 'Cancelled');
    if (salesWindow === 'daily') {
      const today = new Date().toISOString().slice(0, 10);
      const buckets = [
        { label: 'Lunch (11–15h)', amount: 0 },
        { label: 'Afternoon (15–19h)', amount: 0 },
        { label: 'Dinner (19–24h)', amount: 0 },
      ];
      for (const o of nonCancelled) {
        if (o.createdAt.slice(0, 10) !== today) continue;
        const hr = new Date(o.createdAt).getHours();
        if (hr < 15) buckets[0].amount += o.totalAmount;
        else if (hr < 19) buckets[1].amount += o.totalAmount;
        else buckets[2].amount += o.totalAmount;
      }
      return buckets;
    }
    if (salesWindow === 'weekly') {
      const days: { label: string; key: string; amount: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000);
        days.push({
          key: d.toISOString().slice(0, 10),
          label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
          amount: 0,
        });
      }
      for (const o of nonCancelled) {
        const k = o.createdAt.slice(0, 10);
        const match = days.find((d) => d.key === k);
        if (match) match.amount += o.totalAmount;
      }
      return days;
    }
    // monthly (4 weeks)
    const weeks = [
      { label: 'Week 1', amount: 0 },
      { label: 'Week 2', amount: 0 },
      { label: 'Week 3', amount: 0 },
      { label: 'Week 4', amount: 0 },
    ];
    const now = Date.now();
    for (const o of nonCancelled) {
      const ageDays = Math.floor((now - new Date(o.createdAt).getTime()) / 86400000);
      if (ageDays >= 0 && ageDays < 28) {
        const idx = 3 - Math.floor(ageDays / 7);
        if (weeks[idx]) weeks[idx].amount += o.totalAmount;
      }
    }
    return weeks;
  }, [data, salesWindow]);

  const maxBar = Math.max(100, ...salesBars.map((b) => b.amount));

  const openAddDish = () => {
    setEditingDish(null);
    setDishForm({
      name: '',
      category: 'North Indian',
      description: '',
      price: 290,
      isVeg: true,
      stock: 25,
      available: true,
      prepTime: '18 mins',
      spiceDefault: 'Medium',
      image: RESTAURANT_IMAGES.curryBiryani,
    });
    setDishModalOpen(true);
  };

  const openEditDish = (dish: DishItem) => {
    setEditingDish(dish);
    setDishForm({
      name: dish.name,
      category: dish.category,
      description: dish.description,
      price: dish.price,
      isVeg: dish.isVeg,
      stock: dish.stock,
      available: dish.available,
      prepTime: dish.prepTime,
      spiceDefault: dish.spiceDefault,
      image: dish.image,
    });
    setDishModalOpen(true);
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      showToast('Only PNG, JPG, or WebP images are supported.', 'error');
      return;
    }
    if (file.size > 1_500_000) {
      showToast('Please select an image smaller than 1.5 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDishForm((prev) => ({ ...prev, image: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingDish ? `/api/admin/dishes/${editingDish.id}` : '/api/admin/dishes';
    const method = editingDish ? 'PATCH' : 'POST';
    const res = await apiFetch(url, { method, body: JSON.stringify(dishForm) });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Could not save dish.', 'error');
      return;
    }
    showToast(editingDish ? 'Dish updated!' : 'New dish added to menu!');
    setDishModalOpen(false);
    await fetchDashboard();
    refreshBootstrap();
  };

  const handleDeleteDish = async (dishId: string) => {
    const res = await apiFetch(`/api/admin/dishes/${dishId}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Dish removed from menu.', 'info');
      await fetchDashboard();
      refreshBootstrap();
    }
  };

  const handleQuickRestock = async (dish: DishItem) => {
    const res = await apiFetch(`/api/admin/dishes/${dish.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ stock: dish.stock + 15, available: true }),
    });
    if (res.ok) {
      showToast(`Restocked ${dish.name} (+15 portions)`);
      await fetchDashboard();
      refreshBootstrap();
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const res = await apiFetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        paymentStatus: status === 'Delivered' ? 'Paid' : undefined,
      }),
    });
    if (res.ok) {
      showToast(`Order status updated to ${status}`);
      await fetchDashboard();
    }
  };

  const handleUpdateReservationStatus = async (
    resId: string,
    status: ReservationRecord['status']
  ) => {
    const res = await apiFetch(`/api/admin/reservations/${resId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Reservation marked as ${status}`);
      await fetchDashboard();
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name: newCatName, description: newCatDesc }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Could not add category.', 'error');
      return;
    }
    setNewCatName('');
    setNewCatDesc('');
    showToast('Category created!');
    await fetchDashboard();
    refreshBootstrap();
  };

  const handleToggleCategory = async (cat: MenuCategory) => {
    await apiFetch(`/api/admin/categories/${cat.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active: !cat.active }),
    });
    await fetchDashboard();
    refreshBootstrap();
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify(couponForm),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || 'Could not create coupon.', 'error');
      return;
    }
    setCouponForm({
      code: '',
      title: '',
      description: '',
      discountType: 'percentage',
      discountValue: 10,
      minOrderAmount: 400,
      maxDiscount: 150,
      expiresAt: '2027-12-31',
    });
    showToast('Discount coupon created!');
    await fetchDashboard();
    refreshBootstrap();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    const res = await apiFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      showToast('Website settings saved and synced!');
      await fetchDashboard();
      refreshBootstrap();
    }
  };

  const handleMarkNotificationsRead = async () => {
    await apiFetch('/api/admin/notifications/mark-read', { method: 'POST' });
    await fetchDashboard();
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center text-sm text-[#665E53]">
        Loading Spice Garden Owner Dashboard...
      </div>
    );
  }

  const filteredDishes = data.dishes.filter((d) => {
    const matchCat = menuCategoryFilter === 'All' || d.category === menuCategoryFilter;
    const matchSearch =
      !menuSearch.trim() ||
      d.name.toLowerCase().includes(menuSearch.toLowerCase()) ||
      d.category.toLowerCase().includes(menuSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  const filteredOrders = data.orders.filter((o) => {
    const matchStatus = orderStatusFilter === 'All' || o.status === orderStatusFilter;
    const q = orderSearch.trim().toLowerCase();
    const matchQ =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  // Group reservations by date for calendar view
  const reservationsByDate = data.reservations.reduce<Record<string, ReservationRecord[]>>((acc, r) => {
    if (!acc[r.reservationDate]) acc[r.reservationDate] = [];
    acc[r.reservationDate].push(r);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#1C1A17] flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#141311] text-[#FAF6EE] flex-col shrink-0 border-r border-[#C89B3C]/20">
        <div className="p-6 border-b border-white/10">
          <p className="font-display text-2xl font-bold text-[#E2BA63]">Spice Garden</p>
          <p className="text-[11px] text-[#FAF6EE]/55 mt-0.5">Owner Admin Console</p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#C89B3C] text-[#141311]'
                    : 'text-[#FAF6EE]/75 hover:bg-white/5 hover:text-[#FAF6EE]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1.5">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs text-[#FAF6EE]/75 hover:bg-white/5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>View Storefront</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/admin/login');
            }}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs text-red-300 hover:bg-red-950/40 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Admin Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-[#1C1A17]/10 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="font-display text-2xl font-bold text-[#1C1A17] truncate">
              {SIDEBAR_ITEMS.find((s) => s.id === tab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {/* Mobile tab switcher */}
            <select
              aria-label="Admin Section"
              value={tab}
              onChange={(e) => setTab(e.target.value as AdminTab)}
              className="lg:hidden px-3 py-1.5 rounded-lg border border-[#1C1A17]/20 text-xs font-semibold bg-[#FAF6EE]"
            >
              {SIDEBAR_ITEMS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-[#1C1A17]/15 hover:bg-[#FAF6EE] cursor-pointer"
              >
                <Bell className="w-4 h-4 text-[#1C1A17]" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-red-600 text-white tabular-nums">
                    {unreadNotifs}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-[#1C1A17]/15 shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#1C1A17]/10 flex items-center justify-between">
                    <span className="text-xs font-bold">Admin Alerts ({unreadNotifs} unread)</span>
                    <button
                      type="button"
                      onClick={handleMarkNotificationsRead}
                      className="text-[11px] font-semibold text-[#9F7825] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#1C1A17]/8">
                    {data.notifications.slice(0, 8).map((n) => (
                      <div key={n.id} className={`p-3 text-xs ${n.isRead ? 'opacity-65' : 'bg-[#FAF6EE]'}`}>
                        <p className="font-semibold text-[#1C1A17]">{n.title}</p>
                        <p className="text-[#665E53] mt-0.5">{n.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/admin/login');
              }}
              className="lg:hidden px-3 py-1.5 rounded-lg bg-[#141311] text-[#E2BA63] text-xs font-semibold cursor-pointer"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-8">
          {/* 1. OVERVIEW */}
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {[
                  { label: 'Total Revenue', val: `₹${data.stats.totalRevenue.toLocaleString('en-IN')}` },
                  { label: 'Total Orders', val: data.stats.totalOrders },
                  { label: 'Pending Orders', val: data.stats.pendingOrders },
                  { label: 'Completed Orders', val: data.stats.completedOrders },
                  { label: 'Customers', val: data.stats.totalCustomers },
                  { label: 'Reservations', val: data.stats.totalReservations },
                ].map((kpi) => (
                  <div key={kpi.label} className="p-4 rounded-xl bg-white border border-[#1C1A17]/10">
                    <p className="text-xs text-[#665E53]">{kpi.label}</p>
                    <p className="text-2xl font-bold text-[#1C1A17] mt-1 tabular-nums">{kpi.val}</p>
                  </div>
                ))}
              </div>

              {/* Low Stock Banner */}
              {data.lowStockDishes.length > 0 && (
                <div className="p-5 rounded-xl bg-amber-50 border border-amber-300 space-y-3">
                  <div className="flex items-center gap-2 text-amber-900 font-semibold text-sm">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Low-Stock Kitchen Alerts ({data.lowStockDishes.length} dishes)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {data.lowStockDishes.map((d) => (
                      <div key={d.id} className="p-3 rounded-lg bg-white border border-amber-200 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-semibold text-[#1C1A17]">{d.name}</p>
                          <p className="text-red-700 tabular-nums">{d.stock} portion(s) left</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickRestock(d)}
                          className="px-2.5 py-1.5 rounded bg-[#141311] text-[#E2BA63] font-semibold cursor-pointer shrink-0"
                        >
                          +15 Restock
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sales Report + Best Sellers */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 p-6 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-bold">Sales Report</h2>
                      <p className="text-xs text-[#665E53]">
                        Today: <strong className="tabular-nums">₹{data.stats.dailySales}</strong> · 7 Days:{' '}
                        <strong className="tabular-nums">₹{data.stats.weeklySales}</strong> · 30 Days:{' '}
                        <strong className="tabular-nums">₹{data.stats.monthlySales}</strong>
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-[#FAF6EE] rounded-lg border border-[#1C1A17]/10">
                      {(['daily', 'weekly', 'monthly'] as const).map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() => setSalesWindow(w)}
                          className={`px-3 py-1 rounded text-xs font-semibold capitalize cursor-pointer ${
                            salesWindow === w ? 'bg-[#141311] text-[#E2BA63]' : 'text-[#665E53]'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="h-52 flex items-end gap-3 pt-4">
                    {salesBars.map((bar) => {
                      const heightPct = Math.max(8, Math.round((bar.amount / maxBar) * 100));
                      return (
                        <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                          <span className="text-[10px] font-mono text-[#665E53] tabular-nums">
                            ₹{bar.amount}
                          </span>
                          <div className="w-full max-w-[44px] bg-[#FAF6EE] rounded-t-md h-36 flex items-end overflow-hidden">
                            <div
                              className="w-full bg-[#C89B3C] rounded-t-md transition-all"
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-medium text-[#1C1A17] text-center">
                            {bar.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 p-6 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-[#9F7825]" />
                    <h2 className="font-display text-2xl font-bold">Best-Selling Dishes</h2>
                  </div>
                  <div className="divide-y divide-[#1C1A17]/8 text-xs">
                    {data.bestSellers.map((bs, idx) => (
                      <div key={bs.dishId} className="py-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[#9F7825] font-bold">0{idx + 1}</span>
                          <span className="font-semibold text-[#1C1A17] truncate">{bs.name}</span>
                        </div>
                        <div className="text-right shrink-0 tabular-nums">
                          <span className="font-semibold text-[#1C1A17]">{bs.units} sold</span>
                          <span className="text-[#665E53] ml-2">₹{bs.revenue}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* 2. MANAGE MENU */}
          {tab === 'menu' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 flex-1">
                  <div className="relative flex-1 min-w-[220px] max-w-sm">
                    <Search className="w-4 h-4 text-[#665E53] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      placeholder="Search menu dishes..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#1C1A17]/15 bg-white text-xs"
                    />
                  </div>
                  <select
                    value={menuCategoryFilter}
                    onChange={(e) => setMenuCategoryFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#1C1A17]/15 bg-white text-xs font-medium"
                  >
                    <option value="All">All Categories ({data.dishes.length})</option>
                    {data.categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={openAddDish}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#141311] text-[#E2BA63] text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add New Dish
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-[#1C1A17]/10 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF6EE] border-b border-[#1C1A17]/10 text-[#665E53]">
                    <tr>
                      <th className="py-3 px-4">Dish</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Price</th>
                      <th className="py-3 px-4 text-right">Stock</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C1A17]/8">
                    {filteredDishes.map((dish) => (
                      <tr key={dish.id} className="hover:bg-[#FAF6EE]/60">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[#141311]">
                              <DishImage src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 font-semibold text-[#1C1A17]">
                                <VegIndicator isVeg={dish.isVeg} />
                                <span className="truncate max-w-[200px]">{dish.name}</span>
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#665E53]">{dish.category}</td>
                        <td className="py-3 px-4 text-right font-semibold tabular-nums">₹{dish.price}</td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          <span className={dish.stock <= data.settings.lowStockThreshold ? 'text-red-700 font-bold' : ''}>
                            {dish.stock}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={dish.available ? 'text-emerald-800 font-semibold' : 'text-red-700 font-semibold'}>
                            {dish.available ? 'Available' : 'Paused'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditDish(dish)}
                              className="p-1.5 rounded border border-[#1C1A17]/15 hover:bg-[#EFE8D8] cursor-pointer"
                              aria-label={`Edit ${dish.name}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteDish(dish.id)}
                              className="p-1.5 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                              aria-label={`Delete ${dish.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. CATEGORIES */}
          {tab === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleCreateCategory} className="lg:col-span-4 p-6 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-4 h-fit">
                <h2 className="font-display text-2xl font-bold">Add Category</h2>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category Name</label>
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. Coastal Specials"
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#141311] text-[#E2BA63] text-xs font-semibold cursor-pointer"
                >
                  Create Category
                </button>
              </form>

              <div className="lg:col-span-8 bg-white rounded-2xl border border-[#1C1A17]/10 divide-y divide-[#1C1A17]/8">
                {data.categories.map((cat) => (
                  <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-bold text-[#1C1A17]">{cat.name}</h3>
                      <p className="text-xs text-[#665E53] mt-0.5">{cat.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shrink-0 ${
                        cat.active ? 'bg-emerald-950/10 text-emerald-900' : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {cat.active ? 'Active' : 'Hidden'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-[#665E53] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search Order #, Customer, Phone..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#1C1A17]/15 bg-white text-xs"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#1C1A17]/15 bg-white text-xs font-medium"
                >
                  <option value="All">All Statuses</option>
                  {(['Placed', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'] as OrderStatus[]).map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="space-y-3">
                {filteredOrders.map((ord) => (
                  <div key={ord.id} className="p-5 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="font-mono text-sm font-bold text-[#1C1A17]">{ord.orderNumber}</span>
                        <span className="mx-2 text-[#665E53]">·</span>
                        <span className="text-xs font-semibold text-[#1C1A17]">{ord.customerName}</span>
                        <span className="mx-2 text-[#665E53]">·</span>
                        <span className="text-xs text-[#665E53]">{ord.customerPhone}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold tabular-nums">₹{ord.totalAmount}</span>
                        <select
                          aria-label={`Status for ${ord.orderNumber}`}
                          value={ord.status}
                          onChange={(e) => handleUpdateOrderStatus(ord.id, e.target.value as OrderStatus)}
                          className="px-3 py-1.5 rounded-lg border border-[#C89B3C]/50 bg-[#FAF6EE] text-xs font-semibold"
                        >
                          {(['Placed', 'Confirmed', 'Preparing', 'Out for Delivery', 'Delivered', 'Cancelled'] as OrderStatus[]).map(
                            (st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            )
                          )}
                        </select>
                      </div>
                    </div>

                    <div className="text-xs text-[#665E53] flex flex-wrap justify-between gap-2 pt-2 border-t border-[#1C1A17]/8">
                      <span>
                        <strong>Items:</strong>{' '}
                        {ord.items
                          .map((i) => `${i.quantity}× ${i.name} (${i.customization.portion}, ${i.customization.spiceLevel})`)
                          .join(' · ')}
                      </span>
                      <span>
                        {ord.deliveryAddress}, {ord.city} ({ord.pincode}) · {ord.paymentMethod} ({ord.paymentStatus})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. RESERVATIONS */}
          {tab === 'reservations' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[#665E53]">
                  Total Bookings: <strong className="text-[#1C1A17]">{data.reservations.length}</strong>
                </p>
                <div className="flex items-center gap-1 p-1 bg-white rounded-lg border border-[#1C1A17]/15">
                  <button
                    type="button"
                    onClick={() => setResViewMode('table')}
                    className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                      resViewMode === 'table' ? 'bg-[#141311] text-[#E2BA63]' : 'text-[#665E53]'
                    }`}
                  >
                    Table View
                  </button>
                  <button
                    type="button"
                    onClick={() => setResViewMode('calendar')}
                    className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                      resViewMode === 'calendar' ? 'bg-[#141311] text-[#E2BA63]' : 'text-[#665E53]'
                    }`}
                  >
                    Calendar View
                  </button>
                </div>
              </div>

              {resViewMode === 'table' ? (
                <div className="bg-white rounded-2xl border border-[#1C1A17]/10 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#FAF6EE] border-b border-[#1C1A17]/10 text-[#665E53]">
                      <tr>
                        <th className="py-3 px-4">Code</th>
                        <th className="py-3 px-4">Guest</th>
                        <th className="py-3 px-4">Date & Time</th>
                        <th className="py-3 px-4">Party</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Update</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1C1A17]/8">
                      {data.reservations.map((r) => (
                        <tr key={r.id}>
                          <td className="py-3 px-4 font-mono font-bold">{r.reservationCode}</td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#1C1A17]">{r.customerName}</p>
                            <p className="text-[#665E53]">{r.phone}</p>
                          </td>
                          <td className="py-3 px-4 tabular-nums">
                            {r.reservationDate} · {r.reservationTime}
                          </td>
                          <td className="py-3 px-4">
                            {r.guests} Guests · {r.seatingPreference}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#9F7825]">{r.status}</td>
                          <td className="py-3 px-4 text-right">
                            <select
                              aria-label={`Update ${r.reservationCode}`}
                              value={r.status}
                              onChange={(e) =>
                                handleUpdateReservationStatus(
                                  r.id,
                                  e.target.value as ReservationRecord['status']
                                )
                              }
                              className="px-2.5 py-1.5 rounded border border-[#1C1A17]/20 bg-[#FAF6EE] text-xs font-semibold"
                            >
                              <option value="Pending">Pending</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Seated">Seated</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {Object.entries(reservationsByDate).map(([date, list]) => (
                    <div key={date} className="p-5 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-3">
                      <div className="flex items-center justify-between border-b border-[#1C1A17]/10 pb-2.5">
                        <span className="font-display text-xl font-bold">{date}</span>
                        <span className="text-xs font-semibold text-[#9F7825]">
                          {list.reduce((s, x) => s + x.guests, 0)} Total Guests
                        </span>
                      </div>
                      <div className="space-y-2.5">
                        {list.map((r) => (
                          <div key={r.id} className="p-3 rounded-xl bg-[#FAF6EE] text-xs flex justify-between items-center gap-2">
                            <div>
                              <p className="font-semibold">{r.reservationTime} · {r.customerName}</p>
                              <p className="text-[#665E53]">{r.guests} guests · {r.seatingPreference}</p>
                            </div>
                            <span className="font-semibold text-[#9F7825]">{r.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 6. CUSTOMERS */}
          {tab === 'customers' && (
            <div className="space-y-4">
              <input
                type="search"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder="Search customers by name or email..."
                className="w-full max-w-sm px-3.5 py-2 rounded-lg border border-[#1C1A17]/15 bg-white text-xs"
              />
              <div className="bg-white rounded-2xl border border-[#1C1A17]/10 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF6EE] border-b border-[#1C1A17]/10 text-[#665E53]">
                    <tr>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Phone</th>
                      <th className="py-3 px-4 text-right">Orders</th>
                      <th className="py-3 px-4 text-right">Total Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1C1A17]/8">
                    {data.customers
                      .filter(
                        (c) =>
                          !customerSearch.trim() ||
                          c.fullName.toLowerCase().includes(customerSearch.toLowerCase()) ||
                          c.email.toLowerCase().includes(customerSearch.toLowerCase())
                      )
                      .map((c) => {
                        const custOrders = data.orders.filter(
                          (o) => o.userId === c.id || o.customerEmail.toLowerCase() === c.email.toLowerCase()
                        );
                        const spent = custOrders
                          .filter((o) => o.status !== 'Cancelled')
                          .reduce((s, o) => s + o.totalAmount, 0);
                        return (
                          <tr key={c.id}>
                            <td className="py-3 px-4 font-semibold">{c.fullName}</td>
                            <td className="py-3 px-4 text-[#665E53]">{c.email}</td>
                            <td className="py-3 px-4 tabular-nums">{c.phone}</td>
                            <td className="py-3 px-4 text-right tabular-nums">{custOrders.length}</td>
                            <td className="py-3 px-4 text-right font-semibold tabular-nums">₹{spent}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. COUPONS */}
          {tab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleCreateCoupon} className="lg:col-span-4 p-6 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-3 h-fit">
                <h2 className="font-display text-2xl font-bold">Create Coupon</h2>
                <input
                  type="text"
                  required
                  value={couponForm.code}
                  onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                  placeholder="Code (e.g. FESTIVE20)"
                  className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20 text-xs font-mono uppercase"
                />
                <input
                  type="text"
                  required
                  value={couponForm.title}
                  onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })}
                  placeholder="Offer Title"
                  className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20 text-xs"
                />
                <input
                  type="text"
                  value={couponForm.description}
                  onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                  placeholder="Short description"
                  className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={couponForm.discountType}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, discountType: e.target.value as 'percentage' | 'flat' })
                    }
                    className="px-3 py-2 rounded-lg border border-[#1C1A17]/20 text-xs"
                  >
                    <option value="percentage">% Off</option>
                    <option value="flat">Flat ₹ Off</option>
                  </select>
                  <input
                    type="number"
                    required
                    min={1}
                    value={couponForm.discountValue}
                    onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })}
                    placeholder="Value"
                    className="px-3 py-2 rounded-lg border border-[#1C1A17]/20 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={couponForm.minOrderAmount}
                    onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: Number(e.target.value) })}
                    placeholder="Min Order ₹"
                    className="px-3 py-2 rounded-lg border border-[#1C1A17]/20 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={couponForm.maxDiscount}
                    onChange={(e) => setCouponForm({ ...couponForm, maxDiscount: Number(e.target.value) })}
                    placeholder="Max Cap ₹"
                    className="px-3 py-2 rounded-lg border border-[#1C1A17]/20 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-lg bg-[#141311] text-[#E2BA63] text-xs font-semibold cursor-pointer"
                >
                  Save Coupon
                </button>
              </form>

              <div className="lg:col-span-8 space-y-3">
                {data.coupons.map((c) => (
                  <div key={c.id} className="p-4 rounded-xl bg-white border border-[#1C1A17]/10 flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-[#9F7825]">{c.code}</span>
                        <span className="text-xs font-semibold text-[#1C1A17]">{c.title}</span>
                      </div>
                      <p className="text-xs text-[#665E53] mt-0.5">
                        {c.discountType === 'percentage' ? `${c.discountValue}% off` : `₹${c.discountValue} off`} · Min ₹
                        {c.minOrderAmount} · Max Cap ₹{c.maxDiscount}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/admin/coupons/${c.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({ active: !c.active }),
                          });
                          await fetchDashboard();
                          refreshBootstrap();
                        }}
                        className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                          c.active ? 'bg-emerald-950/10 text-emerald-900' : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {c.active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/admin/coupons/${c.id}`, { method: 'DELETE' });
                          await fetchDashboard();
                          refreshBootstrap();
                        }}
                        className="p-1.5 rounded border border-red-200 text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 8. PAYMENTS */}
          {tab === 'payments' && (
            <div className="bg-white rounded-2xl border border-[#1C1A17]/10 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FAF6EE] border-b border-[#1C1A17]/10 text-[#665E53]">
                  <tr>
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4">Payment Status</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1C1A17]/8">
                  {data.orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3 px-4 font-mono font-bold">{ord.orderNumber}</td>
                      <td className="py-3 px-4">{ord.customerName}</td>
                      <td className="py-3 px-4">{ord.paymentMethod}</td>
                      <td className="py-3 px-4 font-mono text-[#665E53]">{ord.paymentReference}</td>
                      <td className="py-3 px-4 font-semibold text-[#9F7825]">{ord.paymentStatus}</td>
                      <td className="py-3 px-4 text-right font-bold tabular-nums">₹{ord.totalAmount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 9. WEBSITE SETTINGS */}
          {tab === 'settings' && settingsForm && (
            <form onSubmit={handleSaveSettings} className="p-6 sm:p-8 rounded-2xl bg-white border border-[#1C1A17]/10 space-y-5 max-w-3xl">
              <h2 className="font-display text-2xl font-bold">Restaurant & Delivery Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Restaurant Name</label>
                  <input
                    type="text"
                    value={settingsForm.restaurantName}
                    onChange={(e) => setSettingsForm({ ...settingsForm, restaurantName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phone</label>
                  <input
                    type="text"
                    value={settingsForm.phone}
                    onChange={(e) => setSettingsForm({ ...settingsForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Tagline</label>
                  <input
                    type="text"
                    value={settingsForm.tagline}
                    onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Address</label>
                  <input
                    type="text"
                    value={settingsForm.address}
                    onChange={(e) => setSettingsForm({ ...settingsForm, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Weekday Hours</label>
                  <input
                    type="text"
                    value={settingsForm.openingHoursWeekday}
                    onChange={(e) => setSettingsForm({ ...settingsForm, openingHoursWeekday: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Weekend Hours</label>
                  <input
                    type="text"
                    value={settingsForm.openingHoursWeekend}
                    onChange={(e) => setSettingsForm({ ...settingsForm, openingHoursWeekend: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Delivery Fee (₹)</label>
                  <input
                    type="number"
                    value={settingsForm.deliveryFee}
                    onChange={(e) => setSettingsForm({ ...settingsForm, deliveryFee: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Free Delivery Threshold (₹)</label>
                  <input
                    type="number"
                    value={settingsForm.freeDeliveryThreshold}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, freeDeliveryThreshold: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Minimum Order Amount (₹)</label>
                  <input
                    type="number"
                    value={settingsForm.minOrderAmount}
                    onChange={(e) => setSettingsForm({ ...settingsForm, minOrderAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Low Stock Alert Threshold</label>
                  <input
                    type="number"
                    value={settingsForm.lowStockThreshold}
                    onChange={(e) => setSettingsForm({ ...settingsForm, lowStockThreshold: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-lg bg-[#141311] text-[#E2BA63] text-xs font-semibold cursor-pointer"
              >
                Save Settings
              </button>
            </form>
          )}
        </main>
      </div>

      {/* Add / Edit Dish Modal */}
      {dishModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold">
                {editingDish ? 'Edit Dish' : 'Add New Menu Dish'}
              </h2>
              <button
                type="button"
                onClick={() => setDishModalOpen(false)}
                className="p-1.5 rounded hover:bg-[#FAF6EE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveDish} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  value={dishForm.name}
                  onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Category</label>
                  <select
                    value={dishForm.category}
                    onChange={(e) => setDishForm({ ...dishForm, category: e.target.value as MenuCategoryName })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  >
                    {data.categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Price (₹)</label>
                  <input
                    type="number"
                    required
                    min={10}
                    value={dishForm.price}
                    onChange={(e) => setDishForm({ ...dishForm, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={dishForm.stock}
                    onChange={(e) => setDishForm({ ...dishForm, stock: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Dietary</label>
                  <select
                    value={dishForm.isVeg ? 'veg' : 'nonveg'}
                    onChange={(e) => setDishForm({ ...dishForm, isVeg: e.target.value === 'veg' })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  >
                    <option value="veg">Vegetarian</option>
                    <option value="nonveg">Non-Vegetarian</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Availability</label>
                  <select
                    value={dishForm.available ? 'yes' : 'no'}
                    onChange={(e) => setDishForm({ ...dishForm, available: e.target.value === 'yes' })}
                    className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                  >
                    <option value="yes">Available</option>
                    <option value="no">Paused</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  required
                  value={dishForm.description}
                  onChange={(e) => setDishForm({ ...dishForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Dish Image URL or Upload Photo</label>
                <input
                  type="text"
                  required
                  value={dishForm.image}
                  onChange={(e) => setDishForm({ ...dishForm, image: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#1C1A17]/20 mb-2"
                />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageFileUpload}
                  className="block w-full text-xs text-[#665E53]"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDishModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#1C1A17]/20 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#141311] text-[#E2BA63] font-semibold cursor-pointer"
                >
                  {editingDish ? 'Save Changes' : 'Add Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
