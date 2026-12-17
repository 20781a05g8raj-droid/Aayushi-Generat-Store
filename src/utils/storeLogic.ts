import type {
  CartItem,
  CheckoutFormInput,
  DeliveryMethod,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  ProductCategory,
  ProductFormInput,
} from '../types/store';

export const STORE_NAME = 'Aayushi General';
export const STORE_PHONE_DISPLAY = '+977 9806812588';
export const STORE_WHATSAPP_DIGITS = '9779806812588';
export const STORE_ADDRESS = 'Adarshnagar Main Road, Birgunj, Parsa, Nepal';
export const STORE_HOURS = 'Sun – Fri: 9:00 AM – 8:00 PM · Sat: 10:00 AM – 6:00 PM';
export const BOOTSTRAPPED_ADMIN_EMAIL = '20781a05g8raj@gmail.com';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Notebooks',
  'Pens & Writing',
  'Art Supplies',
  'Desk Essentials',
];

export const BIRGUNJ_DELIVERY_AREAS = [
  'Adarshnagar',
  'Ghantaghar',
  'Maisthan',
  'Panitanki',
  'Shreepur',
  'Reshamkothi',
  'Murli',
  'Powerhouse Chowk',
  'Pratima Chowk',
  'Alau / Dry Port Road',
  'Birgunj Sub-Metro (Other)',
];

export interface DeliveryOptionMeta {
  id: DeliveryMethod;
  label: string;
  eta: string;
  feeNpr: number;
  freeThresholdNpr: number | null;
  description: string;
}

export const DELIVERY_OPTIONS: Record<DeliveryMethod, DeliveryOptionMeta> = {
  birgunj_express: {
    id: 'birgunj_express',
    label: 'Birgunj Express Delivery',
    eta: '2 – 4 hours within Birgunj',
    feeNpr: 120,
    freeThresholdNpr: 2500,
    description: 'Priority local rider dispatch across Birgunj with live WhatsApp coordination.',
  },
  birgunj_standard: {
    id: 'birgunj_standard',
    label: 'Birgunj Standard Delivery',
    eta: 'Same-day / Next morning',
    feeNpr: 60,
    freeThresholdNpr: 1500,
    description: 'Reliable door-to-door stationery delivery across all Birgunj wards.',
  },
  store_pickup: {
    id: 'store_pickup',
    label: 'Store Pickup — Adarshnagar',
    eta: 'Ready in 30 minutes',
    feeNpr: 0,
    freeThresholdNpr: 0,
    description: 'Collect packed order directly from Aayushi General, Adarshnagar Main Road.',
  },
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: 'Cash on Delivery (Birgunj)',
  whatsapp_esewa_khalti: 'eSewa / Khalti / Fonepay via WhatsApp',
  store_pay: 'Pay at Store Counter',
};

export interface OrderStageMeta {
  status: Exclude<OrderStatus, 'cancelled'>;
  label: string;
  shortLabel: string;
  description: string;
}

export const ORDER_STATUS_STAGES: OrderStageMeta[] = [
  {
    status: 'received',
    label: 'Order Received',
    shortLabel: 'Received',
    description: 'Order logged in Aayushi General inventory and queued for WhatsApp confirmation.',
  },
  {
    status: 'confirmed',
    label: 'Confirmed on WhatsApp',
    shortLabel: 'Confirmed',
    description: 'Store team verified items, payment preference, and Birgunj delivery slot.',
  },
  {
    status: 'packed',
    label: 'Packed & Checked',
    shortLabel: 'Packed',
    description: 'Notebooks, pens, and art materials carefully wrapped and sealed for transit.',
  },
  {
    status: 'out_for_delivery',
    label: 'Out for Delivery',
    shortLabel: 'On the Way',
    description: 'Local Birgunj rider is en route or order is ready at Adarshnagar counter.',
  },
  {
    status: 'delivered',
    label: 'Delivered',
    shortLabel: 'Delivered',
    description: 'Order handed over safely. Thank you for shopping with Aayushi General.',
  },
];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  received: 'Order Received',
  confirmed: 'Confirmed on WhatsApp',
  packed: 'Packed & Checked',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

// Validation patterns synced verbatim with firebase-blueprint.json
export const PATTERNS = {
  id: /^[a-zA-Z0-9_-]+$/,
  sku: /^[A-Z0-9-]+$/,
  trackingCode: /^AG-[A-Z0-9-]+$/,
  phone: /^[0-9+\-\s()]+$/,
};

export function formatNpr(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rs. ${safe.toLocaleString('en-IN')}`;
}

export function getOrderProgressIndex(status: OrderStatus): number {
  if (status === 'cancelled') return -1;
  return ORDER_STATUS_STAGES.findIndex((s) => s.status === status);
}

export function getEstimatedDeliveryText(method: DeliveryMethod): string {
  return DELIVERY_OPTIONS[method].eta;
}

export interface CartTotals {
  itemCount: number;
  subtotalNpr: number;
  deliveryFeeNpr: number;
  totalNpr: number;
  freeDeliveryGapNpr: number;
}

export function calculateCartTotals(
  cartItems: CartItem[],
  productMap: Record<string, Product>,
  deliveryMethod: DeliveryMethod
): CartTotals {
  let itemCount = 0;
  let subtotalNpr = 0;

  for (const entry of cartItems) {
    const product = productMap[entry.productId];
    if (!product || entry.quantity <= 0) continue;
    itemCount += entry.quantity;
    subtotalNpr += product.priceNpr * entry.quantity;
  }

  const option = DELIVERY_OPTIONS[deliveryMethod];
  let deliveryFeeNpr = option.feeNpr;
  let freeDeliveryGapNpr = 0;

  if (subtotalNpr === 0 || deliveryMethod === 'store_pickup') {
    deliveryFeeNpr = 0;
    freeDeliveryGapNpr = 0;
  } else if (option.freeThresholdNpr !== null) {
    if (subtotalNpr >= option.freeThresholdNpr) {
      deliveryFeeNpr = 0;
      freeDeliveryGapNpr = 0;
    } else {
      freeDeliveryGapNpr = option.freeThresholdNpr - subtotalNpr;
    }
  }

  return {
    itemCount,
    subtotalNpr,
    deliveryFeeNpr,
    totalNpr: subtotalNpr + deliveryFeeNpr,
    freeDeliveryGapNpr,
  };
}

export function buildOrderItems(
  cartItems: CartItem[],
  productMap: Record<string, Product>
): OrderItem[] {
  const result: OrderItem[] = [];
  for (const entry of cartItems) {
    const product = productMap[entry.productId];
    if (!product || entry.quantity <= 0) continue;
    result.push({
      productId: product.id,
      name: product.name.slice(0, 120),
      sku: product.sku.slice(0, 32),
      unitPriceNpr: product.priceNpr,
      quantity: Math.min(100, Math.floor(entry.quantity)),
    });
  }
  return result.slice(0, 25);
}

export function summarizeOrderItems(items: OrderItem[]): string {
  const raw = items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
  return raw.length > 295 ? `${raw.slice(0, 292)}...` : raw;
}

export function validateCheckoutForm(
  input: CheckoutFormInput,
  cartItems: CartItem[],
  productMap: Record<string, Product>
): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  if (cartItems.length === 0) {
    errors.cart = 'Add at least one stationery item before checkout.';
  } else if (cartItems.length > 25) {
    errors.cart = 'A single order supports up to 25 distinct products.';
  } else {
    for (const item of cartItems) {
      const prod = productMap[item.productId];
      if (!prod) {
        errors.cart = 'One or more cart items are no longer available.';
        break;
      }
      if (item.quantity > prod.stock) {
        errors.cart = `Only ${prod.stock} unit(s) of ${prod.name} remain in stock.`;
        break;
      }
    }
  }

  const name = input.customerName.trim();
  if (name.length < 2 || name.length > 100) {
    errors.customerName = 'Enter your full name (2–100 characters).';
  }

  const phone = input.customerPhone.trim();
  const digitsOnly = phone.replace(/\D/g, '');
  if (phone.length < 7 || phone.length > 20 || !PATTERNS.phone.test(phone) || digitsOnly.length < 7) {
    errors.customerPhone = 'Enter a valid Nepal phone or WhatsApp number (e.g. +977 98XXXXXXXX).';
  }

  const area = input.deliveryArea.trim();
  if (area.length < 2 || area.length > 80) {
    errors.deliveryArea = 'Select or enter your Birgunj neighborhood.';
  }

  const address = input.deliveryAddress.trim();
  if (input.deliveryMethod !== 'store_pickup') {
    if (address.length < 4 || address.length > 240) {
      errors.deliveryAddress = 'Enter your street, landmark, or house details (4–240 characters).';
    }
  } else if (address.length > 240) {
    errors.deliveryAddress = 'Pickup note must be 240 characters or fewer.';
  }

  if (input.notes.trim().length > 300) {
    errors.notes = 'Delivery instructions must be 300 characters or fewer.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateProductForm(
  input: ProductFormInput
): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const sku = input.sku.trim().toUpperCase();
  const name = input.name.trim();
  const desc = input.description.trim();
  const unit = input.unit.trim();
  const specs = input.specs.trim();

  if (sku.length < 3 || sku.length > 32 || !PATTERNS.sku.test(sku)) {
    errors.sku = 'SKU must be 3–32 uppercase letters, numbers, or hyphens (e.g. AG-NB-101).';
  }
  if (name.length < 2 || name.length > 120) {
    errors.name = 'Product name must be 2–120 characters.';
  }
  if (!PRODUCT_CATEGORIES.includes(input.category)) {
    errors.category = 'Select a valid product category.';
  }
  if (desc.length < 10 || desc.length > 600) {
    errors.description = 'Description must be 10–600 characters.';
  }
  if (!Number.isFinite(input.priceNpr) || input.priceNpr < 10 || input.priceNpr > 250000) {
    errors.priceNpr = 'Price must be between Rs. 10 and Rs. 250,000.';
  }
  if (!Number.isInteger(input.stock) || input.stock < 0 || input.stock > 10000) {
    errors.stock = 'Stock must be a whole number between 0 and 10,000.';
  }
  if (!Number.isInteger(input.lowStockThreshold) || input.lowStockThreshold < 1 || input.lowStockThreshold > 500) {
    errors.lowStockThreshold = 'Low stock alert threshold must be 1–500.';
  }
  if (unit.length < 2 || unit.length > 40) {
    errors.unit = 'Unit label must be 2–40 characters (e.g. Single Book, Pack of 5).';
  }
  if (specs.length < 2 || specs.length > 240) {
    errors.specs = 'Specifications must be 2–240 characters.';
  }
  if (input.imageUrl.trim().length > 300) {
    errors.imageUrl = 'Image path must be 300 characters or fewer.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function generateTrackingCode(randomFn: () => number = Math.random): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(randomFn() * chars.length)];
  }
  return `AG-${suffix}`;
}

export function generateOrderId(trackingCode: string, timestampMs: number = Date.now()): string {
  const cleanCode = trackingCode.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return `ord_${cleanCode}_${timestampMs.toString(36)}`;
}

export function slugifyProductId(name: string, sku: string): string {
  const base = `${sku}-${name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 54);
  return base.length >= 2 ? base : `prod-${Date.now().toString(36)}`;
}

export function buildWhatsAppOrderMessage(order: Order): string {
  const lines: string[] = [
    `Hello ${STORE_NAME}, I would like to confirm my stationery order:`,
    '',
    `Order ID: ${order.trackingCode}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Delivery: ${DELIVERY_OPTIONS[order.deliveryMethod].label}`,
    `Area: ${order.deliveryArea}`,
    `Address: ${order.deliveryAddress}`,
    `Payment: ${PAYMENT_LABELS[order.paymentMethod]}`,
    '',
    'Items:',
    ...order.items.map(
      (item, idx) =>
        `${idx + 1}. ${item.name} (${item.sku}) x ${item.quantity} = ${formatNpr(
          item.unitPriceNpr * item.quantity
        )}`
    ),
    '',
    `Subtotal: ${formatNpr(order.subtotalNpr)}`,
    `Delivery Fee: ${order.deliveryFeeNpr === 0 ? 'FREE' : formatNpr(order.deliveryFeeNpr)}`,
    `Total Payable: ${formatNpr(order.totalNpr)}`,
  ];

  if (order.notes.trim()) {
    lines.push('', `Notes: ${order.notes.trim()}`);
  }

  lines.push('', 'Please confirm delivery timing on WhatsApp. Thank you!');
  return lines.join('\n');
}

export function buildWhatsAppOrderUrl(order: Order): string {
  const text = encodeURIComponent(buildWhatsAppOrderMessage(order));
  return `https://wa.me/${STORE_WHATSAPP_DIGITS}?text=${text}`;
}

export function buildWhatsAppDirectProductUrl(product: Product, quantity: number = 1): string {
  const qty = Math.max(1, Math.min(product.stock || 1, quantity));
  const msg = [
    `Hello ${STORE_NAME}, I want to order directly via WhatsApp:`,
    '',
    `Product: ${product.name} (${product.sku})`,
    `Quantity: ${qty} (${product.unit})`,
    `Unit Price: ${formatNpr(product.priceNpr)}`,
    `Estimated Subtotal: ${formatNpr(product.priceNpr * qty)}`,
    '',
    'Please share Birgunj delivery availability and confirmation.',
  ].join('\n');
  return `https://wa.me/${STORE_WHATSAPP_DIGITS}?text=${encodeURIComponent(msg)}`;
}

export function buildWhatsAppSupportUrl(
  topic: string,
  orderCode?: string,
  customMessage?: string
): string {
  const lines = [`Hello ${STORE_NAME} Support,`];
  if (topic.trim()) lines.push(`Topic: ${topic.trim()}`);
  if (orderCode && orderCode.trim()) lines.push(`Order ID: ${orderCode.trim().toUpperCase()}`);
  if (customMessage && customMessage.trim()) {
    lines.push('', customMessage.trim());
  } else {
    lines.push('', 'Could you please assist me with my stationery inquiry?');
  }
  return `https://wa.me/${STORE_WHATSAPP_DIGITS}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildWhatsAppCustomerStatusUrl(order: Order): string {
  const cleaned = order.customerPhone.replace(/[^\d]/g, '');
  const phone = cleaned.startsWith('977')
    ? cleaned
    : cleaned.length === 10
      ? `977${cleaned}`
      : cleaned;
  const statusLabel = ORDER_STATUS_LABELS[order.status];
  const msg = [
    `Namaste ${order.customerName},`,
    `Live update from ${STORE_NAME} (Birgunj):`,
    '',
    `Order ID: ${order.trackingCode}`,
    `Current Status: ${statusLabel}`,
    `Total: ${formatNpr(order.totalNpr)}`,
    '',
    'Reply here anytime if you need help with your delivery!',
  ].join('\n');
  return `https://wa.me/${phone || STORE_WHATSAPP_DIGITS}?text=${encodeURIComponent(msg)}`;
}

export type ProductSortOption = 'featured' | 'price_asc' | 'price_desc' | 'stock_desc';

export function filterAndSortProducts(
  products: Product[],
  options: {
    category: ProductCategory | 'All';
    query: string;
    sortBy: ProductSortOption;
    includeInactive?: boolean;
  }
): Product[] {
  const q = options.query.trim().toLowerCase();

  const filtered = products.filter((p) => {
    if (!options.includeInactive && !p.active) return false;
    if (options.category !== 'All' && p.category !== options.category) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.specs.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q)
    );
  });

  return [...filtered].sort((a, b) => {
    switch (options.sortBy) {
      case 'price_asc':
        return a.priceNpr - b.priceNpr;
      case 'price_desc':
        return b.priceNpr - a.priceNpr;
      case 'stock_desc':
        return b.stock - a.stock;
      case 'featured':
      default:
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return a.name.localeCompare(b.name);
    }
  });
}

export function applyInventoryDecrement(products: Product[], orderItems: OrderItem[]): Product[] {
  const qtyById: Record<string, number> = {};
  for (const item of orderItems) {
    qtyById[item.productId] = (qtyById[item.productId] || 0) + item.quantity;
  }

  return products.map((product) => {
    const deducted = qtyById[product.id];
    if (!deducted) return product;
    return {
      ...product,
      stock: Math.max(0, product.stock - deducted),
      updatedAt: new Date().toISOString(),
    };
  });
}
