import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  db,
  getSettings,
  hashPassword,
  initDatabase,
  mapCategoryRow,
  mapCouponRow,
  mapDishRow,
  mapNotificationRow,
  mapOrderRow,
  mapReservationRow,
  mapReviewRow,
  mapUserRow,
  verifyPassword,
} from './server/db.ts';
import { EXTRA_TOPPINGS, PORTION_UPCHARGES } from './src/data/menu-data.ts';
import type { OrderStatus, PaymentMethod, WebsiteSettings } from './src/types/restaurant.ts';

initDatabase();

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '4mb' }));

const RUNTIME_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface SessionPayload {
  sub: string;
  email: string;
  fullName: string;
  role: 'customer' | 'admin';
  exp: number;
}

interface AuthedRequest extends Request {
  sessionUser?: SessionPayload;
  authViaCookie?: boolean;
}

function signToken(payload: Omit<SessionPayload, 'exp'>, ttlSeconds = 60 * 60 * 24 * 7): string {
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', RUNTIME_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [encoded, sig] = parts;
    if (!encoded || !sig) return null;
    const expectedSig = crypto.createHmac('sha256', RUNTIME_SECRET).update(encoded).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  const pairs = header.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const k = pair.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

function setSessionCookie(res: Response, token: string, persistent: boolean): void {
  const maxAge = persistent ? `; Max-Age=${60 * 60 * 24 * 7}` : '';
  res.setHeader(
    'Set-Cookie',
    `sg_session=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned${maxAge}`
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    'sg_session=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0'
  );
}

function attachSession(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifyToken(token);
    if (verified) {
      req.sessionUser = verified;
      req.authViaCookie = false;
      next();
      return;
    }
  }

  const cookieToken = parseCookie(req.headers.cookie, 'sg_session');
  if (cookieToken) {
    const verified = verifyToken(cookieToken);
    if (verified) {
      req.sessionUser = verified;
      req.authViaCookie = true;
    }
  }
  next();
}

function checkCookieCsrf(req: AuthedRequest, res: Response): boolean {
  if (req.authViaCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    const requestedWith = req.headers['x-requested-with'];
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString();
    let originOk = false;
    if (origin && host) {
      try {
        originOk = new URL(origin).host === host;
      } catch {
        originOk = false;
      }
    }
    if (requestedWith !== 'SpiceGarden' && !originOk) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return false;
    }
  }
  return true;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.sessionUser) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  if (!checkCookieCsrf(req, res)) return;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.sessionUser || req.sessionUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required.' });
    return;
  }
  if (!checkCookieCsrf(req, res)) return;
  next();
}

function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/assets/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed.length < 2_500_000;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function cleanStr(val: unknown, maxLen = 300): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

app.use('/api', attachSession);

// ================= PUBLIC STOREFRONT DATA =================

app.get('/api/bootstrap', (_req, res) => {
  const settings = getSettings();
  const categories = (
    db.prepare('SELECT * FROM categories WHERE active = 1 ORDER BY sort_order ASC').all() as Record<string, unknown>[]
  ).map(mapCategoryRow);
  const dishes = (
    db.prepare('SELECT * FROM dishes ORDER BY popularity DESC').all() as Record<string, unknown>[]
  ).map(mapDishRow);
  const coupons = (
    db.prepare('SELECT * FROM coupons WHERE active = 1').all() as Record<string, unknown>[]
  ).map(mapCouponRow);
  const reviews = (
    db.prepare('SELECT * FROM reviews ORDER BY created_at DESC LIMIT 24').all() as Record<string, unknown>[]
  ).map(mapReviewRow);

  res.json({ settings, categories, dishes, coupons, reviews });
});

app.get('/api/menu', (_req, res) => {
  const categories = (
    db.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all() as Record<string, unknown>[]
  ).map(mapCategoryRow);
  const dishes = (
    db.prepare('SELECT * FROM dishes ORDER BY popularity DESC').all() as Record<string, unknown>[]
  ).map(mapDishRow);
  res.json({ categories, dishes });
});

app.get('/api/reviews', (req, res) => {
  const dishId = cleanStr(req.query.dishId, 80);
  const rows = dishId
    ? (db.prepare('SELECT * FROM reviews WHERE dish_id = ? ORDER BY created_at DESC LIMIT 20').all(dishId) as Record<string, unknown>[])
    : (db.prepare('SELECT * FROM reviews ORDER BY created_at DESC LIMIT 30').all() as Record<string, unknown>[]);
  res.json({ reviews: rows.map(mapReviewRow) });
});

app.post('/api/reviews', (req: AuthedRequest, res) => {
  const dishId = cleanStr(req.body.dishId, 80) || null;
  const rating = Number(req.body.rating);
  const comment = cleanStr(req.body.comment, 500);
  const fallbackName = cleanStr(req.body.customerName, 80);
  const customerName = req.sessionUser ? req.sessionUser.fullName : fallbackName;

  if (!customerName || customerName.length < 2) {
    res.status(400).json({ error: 'Please provide your name.' });
    return;
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    return;
  }
  if (comment.length < 6) {
    res.status(400).json({ error: 'Please write a short review (at least 6 characters).' });
    return;
  }

  let dishName: string | null = null;
  if (dishId) {
    const dishRow = db.prepare('SELECT id, name, rating, review_count FROM dishes WHERE id = ?').get(dishId) as
      | { id: string; name: string; rating: number; review_count: number }
      | undefined;
    if (!dishRow) {
      res.status(404).json({ error: 'Dish not found.' });
      return;
    }
    dishName = dishRow.name;
    const newCount = dishRow.review_count + 1;
    const newRating = Number(((dishRow.rating * dishRow.review_count + rating) / newCount).toFixed(1));
    db.prepare('UPDATE dishes SET rating = ?, review_count = ? WHERE id = ?').run(newRating, newCount, dishId);
  }

  const id = `rev-${crypto.randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT INTO reviews (id, dish_id, dish_name, customer_name, rating, comment, verified_purchase, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  ).run(id, dishId, dishName, customerName, rating, comment, req.sessionUser ? 1 : 0, createdAt);

  res.status(201).json({
    review: {
      id,
      dishId,
      dishName: dishName ?? undefined,
      customerName,
      rating,
      comment,
      verifiedPurchase: Boolean(req.sessionUser),
      createdAt,
    },
  });
});

app.post('/api/coupons/validate', (req, res) => {
  const code = cleanStr(req.body.code, 40).toUpperCase();
  const subtotal = Number(req.body.subtotal) || 0;
  if (!code) {
    res.status(400).json({ error: 'Please enter a coupon code.' });
    return;
  }
  const row = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ?').get(code) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Invalid coupon code.' });
    return;
  }
  const coupon = mapCouponRow(row);
  if (!coupon.active) {
    res.status(400).json({ error: 'This coupon is currently inactive.' });
    return;
  }
  if (coupon.expiresAt && coupon.expiresAt < new Date().toISOString().slice(0, 10)) {
    res.status(400).json({ error: 'This coupon has expired.' });
    return;
  }
  if (subtotal < coupon.minOrderAmount) {
    res.status(400).json({
      error: `Minimum order amount of ₹${coupon.minOrderAmount} required for ${coupon.code}.`,
    });
    return;
  }

  const rawDiscount =
    coupon.discountType === 'percentage'
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;
  const discount = Math.min(rawDiscount, coupon.maxDiscount, subtotal);

  res.json({ coupon, discount });
});

// ================= CUSTOMER AUTH =================

app.get('/api/auth/me', (req: AuthedRequest, res) => {
  if (!req.sessionUser) {
    res.json({ user: null });
    return;
  }
  if (req.sessionUser.role === 'admin') {
    res.json({
      user: {
        id: req.sessionUser.sub,
        fullName: req.sessionUser.fullName,
        email: req.sessionUser.email,
        phone: '',
        role: 'admin',
        createdAt: '',
      },
    });
    return;
  }
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(req.sessionUser.sub) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.json({ user: null });
    return;
  }
  res.json({ user: mapUserRow(row) });
});

app.post('/api/auth/register', (req, res) => {
  const fullName = cleanStr(req.body.fullName, 100);
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const phone = cleanStr(req.body.phone, 24);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (fullName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!/^[+\d\s()-]{8,20}$/.test(phone)) {
    res.status(400).json({ error: 'Please enter a valid mobile number.' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const id = `cust-${crypto.randomUUID().slice(0, 12)}`;
  const createdAt = new Date().toISOString();
  const passwordHash = hashPassword(password);

  db.prepare(
    'INSERT INTO users (id, full_name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, fullName, email, phone, passwordHash, 'customer', createdAt);

  const token = signToken({ sub: id, email, fullName, role: 'customer' });
  setSessionCookie(res, token, true);
  res.status(201).json({
    token,
    user: { id, fullName, email, phone, role: 'customer', createdAt },
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const rememberMe = Boolean(req.body.rememberMe);

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const row = db.prepare('SELECT * FROM users WHERE LOWER(email) = ? AND role = ?').get(email, 'customer') as
    | Record<string, unknown>
    | undefined;
  if (!row || !verifyPassword(password, String(row.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const user = mapUserRow(row);
  const token = signToken({ sub: user.id, email: user.email, fullName: user.fullName, role: 'customer' });
  setSessionCookie(res, token, rememberMe);
  res.json({ token, user });
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const role = req.body.role === 'admin' ? 'admin' : 'customer';
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const userRow = db
    .prepare('SELECT id, email FROM users WHERE LOWER(email) = ? AND role = ?')
    .get(email, role) as { id: string; email: string } | undefined;

  if (!userRow) {
    res.json({
      ok: true,
      message: 'If an account matches this email, password reset instructions have been issued.',
    });
    return;
  }

  const code = String(crypto.randomInt(100000, 999999));
  const tokenHash = crypto.createHash('sha256').update(code).digest('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  db.prepare(
    'INSERT INTO password_resets (id, email, role, token_hash, expires_at, used) VALUES (?, ?, ?, ?, ?, 0)'
  ).run(crypto.randomUUID(), email, role, tokenHash, expiresAt);

  res.json({
    ok: true,
    message: 'A 6-digit verification code has been generated for demo recovery.',
    demoResetCode: code,
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const role = req.body.role === 'admin' ? 'admin' : 'customer';
  const code = cleanStr(req.body.code, 12);
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  if (!isValidEmail(email) || !code || newPassword.length < 8) {
    res.status(400).json({ error: 'Valid email, 6-digit code, and 8+ character password are required.' });
    return;
  }

  const tokenHash = crypto.createHash('sha256').update(code).digest('hex');
  const resetRow = db
    .prepare(
      'SELECT * FROM password_resets WHERE LOWER(email) = ? AND role = ? AND token_hash = ? AND used = 0 ORDER BY expires_at DESC LIMIT 1'
    )
    .get(email, role, tokenHash) as Record<string, unknown> | undefined;

  if (!resetRow || String(resetRow.expires_at) < new Date().toISOString()) {
    res.status(400).json({ error: 'Invalid or expired verification code.' });
    return;
  }

  const newHash = hashPassword(newPassword);
  db.prepare('UPDATE users SET password_hash = ? WHERE LOWER(email) = ? AND role = ?').run(newHash, email, role);
  db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(String(resetRow.id));

  res.json({ ok: true, message: 'Password updated successfully. You may now sign in.' });
});

// ================= ORDERS & CHECKOUT =================

app.post('/api/orders', (req: AuthedRequest, res) => {
  if (!checkCookieCsrf(req, res)) return;

  const settings = getSettings();
  const customerName = cleanStr(req.body.customerName, 100);
  const customerEmail = cleanStr(req.body.customerEmail, 160).toLowerCase();
  const customerPhone = cleanStr(req.body.customerPhone, 24);
  const deliveryAddress = cleanStr(req.body.deliveryAddress, 240);
  const landmark = cleanStr(req.body.landmark, 120);
  const city = cleanStr(req.body.city, 80);
  const pincode = cleanStr(req.body.pincode, 12);
  const deliveryNotes = cleanStr(req.body.deliveryNotes, 240);
  const couponCode = cleanStr(req.body.couponCode, 40).toUpperCase() || null;
  const paymentMethod = cleanStr(req.body.paymentMethod, 40) as PaymentMethod;
  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];

  const validMethods: PaymentMethod[] = ['UPI', 'Credit Card', 'Debit Card', 'Net Banking', 'Cash on Delivery'];
  if (!validMethods.includes(paymentMethod)) {
    res.status(400).json({ error: 'Invalid payment method selected.' });
    return;
  }
  if (customerName.length < 2 || !isValidEmail(customerEmail) || customerPhone.length < 8) {
    res.status(400).json({ error: 'Please provide valid contact details.' });
    return;
  }
  if (deliveryAddress.length < 6 || city.length < 2 || !/^\d{5,6}$/.test(pincode)) {
    res.status(400).json({ error: 'Please provide a complete delivery address and 6-digit pincode.' });
    return;
  }
  if (rawItems.length === 0) {
    res.status(400).json({ error: 'Your cart is empty.' });
    return;
  }

  try {
    db.exec('BEGIN IMMEDIATE');

    const verifiedItems: {
      dishId: string;
      name: string;
      quantity: number;
      unitPrice: number;
      lineTotal: number;
      customization: {
        portion: 'Regular' | 'Large' | 'Family Pack';
        spiceLevel: 'Mild' | 'Medium' | 'Spicy' | 'Extra Hot';
        toppings: string[];
        notes?: string;
      };
    }[] = [];

    let subtotal = 0;

    for (const raw of rawItems) {
      const dishId = cleanStr(raw?.dishId, 80);
      const quantity = Number(raw?.quantity);
      if (!dishId || !Number.isInteger(quantity) || quantity < 1 || quantity > 30) {
        throw new Error('INVALID_ITEM');
      }

      const dishRow = db.prepare('SELECT * FROM dishes WHERE id = ?').get(dishId) as Record<string, unknown> | undefined;
      if (!dishRow) {
        throw new Error(`DISH_NOT_FOUND:${dishId}`);
      }
      const dish = mapDishRow(dishRow);
      if (!dish.available || dish.stock < quantity) {
        throw new Error(`INSUFFICIENT_STOCK:${dish.name}`);
      }

      const portionRaw = cleanStr(raw?.customization?.portion, 24);
      const portion: 'Regular' | 'Large' | 'Family Pack' =
        portionRaw === 'Large' || portionRaw === 'Family Pack' ? portionRaw : 'Regular';
      const spiceRaw = cleanStr(raw?.customization?.spiceLevel, 24);
      const spiceLevel: 'Mild' | 'Medium' | 'Spicy' | 'Extra Hot' =
        spiceRaw === 'Mild' || spiceRaw === 'Medium' || spiceRaw === 'Spicy' || spiceRaw === 'Extra Hot'
          ? spiceRaw
          : dish.spiceDefault;
      const requestedToppings = Array.isArray(raw?.customization?.toppings)
        ? raw.customization.toppings.map((t: unknown) => cleanStr(t, 80)).filter(Boolean)
        : [];
      const validToppings = EXTRA_TOPPINGS.filter((t) => requestedToppings.includes(t.label));
      const toppingsPrice = validToppings.reduce((sum, t) => sum + t.price, 0);
      const unitPrice = dish.price + PORTION_UPCHARGES[portion] + toppingsPrice;
      const lineTotal = unitPrice * quantity;
      subtotal += lineTotal;

      const newStock = dish.stock - quantity;
      db.prepare('UPDATE dishes SET stock = ?, available = ?, popularity = popularity + 1 WHERE id = ?').run(
        newStock,
        newStock > 0 ? 1 : 0,
        dish.id
      );

      if (newStock <= settings.lowStockThreshold) {
        db.prepare(
          'INSERT INTO notifications (id, type, title, message, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)'
        ).run(
          `notif-${crypto.randomUUID().slice(0, 8)}`,
          'low_stock',
          `Low Stock Alert: ${dish.name}`,
          newStock === 0
            ? `${dish.name} is now out of stock.`
            : `Only ${newStock} portion(s) remaining in kitchen inventory.`,
          new Date().toISOString()
        );
      }

      verifiedItems.push({
        dishId: dish.id,
        name: dish.name,
        quantity,
        unitPrice,
        lineTotal,
        customization: {
          portion,
          spiceLevel,
          toppings: validToppings.map((t) => t.label),
          notes: cleanStr(raw?.customization?.notes, 160),
        },
      });
    }

    if (subtotal < settings.minOrderAmount) {
      throw new Error(`MIN_ORDER:${settings.minOrderAmount}`);
    }

    let discount = 0;
    let appliedCoupon: string | null = null;
    if (couponCode) {
      const couponRow = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1').get(couponCode) as
        | Record<string, unknown>
        | undefined;
      if (couponRow) {
        const coupon = mapCouponRow(couponRow);
        if (subtotal >= coupon.minOrderAmount) {
          const rawDiscount =
            coupon.discountType === 'percentage'
              ? Math.round((subtotal * coupon.discountValue) / 100)
              : coupon.discountValue;
          discount = Math.min(rawDiscount, coupon.maxDiscount, subtotal);
          appliedCoupon = coupon.code;
        }
      }
    }

    const discountedSubtotal = Math.max(0, subtotal - discount);
    const tax = Math.round((discountedSubtotal * settings.taxRatePercent) / 100);
    const deliveryFee = subtotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryFee;
    const totalAmount = discountedSubtotal + tax + deliveryFee;

    const id = `ord-${crypto.randomUUID().slice(0, 10)}`;
    const orderNumber = `SG-${new Date().getFullYear()}-${crypto.randomInt(1100, 9999)}`;
    const nowIso = new Date().toISOString();
    const isCod = paymentMethod === 'Cash on Delivery';
    const paymentStatus = isCod ? 'COD Due' : 'Paid';
    const paymentReference = `${isCod ? 'COD' : 'SIM'}-${crypto.randomInt(100000, 999999)}`;

    db.prepare(
      `INSERT INTO orders (
        id, order_number, user_id, customer_name, customer_email, customer_phone,
        delivery_address, landmark, city, pincode, delivery_notes, items_json,
        subtotal, discount, coupon_code, tax, delivery_fee, total_amount,
        payment_method, payment_status, payment_reference, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      orderNumber,
      req.sessionUser?.role === 'customer' ? req.sessionUser.sub : null,
      customerName,
      customerEmail,
      customerPhone,
      deliveryAddress,
      landmark,
      city,
      pincode,
      deliveryNotes,
      JSON.stringify(verifiedItems),
      subtotal,
      discount,
      appliedCoupon,
      tax,
      deliveryFee,
      totalAmount,
      paymentMethod,
      paymentStatus,
      paymentReference,
      'Placed',
      nowIso,
      nowIso
    );

    db.prepare(
      'INSERT INTO notifications (id, type, title, message, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)'
    ).run(
      `notif-${crypto.randomUUID().slice(0, 8)}`,
      'order',
      `New Order ${orderNumber}`,
      `${customerName} placed an order of ₹${totalAmount} via ${paymentMethod}.`,
      nowIso
    );

    db.exec('COMMIT');

    const createdRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ order: mapOrderRow(createdRow) });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    const msg = err instanceof Error ? err.message : 'ORDER_FAILED';
    if (msg.startsWith('INSUFFICIENT_STOCK:')) {
      res.status(409).json({ error: `${msg.split(':')[1]} does not have enough stock available.` });
      return;
    }
    if (msg.startsWith('MIN_ORDER:')) {
      res.status(400).json({ error: `Minimum order amount is ₹${msg.split(':')[1]}.` });
      return;
    }
    if (msg === 'INVALID_ITEM' || msg.startsWith('DISH_NOT_FOUND:')) {
      res.status(400).json({ error: 'One or more menu items could not be verified.' });
      return;
    }
    res.status(500).json({ error: 'Unable to process order at this time.' });
  }
});

app.get('/api/orders/my', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.sessionUser!.sub;
  const email = req.sessionUser!.email;
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? OR LOWER(customer_email) = ? ORDER BY created_at DESC LIMIT 50')
    .all(userId, email.toLowerCase()) as Record<string, unknown>[];
  res.json({ orders: rows.map(mapOrderRow) });
});

app.get('/api/orders/track/:orderNumber', (req, res) => {
  const orderNumber = cleanStr(req.params.orderNumber, 40).toUpperCase();
  const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?').get(orderNumber) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Order number not found.' });
    return;
  }
  const order = mapOrderRow(row);
  res.json({
    order: {
      orderNumber: order.orderNumber,
      status: order.status,
      items: order.items,
      subtotal: order.subtotal,
      discount: order.discount,
      tax: order.tax,
      deliveryFee: order.deliveryFee,
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      city: order.city,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    },
  });
});

// ================= RESERVATIONS =================

app.get('/api/reservations/availability', (req, res) => {
  const date = cleanStr(req.query.date, 20);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    res.status(400).json({ error: 'Valid YYYY-MM-DD date required.' });
    return;
  }
  const rows = db
    .prepare(
      "SELECT reservation_time, SUM(guests) as booked_guests FROM reservations WHERE reservation_date = ? AND status != 'Cancelled' GROUP BY reservation_time"
    )
    .all(date) as { reservation_time: string; booked_guests: number }[];
  res.json({ date, slots: rows });
});

app.get('/api/reservations/my', requireAuth, (req: AuthedRequest, res) => {
  const userId = req.sessionUser!.sub;
  const email = req.sessionUser!.email;
  const rows = db
    .prepare('SELECT * FROM reservations WHERE user_id = ? OR LOWER(email) = ? ORDER BY reservation_date DESC LIMIT 30')
    .all(userId, email.toLowerCase()) as Record<string, unknown>[];
  res.json({ reservations: rows.map(mapReservationRow) });
});

app.post('/api/reservations', (req: AuthedRequest, res) => {
  if (!checkCookieCsrf(req, res)) return;

  const customerName = cleanStr(req.body.customerName, 100);
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const phone = cleanStr(req.body.phone, 24);
  const reservationDate = cleanStr(req.body.reservationDate, 20);
  const reservationTime = cleanStr(req.body.reservationTime, 24);
  const guests = Number(req.body.guests);
  const seatingPreference = cleanStr(req.body.seatingPreference, 60) || 'Main Dining Hall';
  const specialRequests = cleanStr(req.body.specialRequests, 300);

  if (customerName.length < 2 || !isValidEmail(email) || phone.length < 8) {
    res.status(400).json({ error: 'Please provide valid name, email, and mobile number.' });
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(reservationDate)) {
    res.status(400).json({ error: 'Please select a valid reservation date.' });
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  if (reservationDate < today) {
    res.status(400).json({ error: 'Reservations cannot be booked for past dates.' });
    return;
  }
  if (!reservationTime || !Number.isInteger(guests) || guests < 1 || guests > 16) {
    res.status(400).json({ error: 'Please select a valid time slot and guest count (1–16).' });
    return;
  }

  const id = `res-${crypto.randomUUID().slice(0, 10)}`;
  const reservationCode = `SG-TBL-${crypto.randomInt(100, 999)}`;
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO reservations (
      id, reservation_code, user_id, customer_name, email, phone,
      reservation_date, reservation_time, guests, seating_preference,
      special_requests, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    reservationCode,
    req.sessionUser?.role === 'customer' ? req.sessionUser.sub : null,
    customerName,
    email,
    phone,
    reservationDate,
    reservationTime,
    guests,
    seatingPreference,
    specialRequests,
    'Pending',
    createdAt
  );

  db.prepare(
    'INSERT INTO notifications (id, type, title, message, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)'
  ).run(
    `notif-${crypto.randomUUID().slice(0, 8)}`,
    'reservation',
    `New Table Request ${reservationCode}`,
    `${customerName} requested a table for ${guests} on ${reservationDate} at ${reservationTime}.`,
    createdAt
  );

  const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ reservation: mapReservationRow(row) });
});

app.post('/api/contact', (req, res) => {
  const name = cleanStr(req.body.name, 100);
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const phone = cleanStr(req.body.phone, 24);
  const subject = cleanStr(req.body.subject, 120) || 'General Inquiry';
  const message = cleanStr(req.body.message, 1000);

  if (name.length < 2 || !isValidEmail(email) || message.length < 8) {
    res.status(400).json({ error: 'Please complete your name, email, and message.' });
    return;
  }

  const id = `msg-${crypto.randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT INTO contact_messages (id, name, email, phone, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, name, email, phone, subject, message, createdAt);

  db.prepare(
    'INSERT INTO notifications (id, type, title, message, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)'
  ).run(
    `notif-${crypto.randomUUID().slice(0, 8)}`,
    'contact',
    `New Inquiry: ${subject}`,
    `${name} (${email}) sent a contact message.`,
    createdAt
  );

  res.status(201).json({ ok: true, message: 'Thank you! Our team will get back to you shortly.' });
});

// ================= OWNER ADMIN AUTHENTICATION =================

app.get('/api/admin/bootstrap-status', (_req, res) => {
  const envConfigured = Boolean(process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim());
  const dbAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  res.json({
    needsSetup: !envConfigured && !dbAdmin,
    envConfigured,
  });
});

app.post('/api/admin/setup', (req, res) => {
  const envConfigured = Boolean(process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim());
  const existingAdmin = db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").get();
  if (envConfigured || existingAdmin) {
    res.status(403).json({ error: 'Owner admin account has already been configured.' });
    return;
  }

  const fullName = cleanStr(req.body.fullName, 100) || 'Spice Garden Owner';
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || password.length < 8) {
    res.status(400).json({ error: 'Valid owner email and an 8+ character password are required.' });
    return;
  }

  const conflict = db.prepare('SELECT id FROM users WHERE LOWER(email) = ?').get(email);
  if (conflict) {
    res.status(409).json({ error: 'This email is already used by a customer account.' });
    return;
  }

  const id = `admin-${crypto.randomUUID().slice(0, 10)}`;
  const createdAt = new Date().toISOString();
  const passwordHash = hashPassword(password);

  db.prepare(
    'INSERT INTO users (id, full_name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, fullName, email, '', passwordHash, 'admin', createdAt);

  const token = signToken({ sub: id, email, fullName, role: 'admin' });
  setSessionCookie(res, token, true);
  res.status(201).json({
    token,
    admin: { id, fullName, email, phone: '', role: 'admin', createdAt },
  });
});

app.post('/api/admin/login', (req, res) => {
  const email = cleanStr(req.body.email, 160).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ error: 'Admin email and password are required.' });
    return;
  }

  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPass = process.env.ADMIN_PASSWORD?.trim();

  if (envEmail && envPass) {
    const emailMatches = email === envEmail;
    const passBuf = Buffer.from(password);
    const envBuf = Buffer.from(envPass);
    const passMatches = passBuf.length === envBuf.length && crypto.timingSafeEqual(passBuf, envBuf);
    if (!emailMatches || !passMatches) {
      res.status(401).json({ error: 'Invalid owner credentials.' });
      return;
    }
    const token = signToken({ sub: 'env-owner-admin', email: envEmail, fullName: 'Spice Garden Owner', role: 'admin' });
    setSessionCookie(res, token, true);
    res.json({
      token,
      admin: {
        id: 'env-owner-admin',
        fullName: 'Spice Garden Owner',
        email: envEmail,
        phone: '',
        role: 'admin',
        createdAt: new Date().toISOString(),
      },
    });
    return;
  }

  const row = db.prepare("SELECT * FROM users WHERE LOWER(email) = ? AND role = 'admin'").get(email) as
    | Record<string, unknown>
    | undefined;
  if (!row || !verifyPassword(password, String(row.password_hash))) {
    res.status(401).json({ error: 'Invalid administrator email or password.' });
    return;
  }

  const admin = mapUserRow(row);
  const token = signToken({ sub: admin.id, email: admin.email, fullName: admin.fullName, role: 'admin' });
  setSessionCookie(res, token, true);
  res.json({ token, admin });
});

// ================= ADMIN DASHBOARD APIs =================

app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
  const settings = getSettings();
  const dishes = (db.prepare('SELECT * FROM dishes ORDER BY popularity DESC').all() as Record<string, unknown>[]).map(
    mapDishRow
  );
  const categories = (
    db.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all() as Record<string, unknown>[]
  ).map(mapCategoryRow);
  const orders = (db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Record<string, unknown>[]).map(
    mapOrderRow
  );
  const reservations = (
    db.prepare('SELECT * FROM reservations ORDER BY reservation_date DESC, created_at DESC').all() as Record<
      string,
      unknown
    >[]
  ).map(mapReservationRow);
  const customers = (
    db.prepare("SELECT * FROM users WHERE role = 'customer' ORDER BY created_at DESC").all() as Record<string, unknown>[]
  ).map(mapUserRow);
  const coupons = (db.prepare('SELECT * FROM coupons ORDER BY code ASC').all() as Record<string, unknown>[]).map(
    mapCouponRow
  );
  const notifications = (
    db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 40').all() as Record<string, unknown>[]
  ).map(mapNotificationRow);

  // Analytics calculations
  const nonCancelled = orders.filter((o) => o.status !== 'Cancelled');
  const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrders = orders.filter((o) => ['Placed', 'Confirmed', 'Preparing', 'Out for Delivery'].includes(o.status)).length;
  const completedOrders = orders.filter((o) => o.status === 'Delivered').length;

  const now = Date.now();
  const todayStr = new Date().toISOString().slice(0, 10);
  const weekCutoff = now - 7 * 86400000;
  const monthCutoff = now - 30 * 86400000;

  const dailySales = nonCancelled
    .filter((o) => o.createdAt.slice(0, 10) === todayStr)
    .reduce((s, o) => s + o.totalAmount, 0);
  const weeklySales = nonCancelled
    .filter((o) => new Date(o.createdAt).getTime() >= weekCutoff)
    .reduce((s, o) => s + o.totalAmount, 0);
  const monthlySales = nonCancelled
    .filter((o) => new Date(o.createdAt).getTime() >= monthCutoff)
    .reduce((s, o) => s + o.totalAmount, 0);

  // Best sellers map
  const dishSalesMap = new Map<string, { dishId: string; name: string; units: number; revenue: number }>();
  for (const ord of nonCancelled) {
    for (const item of ord.items) {
      const existing = dishSalesMap.get(item.dishId) || {
        dishId: item.dishId,
        name: item.name,
        units: 0,
        revenue: 0,
      };
      existing.units += item.quantity;
      existing.revenue += item.lineTotal;
      dishSalesMap.set(item.dishId, existing);
    }
  }
  const bestSellers = Array.from(dishSalesMap.values())
    .sort((a, b) => b.units - a.units)
    .slice(0, 8);

  const lowStockDishes = dishes.filter((d) => d.stock <= settings.lowStockThreshold);

  res.json({
    stats: {
      totalOrders: orders.length,
      totalCustomers: customers.length,
      totalReservations: reservations.length,
      totalRevenue,
      pendingOrders,
      completedOrders,
      dailySales,
      weeklySales,
      monthlySales,
    },
    bestSellers,
    lowStockDishes,
    settings,
    dishes,
    categories,
    orders,
    reservations,
    customers,
    coupons,
    notifications,
  });
});

app.post('/api/admin/dishes', requireAdmin, (req, res) => {
  const name = cleanStr(req.body.name, 120);
  const category = cleanStr(req.body.category, 60);
  const description = cleanStr(req.body.description, 400);
  const price = Number(req.body.price);
  const isVeg = Boolean(req.body.isVeg);
  const stock = Math.max(0, Math.floor(Number(req.body.stock) || 20));
  const available = req.body.available !== false && stock > 0;
  const prepTime = cleanStr(req.body.prepTime, 30) || '18 mins';
  const spiceDefault = cleanStr(req.body.spiceDefault, 20) || 'Medium';
  const image = cleanStr(req.body.image, 2_500_000);

  if (name.length < 2 || !category || !Number.isFinite(price) || price <= 0) {
    res.status(400).json({ error: 'Dish name, category, and positive price are required.' });
    return;
  }
  if (!isValidImageUrl(image)) {
    res.status(400).json({ error: 'Please provide a valid image URL or uploaded PNG/JPG image.' });
    return;
  }

  const id = `dish-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO dishes (
      id, name, category, description, price, is_veg, rating, review_count,
      popularity, available, stock, prep_time, spice_default, image
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, name, category, description, price, isVeg ? 1 : 0, 4.7, 1, 80, available ? 1 : 0, stock, prepTime, spiceDefault, image);

  const row = db.prepare('SELECT * FROM dishes WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ dish: mapDishRow(row) });
});

app.patch('/api/admin/dishes/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const existing = db.prepare('SELECT * FROM dishes WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Dish not found.' });
    return;
  }
  const current = mapDishRow(existing);

  const name = req.body.name !== undefined ? cleanStr(req.body.name, 120) : current.name;
  const category = req.body.category !== undefined ? cleanStr(req.body.category, 60) : current.category;
  const description = req.body.description !== undefined ? cleanStr(req.body.description, 400) : current.description;
  const price = req.body.price !== undefined ? Number(req.body.price) : current.price;
  const isVeg = req.body.isVeg !== undefined ? Boolean(req.body.isVeg) : current.isVeg;
  const stock = req.body.stock !== undefined ? Math.max(0, Math.floor(Number(req.body.stock))) : current.stock;
  const available = req.body.available !== undefined ? Boolean(req.body.available) : current.available;
  const image = req.body.image !== undefined ? cleanStr(req.body.image, 2_500_000) : current.image;

  if (!name || !Number.isFinite(price) || price <= 0) {
    res.status(400).json({ error: 'Invalid dish name or price.' });
    return;
  }
  if (!isValidImageUrl(image)) {
    res.status(400).json({ error: 'Invalid dish image URL.' });
    return;
  }

  db.prepare(
    `UPDATE dishes SET name = ?, category = ?, description = ?, price = ?, is_veg = ?, stock = ?, available = ?, image = ? WHERE id = ?`
  ).run(name, category, description, price, isVeg ? 1 : 0, stock, available ? 1 : 0, image, id);

  const updated = db.prepare('SELECT * FROM dishes WHERE id = ?').get(id) as Record<string, unknown>;
  res.json({ dish: mapDishRow(updated) });
});

app.delete('/api/admin/dishes/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  db.prepare('DELETE FROM dishes WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const name = cleanStr(req.body.name, 60);
  const description = cleanStr(req.body.description, 240);
  if (name.length < 2) {
    res.status(400).json({ error: 'Category name is required.' });
    return;
  }
  const maxRow = db.prepare('SELECT MAX(sort_order) as m FROM categories').get() as { m: number | null };
  const id = `cat-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare('INSERT INTO categories (id, name, description, sort_order, active) VALUES (?, ?, ?, ?, 1)').run(
    id,
    name,
    description,
    (maxRow.m ?? 0) + 1
  );
  const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({ category: mapCategoryRow(row) });
});

app.patch('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const active = req.body.active !== undefined ? (req.body.active ? 1 : 0) : undefined;
  const description = req.body.description !== undefined ? cleanStr(req.body.description, 240) : undefined;
  if (active !== undefined) {
    db.prepare('UPDATE categories SET active = ? WHERE id = ?').run(active, id);
  }
  if (description !== undefined) {
    db.prepare('UPDATE categories SET description = ? WHERE id = ?').run(description, id);
  }
  const row = db.prepare('SELECT * FROM categories WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Category not found.' });
    return;
  }
  res.json({ category: mapCategoryRow(row) });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const status = cleanStr(req.body.status, 40) as OrderStatus;
  const paymentStatus = req.body.paymentStatus ? cleanStr(req.body.paymentStatus, 24) : undefined;

  const validStatuses: OrderStatus[] = [
    'Placed',
    'Confirmed',
    'Preparing',
    'Out for Delivery',
    'Delivered',
    'Cancelled',
  ];
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }

  const nowIso = new Date().toISOString();
  if (paymentStatus) {
    db.prepare('UPDATE orders SET status = ?, payment_status = ?, updated_at = ? WHERE id = ?').run(
      status,
      paymentStatus,
      nowIso,
      id
    );
  } else {
    db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, nowIso, id);
  }
  const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order: mapOrderRow(row) });
});

app.patch('/api/admin/reservations/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const status = cleanStr(req.body.status, 24);
  if (!['Pending', 'Confirmed', 'Seated', 'Cancelled'].includes(status)) {
    res.status(400).json({ error: 'Invalid reservation status.' });
    return;
  }
  db.prepare('UPDATE reservations SET status = ? WHERE id = ?').run(status, id);
  const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Reservation not found.' });
    return;
  }
  res.json({ reservation: mapReservationRow(row) });
});

app.post('/api/admin/coupons', requireAdmin, (req, res) => {
  const code = cleanStr(req.body.code, 30).toUpperCase();
  const title = cleanStr(req.body.title, 100);
  const description = cleanStr(req.body.description, 240);
  const discountType = req.body.discountType === 'percentage' ? 'percentage' : 'flat';
  const discountValue = Number(req.body.discountValue);
  const minOrderAmount = Number(req.body.minOrderAmount) || 0;
  const maxDiscount = Number(req.body.maxDiscount) || discountValue;
  const expiresAt = cleanStr(req.body.expiresAt, 20) || '2027-12-31';

  if (code.length < 3 || !title || !Number.isFinite(discountValue) || discountValue <= 0) {
    res.status(400).json({ error: 'Valid coupon code, title, and discount value are required.' });
    return;
  }

  const id = `coup-${crypto.randomUUID().slice(0, 8)}`;
  try {
    db.prepare(
      `INSERT INTO coupons (id, code, title, description, discount_type, discount_value, min_order_amount, max_discount, active, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
    ).run(id, code, title, description, discountType, discountValue, minOrderAmount, maxDiscount, expiresAt);
    const row = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id) as Record<string, unknown>;
    res.status(201).json({ coupon: mapCouponRow(row) });
  } catch {
    res.status(409).json({ error: 'Coupon code already exists.' });
  }
});

app.patch('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  const active = Boolean(req.body.active);
  db.prepare('UPDATE coupons SET active = ? WHERE id = ?').run(active ? 1 : 0, id);
  const row = db.prepare('SELECT * FROM coupons WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  res.json({ coupon: mapCouponRow(row) });
});

app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const id = cleanStr(req.params.id, 80);
  db.prepare('DELETE FROM coupons WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/notifications/mark-read', requireAdmin, (_req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1').run();
  res.json({ ok: true });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const current = getSettings();
  const nextSettings: WebsiteSettings = {
    restaurantName: cleanStr(req.body.restaurantName, 80) || current.restaurantName,
    tagline: cleanStr(req.body.tagline, 160) || current.tagline,
    address: cleanStr(req.body.address, 240) || current.address,
    phone: cleanStr(req.body.phone, 30) || current.phone,
    email: cleanStr(req.body.email, 120) || current.email,
    whatsappNumber: cleanStr(req.body.whatsappNumber, 24) || current.whatsappNumber,
    openingHoursWeekday: cleanStr(req.body.openingHoursWeekday, 60) || current.openingHoursWeekday,
    openingHoursWeekend: cleanStr(req.body.openingHoursWeekend, 60) || current.openingHoursWeekend,
    deliveryFee: Math.max(0, Number(req.body.deliveryFee ?? current.deliveryFee)),
    freeDeliveryThreshold: Math.max(0, Number(req.body.freeDeliveryThreshold ?? current.freeDeliveryThreshold)),
    minOrderAmount: Math.max(0, Number(req.body.minOrderAmount ?? current.minOrderAmount)),
    taxRatePercent: Math.max(0, Math.min(28, Number(req.body.taxRatePercent ?? current.taxRatePercent))),
    lowStockThreshold: Math.max(1, Number(req.body.lowStockThreshold ?? current.lowStockThreshold)),
  };

  db.prepare('UPDATE settings SET json_value = ? WHERE id = ?').run(JSON.stringify(nextSettings), 'main');
  res.json({ settings: nextSettings });
});

// ================= VITE & STATIC SERVING =================

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Spice Garden server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
