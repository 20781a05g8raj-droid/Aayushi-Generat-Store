import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyInventoryDecrement,
  buildWhatsAppOrderMessage,
  buildWhatsAppOrderUrl,
  buildWhatsAppSupportUrl,
  calculateCartTotals,
  filterAndSortProducts,
  formatNpr,
  generateTrackingCode,
  getOrderProgressIndex,
  PATTERNS,
  STORE_WHATSAPP_DIGITS,
  validateCheckoutForm,
  validateProductForm,
} from './storeLogic';
import type { Order, Product } from '../types/store';

const sampleProducts: Product[] = [
  {
    id: 'linen-a5-notebook',
    sku: 'AG-NB-001',
    name: 'Archival Linen A5 Hardcover Notebook',
    category: 'Notebooks',
    description: 'Thread-bound 120 GSM cream paper notebook suitable for fountain pens.',
    priceNpr: 680,
    stock: 12,
    lowStockThreshold: 5,
    unit: 'Single Book',
    specs: 'A5 · 192 Pages · 120 GSM',
    imageUrl: '/src/assets/images/product_linen_notebook_1797332726225.jpg',
    featured: true,
    active: true,
  },
  {
    id: 'watercolor-24-tin',
    sku: 'AG-ART-004',
    name: 'Studio 24-Pan Artist Watercolor Set',
    category: 'Art Supplies',
    description: 'Rich mineral pigment watercolors in a portable enamel mixing tin.',
    priceNpr: 1850,
    stock: 4,
    lowStockThreshold: 5,
    unit: '24-Pan Tin',
    specs: '24 Half Pans · 2 Sable Brushes',
    imageUrl: '/src/assets/images/product_watercolor_art_1797332726790.jpg',
    featured: false,
    active: true,
  },
];

const productMap: Record<string, Product> = Object.fromEntries(
  sampleProducts.map((p) => [p.id, p])
);

test('calculateCartTotals computes subtotal, standard delivery fee, and free delivery threshold', () => {
  const belowThreshold = calculateCartTotals(
    [{ productId: 'linen-a5-notebook', quantity: 2 }],
    productMap,
    'birgunj_standard'
  );
  assert.equal(belowThreshold.itemCount, 2);
  assert.equal(belowThreshold.subtotalNpr, 1360);
  assert.equal(belowThreshold.deliveryFeeNpr, 60);
  assert.equal(belowThreshold.totalNpr, 1420);
  assert.equal(belowThreshold.freeDeliveryGapNpr, 140);

  const aboveThreshold = calculateCartTotals(
    [{ productId: 'watercolor-24-tin', quantity: 1 }],
    productMap,
    'birgunj_standard'
  );
  assert.equal(aboveThreshold.deliveryFeeNpr, 0);
  assert.equal(aboveThreshold.totalNpr, 1850);

  const pickup = calculateCartTotals(
    [{ productId: 'linen-a5-notebook', quantity: 1 }],
    productMap,
    'store_pickup'
  );
  assert.equal(pickup.deliveryFeeNpr, 0);
});

test('validateCheckoutForm rejects empty fields and stock overflow, accepts valid Birgunj order', () => {
  const bad = validateCheckoutForm(
    {
      customerName: 'A',
      customerPhone: 'abc',
      deliveryArea: '',
      deliveryAddress: '',
      deliveryMethod: 'birgunj_express',
      paymentMethod: 'cod',
      notes: '',
    },
    [{ productId: 'watercolor-24-tin', quantity: 9 }],
    productMap
  );
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.cart);
  assert.ok(bad.errors.customerName);
  assert.ok(bad.errors.customerPhone);
  assert.ok(bad.errors.deliveryAddress);

  const good = validateCheckoutForm(
    {
      customerName: 'Ramesh Sah',
      customerPhone: '+977 9806812588',
      deliveryArea: 'Adarshnagar',
      deliveryAddress: 'Near Adarshnagar Park, Ward 10, Birgunj',
      deliveryMethod: 'birgunj_express',
      paymentMethod: 'cod',
      notes: 'Call upon arrival',
    },
    [{ productId: 'linen-a5-notebook', quantity: 2 }],
    productMap
  );
  assert.equal(good.valid, true);
  assert.deepEqual(good.errors, {});
});

test('validateProductForm enforces blueprint constraints', () => {
  const invalid = validateProductForm({
    sku: 'bad sku!',
    name: 'X',
    category: 'Notebooks',
    description: 'short',
    priceNpr: 5,
    stock: -1,
    lowStockThreshold: 0,
    unit: 'A',
    specs: 'A',
    imageUrl: '',
    featured: false,
    active: true,
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.sku);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.description);
  assert.ok(invalid.errors.priceNpr);
  assert.ok(invalid.errors.stock);

  const valid = validateProductForm({
    sku: 'AG-PEN-202',
    name: 'Brass Fountain Pen',
    category: 'Pens & Writing',
    description: 'Weighted brushed brass fountain pen with smooth fine iridium nib.',
    priceNpr: 1450,
    stock: 20,
    lowStockThreshold: 5,
    unit: 'Single Pen',
    specs: '0.5mm Fine Nib · Refillable Converter',
    imageUrl: '/src/assets/images/product_fountain_pens_1797332725329.jpg',
    featured: true,
    active: true,
  });
  assert.equal(valid.valid, true);
});

test('WhatsApp order & support URLs target +977 9806812588 with formatted summary', () => {
  const trackingCode = generateTrackingCode(() => 0.42);
  assert.match(trackingCode, PATTERNS.trackingCode);

  const order: Order = {
    id: 'ord_test_1',
    trackingCode,
    userId: 'guest',
    customerName: 'Sita Yadav',
    customerPhone: '9845012345',
    deliveryArea: 'Ghantaghar',
    deliveryAddress: 'Near Clock Tower, Birgunj',
    deliveryMethod: 'birgunj_express',
    paymentMethod: 'whatsapp_esewa_khalti',
    notes: 'Deliver before 5 PM',
    items: [
      {
        productId: 'linen-a5-notebook',
        name: 'Archival Linen A5 Hardcover Notebook',
        sku: 'AG-NB-001',
        unitPriceNpr: 680,
        quantity: 2,
      },
    ],
    subtotalNpr: 1360,
    deliveryFeeNpr: 120,
    totalNpr: 1480,
    status: 'received',
    whatsappSent: false,
    createdAt: '2026-12-15T10:00:00.000Z',
    updatedAt: '2026-12-15T10:00:00.000Z',
  };

  const message = buildWhatsAppOrderMessage(order);
  assert.ok(message.includes(trackingCode));
  assert.ok(message.includes('Aayushi General'));
  assert.ok(message.includes(formatNpr(1480)));

  const url = buildWhatsAppOrderUrl(order);
  assert.ok(url.startsWith(`https://wa.me/${STORE_WHATSAPP_DIGITS}?text=`));

  const supportUrl = buildWhatsAppSupportUrl('Order Status', trackingCode, 'When will rider arrive?');
  assert.ok(supportUrl.startsWith(`https://wa.me/${STORE_WHATSAPP_DIGITS}?text=`));
  assert.ok(decodeURIComponent(supportUrl).includes(trackingCode));
});

test('applyInventoryDecrement reduces stock accurately without going below zero', () => {
  const updated = applyInventoryDecrement(sampleProducts, [
    {
      productId: 'linen-a5-notebook',
      name: 'Archival Linen A5 Hardcover Notebook',
      sku: 'AG-NB-001',
      unitPriceNpr: 680,
      quantity: 3,
    },
    {
      productId: 'watercolor-24-tin',
      name: 'Studio 24-Pan Artist Watercolor Set',
      sku: 'AG-ART-004',
      unitPriceNpr: 1850,
      quantity: 10,
    },
  ]);

  assert.equal(updated.find((p) => p.id === 'linen-a5-notebook')?.stock, 9);
  assert.equal(updated.find((p) => p.id === 'watercolor-24-tin')?.stock, 0);
});

test('filterAndSortProducts and getOrderProgressIndex behave deterministically', () => {
  const artOnly = filterAndSortProducts(sampleProducts, {
    category: 'Art Supplies',
    query: '',
    sortBy: 'featured',
  });
  assert.equal(artOnly.length, 1);
  assert.equal(artOnly[0].id, 'watercolor-24-tin');

  const sortedDesc = filterAndSortProducts(sampleProducts, {
    category: 'All',
    query: '',
    sortBy: 'price_desc',
  });
  assert.equal(sortedDesc[0].id, 'watercolor-24-tin');

  assert.equal(getOrderProgressIndex('received'), 0);
  assert.equal(getOrderProgressIndex('out_for_delivery'), 3);
  assert.equal(getOrderProgressIndex('delivered'), 4);
  assert.equal(getOrderProgressIndex('cancelled'), -1);
});
