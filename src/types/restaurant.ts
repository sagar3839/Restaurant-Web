export type MenuCategoryName =
  | 'Starters'
  | 'North Indian'
  | 'South Indian'
  | 'Chinese'
  | 'Biryani & Rice'
  | 'Indian Breads'
  | 'Desserts'
  | 'Beverages';

export interface DishItem {
  id: string;
  name: string;
  category: MenuCategoryName;
  description: string;
  price: number;
  isVeg: boolean;
  rating: number;
  reviewCount: number;
  popularity: number;
  available: boolean;
  stock: number;
  prepTime: string;
  spiceDefault: 'Mild' | 'Medium' | 'Spicy' | 'Extra Hot';
  image: string;
}

export interface CartCustomization {
  portion: 'Regular' | 'Large' | 'Family Pack';
  spiceLevel: 'Mild' | 'Medium' | 'Spicy' | 'Extra Hot';
  toppings: string[];
  notes?: string;
}

export interface CartItem {
  cartItemId: string;
  dishId: string;
  name: string;
  category: MenuCategoryName;
  isVeg: boolean;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  image: string;
  customization: CartCustomization;
}

export interface MenuCategory {
  id: string;
  name: MenuCategoryName;
  description: string;
  sortOrder: number;
  active: boolean;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  createdAt: string;
}

export type OrderStatus =
  | 'Placed'
  | 'Confirmed'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod =
  | 'UPI'
  | 'Credit Card'
  | 'Debit Card'
  | 'Net Banking'
  | 'Cash on Delivery';

export interface OrderItemRecord {
  dishId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  customization: CartCustomization;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  landmark?: string;
  city: string;
  pincode: string;
  deliveryNotes?: string;
  items: OrderItemRecord[];
  subtotal: number;
  discount: number;
  couponCode?: string | null;
  tax: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'Paid' | 'Pending' | 'COD Due' | 'Failed';
  paymentReference: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ReservationRecord {
  id: string;
  reservationCode: string;
  userId: string | null;
  customerName: string;
  email: string;
  phone: string;
  reservationDate: string;
  reservationTime: string;
  guests: number;
  seatingPreference: string;
  specialRequests?: string;
  status: 'Pending' | 'Confirmed' | 'Seated' | 'Cancelled';
  createdAt: string;
}

export interface CouponRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  active: boolean;
  expiresAt: string;
}

export interface ReviewRecord {
  id: string;
  dishId: string | null;
  dishName?: string;
  customerName: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface AdminNotification {
  id: string;
  type: 'order' | 'reservation' | 'low_stock' | 'contact';
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface WebsiteSettings {
  restaurantName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  whatsappNumber: string;
  openingHoursWeekday: string;
  openingHoursWeekend: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  minOrderAmount: number;
  taxRatePercent: number;
  lowStockThreshold: number;
}
