import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import {
  INITIAL_CATEGORIES,
  SEED_MENU_DISHES,
} from '../src/data/menu-data.ts';
import type {
  AdminNotification,
  CouponRecord,
  DishItem,
  MenuCategory,
  OrderRecord,
  ReservationRecord,
  ReviewRecord,
  UserProfile,
  WebsiteSettings,
} from '../src/types/restaurant.ts';

const dataDir = path.resolve(process.cwd(), 'data');
fs.mkdirSync(dataDir, { recursive: true });
const dbPath = path.join(dataDir, 'spice-garden.db');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hashHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export const DEFAULT_SETTINGS: WebsiteSettings = {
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

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL,
      sort_order INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS dishes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      is_veg INTEGER NOT NULL,
      rating REAL NOT NULL DEFAULT 4.7,
      review_count INTEGER NOT NULL DEFAULT 0,
      popularity INTEGER NOT NULL DEFAULT 80,
      available INTEGER NOT NULL DEFAULT 1,
      stock INTEGER NOT NULL DEFAULT 25,
      prep_time TEXT NOT NULL DEFAULT '18 mins',
      spice_default TEXT NOT NULL DEFAULT 'Medium',
      image TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      discount_type TEXT NOT NULL,
      discount_value REAL NOT NULL,
      min_order_amount REAL NOT NULL,
      max_discount REAL NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_number TEXT NOT NULL UNIQUE,
      user_id TEXT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      landmark TEXT,
      city TEXT NOT NULL,
      pincode TEXT NOT NULL,
      delivery_notes TEXT,
      items_json TEXT NOT NULL,
      subtotal REAL NOT NULL,
      discount REAL NOT NULL DEFAULT 0,
      coupon_code TEXT,
      tax REAL NOT NULL,
      delivery_fee REAL NOT NULL,
      total_amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL,
      payment_reference TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      reservation_code TEXT NOT NULL UNIQUE,
      user_id TEXT,
      customer_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      reservation_date TEXT NOT NULL,
      reservation_time TEXT NOT NULL,
      guests INTEGER NOT NULL,
      seating_preference TEXT NOT NULL,
      special_requests TEXT,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      dish_id TEXT,
      dish_name TEXT,
      customer_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      verified_purchase INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      id TEXT PRIMARY KEY,
      json_value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL,
      role TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0
    );
  `);

  seedInitialData();
}

function seedInitialData(): void {
  const catCount = db.prepare('SELECT COUNT(*) as c FROM categories').get() as { c: number };
  if (catCount.c === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (id, name, description, sort_order, active) VALUES (?, ?, ?, ?, ?)'
    );
    for (const cat of INITIAL_CATEGORIES) {
      insertCat.run(cat.id, cat.name, cat.description, cat.sortOrder, cat.active ? 1 : 0);
    }
  }

  const dishCount = db.prepare('SELECT COUNT(*) as c FROM dishes').get() as { c: number };
  if (dishCount.c === 0) {
    const insertDish = db.prepare(
      `INSERT INTO dishes (
        id, name, category, description, price, is_veg, rating, review_count,
        popularity, available, stock, prep_time, spice_default, image
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const dish of SEED_MENU_DISHES) {
      insertDish.run(
        dish.id,
        dish.name,
        dish.category,
        dish.description,
        dish.price,
        dish.isVeg ? 1 : 0,
        dish.rating,
        dish.reviewCount,
        dish.popularity,
        dish.available ? 1 : 0,
        dish.stock,
        dish.prepTime,
        dish.spiceDefault,
        dish.image
      );
    }
  }

  const couponCount = db.prepare('SELECT COUNT(*) as c FROM coupons').get() as { c: number };
  if (couponCount.c === 0) {
    const insertCoupon = db.prepare(
      `INSERT INTO coupons (
        id, code, title, description, discount_type, discount_value,
        min_order_amount, max_discount, active, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertCoupon.run(
      'coup-1',
      'SPICE15',
      'Royal Feast 15% Off',
      'Save 15% up to ₹180 on orders above ₹499.',
      'percentage',
      15,
      499,
      180,
      1,
      '2027-12-31'
    );
    insertCoupon.run(
      'coup-2',
      'ROYAL100',
      'Flat ₹100 Off Dinner',
      'Instant ₹100 off on orders of ₹699 or more.',
      'flat',
      100,
      699,
      100,
      1,
      '2027-12-31'
    );
    insertCoupon.run(
      'coup-3',
      'WELCOME50',
      'First Bite Welcome Offer',
      'Enjoy ₹50 off on orders starting ₹299.',
      'flat',
      50,
      299,
      50,
      1,
      '2027-12-31'
    );
  }

  const settingsRow = db.prepare('SELECT id FROM settings WHERE id = ?').get('main');
  if (!settingsRow) {
    db.prepare('INSERT INTO settings (id, json_value) VALUES (?, ?)').run(
      'main',
      JSON.stringify(DEFAULT_SETTINGS)
    );
  }

  const reviewCount = db.prepare('SELECT COUNT(*) as c FROM reviews').get() as { c: number };
  if (reviewCount.c === 0) {
    const insertReview = db.prepare(
      `INSERT INTO reviews (id, dish_id, dish_name, customer_name, rating, comment, verified_purchase, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const now = Date.now();
    insertReview.run(
      'rev-1',
      'dish-ni-01',
      'Old Delhi Butter Chicken',
      'Ananya Deshmukh',
      5,
      'The makhani gravy has that unmistakable roasted kasuri methi aroma. Paired with Garlic Naan it tasted just like Old Delhi.',
      1,
      new Date(now - 86400000 * 6).toISOString()
    );
    insertReview.run(
      'rev-2',
      'dish-br-01',
      'Hyderabadi Kacche Gosht Dum Biryani',
      'Rohan Kulkarni',
      5,
      'Sealed handi arrived piping hot. Long saffron-tinted Basmati grains and fall-off-the-bone mutton.',
      1,
      new Date(now - 86400000 * 4).toISOString()
    );
    insertReview.run(
      'rev-3',
      'dish-si-01',
      'Mysore Ghee Roast Masala Dosa',
      'Meera Krishnan',
      5,
      'Paper-crisp dosa even on delivery, and the gun-powder chutney had authentic South Indian heat.',
      1,
      new Date(now - 86400000 * 2).toISOString()
    );
    insertReview.run(
      'rev-4',
      'dish-ds-01',
      'Warm Saffron Gulab Jamun',
      'Vikramaditya Rao',
      5,
      'Soft, warm, not overly sweet, and fragrant with real saffron and cardamom. Finished the dinner memorably.',
      1,
      new Date(now - 86400000).toISOString()
    );
  }

  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number };
  if (userCount.c === 0) {
    const insertUser = db.prepare(
      'INSERT INTO users (id, full_name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const lockedHash = 'disabled-demo-record:00';
    insertUser.run(
      'cust-seed-1',
      'Aarav Sharma',
      'aarav.sharma@example.in',
      '+91 98450 11223',
      lockedHash,
      'customer',
      new Date(Date.now() - 86400000 * 18).toISOString()
    );
    insertUser.run(
      'cust-seed-2',
      'Priya Nair',
      'priya.nair@example.in',
      '+91 99001 44556',
      lockedHash,
      'customer',
      new Date(Date.now() - 86400000 * 10).toISOString()
    );
    insertUser.run(
      'cust-seed-3',
      'Kabir Malhotra',
      'kabir.m@example.in',
      '+91 98112 77889',
      lockedHash,
      'customer',
      new Date(Date.now() - 86400000 * 3).toISOString()
    );
  }

  const orderCount = db.prepare('SELECT COUNT(*) as c FROM orders').get() as { c: number };
  if (orderCount.c === 0) {
    const insertOrder = db.prepare(
      `INSERT INTO orders (
        id, order_number, user_id, customer_name, customer_email, customer_phone,
        delivery_address, landmark, city, pincode, delivery_notes, items_json,
        subtotal, discount, coupon_code, tax, delivery_fee, total_amount,
        payment_method, payment_status, payment_reference, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const now = Date.now();
    const sampleOrders = [
      {
        id: 'ord-seed-1',
        orderNumber: 'SG-2026-1041',
        userId: 'cust-seed-1',
        customerName: 'Aarav Sharma',
        customerEmail: 'aarav.sharma@example.in',
        customerPhone: '+91 98450 11223',
        deliveryAddress: '18, HAL 2nd Stage, Indiranagar',
        landmark: 'Near CMH Park',
        city: 'Bengaluru',
        pincode: '560038',
        items: [
          { dishId: 'dish-ni-01', name: 'Old Delhi Butter Chicken', quantity: 2, unitPrice: 410, lineTotal: 820, customization: { portion: 'Regular', spiceLevel: 'Medium', toppings: [] } },
          { dishId: 'dish-ib-01', name: 'Roasted Garlic & Coriander Naan', quantity: 3, unitPrice: 95, lineTotal: 285, customization: { portion: 'Regular', spiceLevel: 'Mild', toppings: [] } },
        ],
        subtotal: 1105,
        discount: 166,
        couponCode: 'SPICE15',
        tax: 47,
        deliveryFee: 0,
        totalAmount: 986,
        paymentMethod: 'UPI',
        paymentStatus: 'Paid',
        paymentReference: 'UPI-SIM-884120',
        status: 'Delivered',
        offsetDays: 0,
      },
      {
        id: 'ord-seed-2',
        orderNumber: 'SG-2026-1042',
        userId: 'cust-seed-2',
        customerName: 'Priya Nair',
        customerEmail: 'priya.nair@example.in',
        customerPhone: '+91 99001 44556',
        deliveryAddress: '704, Palm Grove Residency, Domlur',
        landmark: 'Opposite Diamond District',
        city: 'Bengaluru',
        pincode: '560071',
        items: [
          { dishId: 'dish-br-02', name: 'Nizami Chicken Dum Biryani', quantity: 2, unitPrice: 380, lineTotal: 760, customization: { portion: 'Regular', spiceLevel: 'Medium', toppings: [] } },
          { dishId: 'dish-ds-01', name: 'Warm Saffron Gulab Jamun', quantity: 2, unitPrice: 160, lineTotal: 320, customization: { portion: 'Regular', spiceLevel: 'Mild', toppings: [] } },
        ],
        subtotal: 1080,
        discount: 100,
        couponCode: 'ROYAL100',
        tax: 49,
        deliveryFee: 0,
        totalAmount: 1029,
        paymentMethod: 'Credit Card',
        paymentStatus: 'Paid',
        paymentReference: 'CARD-SIM-449012',
        status: 'Preparing',
        offsetDays: 0,
      },
      {
        id: 'ord-seed-3',
        orderNumber: 'SG-2026-1038',
        userId: 'cust-seed-3',
        customerName: 'Kabir Malhotra',
        customerEmail: 'kabir.m@example.in',
        customerPhone: '+91 98112 77889',
        deliveryAddress: '29, 4th Cross, Koramangala 3rd Block',
        landmark: 'Near Sony World Signal',
        city: 'Bengaluru',
        pincode: '560034',
        items: [
          { dishId: 'dish-ni-03', name: '24-Hour Dal Makhani', quantity: 1, unitPrice: 310, lineTotal: 310, customization: { portion: 'Regular', spiceLevel: 'Mild', toppings: [] } },
          { dishId: 'dish-ni-02', name: 'Royal Paneer Butter Masala', quantity: 1, unitPrice: 350, lineTotal: 350, customization: { portion: 'Regular', spiceLevel: 'Medium', toppings: [] } },
          { dishId: 'dish-ib-01', name: 'Roasted Garlic & Coriander Naan', quantity: 4, unitPrice: 95, lineTotal: 380, customization: { portion: 'Regular', spiceLevel: 'Mild', toppings: [] } },
        ],
        subtotal: 1040,
        discount: 0,
        couponCode: null,
        tax: 52,
        deliveryFee: 0,
        totalAmount: 1092,
        paymentMethod: 'Cash on Delivery',
        paymentStatus: 'Paid',
        paymentReference: 'COD-1038',
        status: 'Delivered',
        offsetDays: 3,
      },
      {
        id: 'ord-seed-4',
        orderNumber: 'SG-2026-1029',
        userId: 'cust-seed-1',
        customerName: 'Aarav Sharma',
        customerEmail: 'aarav.sharma@example.in',
        customerPhone: '+91 98450 11223',
        deliveryAddress: '18, HAL 2nd Stage, Indiranagar',
        landmark: 'Near CMH Park',
        city: 'Bengaluru',
        pincode: '560038',
        items: [
          { dishId: 'dish-br-01', name: 'Hyderabadi Kacche Gosht Dum Biryani', quantity: 2, unitPrice: 460, lineTotal: 920, customization: { portion: 'Regular', spiceLevel: 'Spicy', toppings: [] } },
          { dishId: 'dish-bv-01', name: 'Alphonso Mango Lassi', quantity: 2, unitPrice: 150, lineTotal: 300, customization: { portion: 'Regular', spiceLevel: 'Mild', toppings: [] } },
        ],
        subtotal: 1220,
        discount: 100,
        couponCode: 'ROYAL100',
        tax: 56,
        deliveryFee: 0,
        totalAmount: 1176,
        paymentMethod: 'Net Banking',
        paymentStatus: 'Paid',
        paymentReference: 'NB-SIM-773190',
        status: 'Delivered',
        offsetDays: 11,
      },
    ];

    for (const o of sampleOrders) {
      const ts = new Date(now - o.offsetDays * 86400000).toISOString();
      insertOrder.run(
        o.id,
        o.orderNumber,
        o.userId,
        o.customerName,
        o.customerEmail,
        o.customerPhone,
        o.deliveryAddress,
        o.landmark,
        o.city,
        o.pincode,
        '',
        JSON.stringify(o.items),
        o.subtotal,
        o.discount,
        o.couponCode,
        o.tax,
        o.deliveryFee,
        o.totalAmount,
        o.paymentMethod,
        o.paymentStatus,
        o.paymentReference,
        o.status,
        ts,
        ts
      );
    }
  }

  const resCount = db.prepare('SELECT COUNT(*) as c FROM reservations').get() as { c: number };
  if (resCount.c === 0) {
    const insertRes = db.prepare(
      `INSERT INTO reservations (
        id, reservation_code, user_id, customer_name, email, phone,
        reservation_date, reservation_time, guests, seating_preference,
        special_requests, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const nowIso = new Date().toISOString();
    insertRes.run(
      'res-seed-1',
      'SG-TBL-401',
      'cust-seed-1',
      'Aarav Sharma',
      'aarav.sharma@example.in',
      '+91 98450 11223',
      today,
      '07:30 PM',
      4,
      'Main Dining Hall',
      'Anniversary dinner table away from entrance',
      'Confirmed',
      nowIso
    );
    insertRes.run(
      'res-seed-2',
      'SG-TBL-402',
      'cust-seed-2',
      'Priya Nair',
      'priya.nair@example.in',
      '+91 99001 44556',
      tomorrow,
      '08:30 PM',
      6,
      'Private Jaali Alcove',
      'Nut-free dessert option for 1 guest',
      'Pending',
      nowIso
    );
  }

  const notifCount = db.prepare('SELECT COUNT(*) as c FROM notifications').get() as { c: number };
  if (notifCount.c === 0) {
    const insertNotif = db.prepare(
      'INSERT INTO notifications (id, type, title, message, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const nowIso = new Date().toISOString();
    insertNotif.run(
      'notif-1',
      'order',
      'New Order SG-2026-1042',
      'Priya Nair placed an order of ₹1,029 (Credit Card).',
      0,
      nowIso
    );
    insertNotif.run(
      'notif-2',
      'reservation',
      'Reservation Request SG-TBL-402',
      'Priya Nair requested a table for 6 guests tomorrow at 08:30 PM.',
      0,
      nowIso
    );
    insertNotif.run(
      'notif-3',
      'low_stock',
      'Low Stock Alert: Amritsari Ajwaini Fish Tikka',
      'Only 4 portions remaining in kitchen inventory.',
      0,
      nowIso
    );
  }
}

// Helper mappers
export function getSettings(): WebsiteSettings {
  const row = db.prepare('SELECT json_value FROM settings WHERE id = ?').get('main') as { json_value: string } | undefined;
  if (!row) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(row.json_value) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function mapDishRow(row: Record<string, unknown>): DishItem {
  return {
    id: String(row.id),
    name: String(row.name),
    category: String(row.category) as DishItem['category'],
    description: String(row.description),
    price: Number(row.price),
    isVeg: Boolean(row.is_veg),
    rating: Number(row.rating),
    reviewCount: Number(row.review_count),
    popularity: Number(row.popularity),
    available: Boolean(row.available),
    stock: Number(row.stock),
    prepTime: String(row.prep_time),
    spiceDefault: String(row.spice_default) as DishItem['spiceDefault'],
    image: String(row.image),
  };
}

export function mapCategoryRow(row: Record<string, unknown>): MenuCategory {
  return {
    id: String(row.id),
    name: String(row.name) as MenuCategory['name'],
    description: String(row.description),
    sortOrder: Number(row.sort_order),
    active: Boolean(row.active),
  };
}

export function mapOrderRow(row: Record<string, unknown>): OrderRecord {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: row.user_id ? String(row.user_id) : null,
    customerName: String(row.customer_name),
    customerEmail: String(row.customer_email),
    customerPhone: String(row.customer_phone),
    deliveryAddress: String(row.delivery_address),
    landmark: row.landmark ? String(row.landmark) : '',
    city: String(row.city),
    pincode: String(row.pincode),
    deliveryNotes: row.delivery_notes ? String(row.delivery_notes) : '',
    items: JSON.parse(String(row.items_json)),
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    tax: Number(row.tax),
    deliveryFee: Number(row.delivery_fee),
    totalAmount: Number(row.total_amount),
    paymentMethod: String(row.payment_method) as OrderRecord['paymentMethod'],
    paymentStatus: String(row.payment_status) as OrderRecord['paymentStatus'],
    paymentReference: String(row.payment_reference),
    status: String(row.status) as OrderRecord['status'],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapReservationRow(row: Record<string, unknown>): ReservationRecord {
  return {
    id: String(row.id),
    reservationCode: String(row.reservation_code),
    userId: row.user_id ? String(row.user_id) : null,
    customerName: String(row.customer_name),
    email: String(row.email),
    phone: String(row.phone),
    reservationDate: String(row.reservation_date),
    reservationTime: String(row.reservation_time),
    guests: Number(row.guests),
    seatingPreference: String(row.seating_preference),
    specialRequests: row.special_requests ? String(row.special_requests) : '',
    status: String(row.status) as ReservationRecord['status'],
    createdAt: String(row.created_at),
  };
}

export function mapCouponRow(row: Record<string, unknown>): CouponRecord {
  return {
    id: String(row.id),
    code: String(row.code),
    title: String(row.title),
    description: String(row.description),
    discountType: String(row.discount_type) as CouponRecord['discountType'],
    discountValue: Number(row.discount_value),
    minOrderAmount: Number(row.min_order_amount),
    maxDiscount: Number(row.max_discount),
    active: Boolean(row.active),
    expiresAt: String(row.expires_at),
  };
}

export function mapReviewRow(row: Record<string, unknown>): ReviewRecord {
  return {
    id: String(row.id),
    dishId: row.dish_id ? String(row.dish_id) : null,
    dishName: row.dish_name ? String(row.dish_name) : undefined,
    customerName: String(row.customer_name),
    rating: Number(row.rating),
    comment: String(row.comment),
    verifiedPurchase: Boolean(row.verified_purchase),
    createdAt: String(row.created_at),
  };
}

export function mapNotificationRow(row: Record<string, unknown>): AdminNotification {
  return {
    id: String(row.id),
    type: String(row.type) as AdminNotification['type'],
    title: String(row.title),
    message: String(row.message),
    isRead: Boolean(row.is_read),
    createdAt: String(row.created_at),
  };
}

export function mapUserRow(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    phone: String(row.phone),
    role: String(row.role) as 'customer' | 'admin',
    createdAt: String(row.created_at),
  };
}
