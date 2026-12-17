import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  CartItem,
  CheckoutFormInput,
  Order,
  OrderStatus,
  OrderTracking,
  Product,
  ProductFormInput,
} from '../types/store';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  buildOrderItems,
  calculateCartTotals,
  generateOrderId,
  generateTrackingCode,
  getEstimatedDeliveryText,
  slugifyProductId,
  summarizeOrderItems,
} from '../utils/storeLogic';
import { SEED_PRODUCTS } from '../data/seedCatalog';

const LOCAL_ORDERS_KEY = 'aayushi_general_local_orders_v1';
const LOCAL_TRACKING_KEY = 'aayushi_general_local_tracking_v1';
const LOCAL_STOCK_OVERRIDES_KEY = 'aayushi_general_local_stock_v1';

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function loadLocalOrders(): Order[] {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalOrder(order: Order, tracking: OrderTracking): void {
  try {
    const existing = loadLocalOrders().filter((o) => o.id !== order.id);
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify([order, ...existing].slice(0, 30)));

    const trackingMap = loadLocalTrackingMap();
    trackingMap[tracking.trackingCode] = tracking;
    localStorage.setItem(LOCAL_TRACKING_KEY, JSON.stringify(trackingMap));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalTrackingMap(): Record<string, OrderTracking> {
  try {
    const raw = localStorage.getItem(LOCAL_TRACKING_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function loadLocalStockOverrides(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LOCAL_STOCK_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalStockOverrides(map: Record<string, number>): void {
  try {
    localStorage.setItem(LOCAL_STOCK_OVERRIDES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export async function checkIsUserAdmin(uid: string, email: string | null | undefined, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    // If permission denied on admin doc check, user is not admin
    console.warn('Admin check denied for user:', uid, error);
    return false;
  }
}

export function subscribePublicProducts(
  onData: (products: Product[], fromCloud: boolean) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'products';
  const q = query(
    collection(db, path),
    where('active', '==', true),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        const overrides = loadLocalStockOverrides();
        const seeded = SEED_PRODUCTS.map((p) =>
          typeof overrides[p.id] === 'number' ? { ...p, stock: overrides[p.id] } : p
        );
        onData(seeded, false);
        return;
      }

      const items: Product[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id ?? docSnap.id),
          sku: String(d.sku ?? ''),
          name: String(d.name ?? ''),
          category: d.category,
          description: String(d.description ?? ''),
          priceNpr: Number(d.priceNpr ?? 0),
          stock: Number(d.stock ?? 0),
          lowStockThreshold: Number(d.lowStockThreshold ?? 5),
          unit: String(d.unit ?? 'Unit'),
          specs: String(d.specs ?? ''),
          imageUrl: String(d.imageUrl ?? ''),
          featured: Boolean(d.featured),
          active: Boolean(d.active),
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
        };
      });
      onData(items, true);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeAdminProducts(
  onData: (products: Product[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'products';
  const q = query(collection(db, path), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Product[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id ?? docSnap.id),
          sku: String(d.sku ?? ''),
          name: String(d.name ?? ''),
          category: d.category,
          description: String(d.description ?? ''),
          priceNpr: Number(d.priceNpr ?? 0),
          stock: Number(d.stock ?? 0),
          lowStockThreshold: Number(d.lowStockThreshold ?? 5),
          unit: String(d.unit ?? 'Unit'),
          specs: String(d.specs ?? ''),
          imageUrl: String(d.imageUrl ?? ''),
          featured: Boolean(d.featured),
          active: Boolean(d.active),
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeOrders(
  options: { isAdmin: boolean; userId: string },
  onData: (orders: Order[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'orders';
  const q = options.isAdmin
    ? query(collection(db, path), orderBy('createdAt', 'desc'), limit(60))
    : query(
        collection(db, path),
        where('userId', '==', options.userId),
        orderBy('createdAt', 'desc'),
        limit(30)
      );

  return onSnapshot(
    q,
    (snapshot) => {
      const orders: Order[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id ?? docSnap.id),
          trackingCode: String(d.trackingCode ?? ''),
          userId: String(d.userId ?? ''),
          customerName: String(d.customerName ?? ''),
          customerPhone: String(d.customerPhone ?? ''),
          deliveryArea: String(d.deliveryArea ?? ''),
          deliveryAddress: String(d.deliveryAddress ?? ''),
          deliveryMethod: d.deliveryMethod,
          paymentMethod: d.paymentMethod,
          notes: String(d.notes ?? ''),
          items: Array.isArray(d.items) ? d.items : [],
          subtotalNpr: Number(d.subtotalNpr ?? 0),
          deliveryFeeNpr: Number(d.deliveryFeeNpr ?? 0),
          totalNpr: Number(d.totalNpr ?? 0),
          status: d.status,
          whatsappSent: Boolean(d.whatsappSent),
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
          source: 'cloud',
        };
      });
      onData(orders);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function seedStarterCatalogToFirestore(): Promise<number> {
  const batch = writeBatch(db);
  for (const item of SEED_PRODUCTS) {
    const ref = doc(db, 'products', item.id);
    batch.set(ref, {
      id: item.id,
      sku: item.sku,
      name: item.name,
      category: item.category,
      description: item.description,
      priceNpr: item.priceNpr,
      stock: item.stock,
      lowStockThreshold: item.lowStockThreshold,
      unit: item.unit,
      specs: item.specs,
      imageUrl: item.imageUrl,
      featured: item.featured,
      active: item.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
    return SEED_PRODUCTS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export async function saveProductToFirestore(
  input: ProductFormInput,
  existingProduct?: Product | null
): Promise<string> {
  const cleanSku = input.sku.trim().toUpperCase();
  const productId = existingProduct?.id || slugifyProductId(input.name, cleanSku);
  const path = `products/${productId}`;
  const ref = doc(db, 'products', productId);

  try {
    if (existingProduct) {
      await updateDoc(ref, {
        sku: cleanSku,
        name: input.name.trim(),
        category: input.category,
        description: input.description.trim(),
        priceNpr: Math.round(Number(input.priceNpr)),
        stock: Math.max(0, Math.floor(Number(input.stock))),
        lowStockThreshold: Math.max(1, Math.floor(Number(input.lowStockThreshold))),
        unit: input.unit.trim(),
        specs: input.specs.trim(),
        imageUrl: input.imageUrl.trim(),
        featured: Boolean(input.featured),
        active: Boolean(input.active),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: productId,
        sku: cleanSku,
        name: input.name.trim(),
        category: input.category,
        description: input.description.trim(),
        priceNpr: Math.round(Number(input.priceNpr)),
        stock: Math.max(0, Math.floor(Number(input.stock))),
        lowStockThreshold: Math.max(1, Math.floor(Number(input.lowStockThreshold))),
        unit: input.unit.trim(),
        specs: input.specs.trim(),
        imageUrl: input.imageUrl.trim(),
        featured: Boolean(input.featured),
        active: Boolean(input.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return productId;
  } catch (error) {
    handleFirestoreError(
      error,
      existingProduct ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function updateProductStockInFirestore(
  productId: string,
  newStock: number
): Promise<void> {
  const path = `products/${productId}`;
  const safeStock = Math.max(0, Math.min(10000, Math.floor(newStock)));
  try {
    await updateDoc(doc(db, 'products', productId), {
      stock: safeStock,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function placeOrder(params: {
  form: CheckoutFormInput;
  cartItems: CartItem[];
  productMap: Record<string, Product>;
  userId: string | null;
  emailVerified: boolean;
  cloudCatalogActive: boolean;
}): Promise<{ order: Order; tracking: OrderTracking }> {
  const trackingCode = generateTrackingCode();
  const orderId = generateOrderId(trackingCode);
  const items = buildOrderItems(params.cartItems, params.productMap);
  const totals = calculateCartTotals(
    params.cartItems,
    params.productMap,
    params.form.deliveryMethod
  );
  const nowIso = new Date().toISOString();
  const deliveryAddress =
    params.form.deliveryMethod === 'store_pickup'
      ? params.form.deliveryAddress.trim() || 'Pickup at Adarshnagar Main Road, Birgunj'
      : params.form.deliveryAddress.trim();

  const estimatedDelivery = getEstimatedDeliveryText(params.form.deliveryMethod);
  const itemSummary = summarizeOrderItems(items);

  const localOrder: Order = {
    id: orderId,
    trackingCode,
    userId: params.userId || 'guest',
    customerName: params.form.customerName.trim(),
    customerPhone: params.form.customerPhone.trim(),
    deliveryArea: params.form.deliveryArea.trim(),
    deliveryAddress,
    deliveryMethod: params.form.deliveryMethod,
    paymentMethod: params.form.paymentMethod,
    notes: params.form.notes.trim(),
    items,
    subtotalNpr: totals.subtotalNpr,
    deliveryFeeNpr: totals.deliveryFeeNpr,
    totalNpr: totals.totalNpr,
    status: 'received',
    whatsappSent: false,
    createdAt: nowIso,
    updatedAt: nowIso,
    source: params.userId && params.emailVerified ? 'cloud' : 'local',
  };

  const localTracking: OrderTracking = {
    trackingCode,
    orderId,
    userId: params.userId || 'guest',
    status: 'received',
    deliveryMethod: params.form.deliveryMethod,
    deliveryArea: params.form.deliveryArea.trim(),
    itemCount: totals.itemCount,
    itemSummary,
    totalNpr: totals.totalNpr,
    estimatedDelivery,
    createdAt: nowIso,
    updatedAt: nowIso,
    source: params.userId && params.emailVerified ? 'cloud' : 'local',
  };

  // Atomic Firestore write for verified authenticated users
  if (params.userId && params.emailVerified) {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'orders', orderId);
    const trackingRef = doc(db, 'orderTracking', trackingCode);

    batch.set(orderRef, {
      id: orderId,
      trackingCode,
      userId: params.userId,
      customerName: localOrder.customerName,
      customerPhone: localOrder.customerPhone,
      deliveryArea: localOrder.deliveryArea,
      deliveryAddress: localOrder.deliveryAddress,
      deliveryMethod: localOrder.deliveryMethod,
      paymentMethod: localOrder.paymentMethod,
      notes: localOrder.notes,
      items: localOrder.items,
      subtotalNpr: localOrder.subtotalNpr,
      deliveryFeeNpr: localOrder.deliveryFeeNpr,
      totalNpr: localOrder.totalNpr,
      status: 'received',
      whatsappSent: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(trackingRef, {
      trackingCode,
      orderId,
      userId: params.userId,
      status: 'received',
      deliveryMethod: localTracking.deliveryMethod,
      deliveryArea: localTracking.deliveryArea,
      itemCount: localTracking.itemCount,
      itemSummary: localTracking.itemSummary,
      totalNpr: localTracking.totalNpr,
      estimatedDelivery: localTracking.estimatedDelivery,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (params.cloudCatalogActive) {
      for (const item of items) {
        const prod = params.productMap[item.productId];
        if (!prod) continue;
        const nextStock = Math.max(0, prod.stock - item.quantity);
        if (nextStock < prod.stock) {
          batch.update(doc(db, 'products', item.productId), {
            stock: nextStock,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    try {
      await batch.commit();
      saveLocalOrder(localOrder, localTracking);
      return { order: localOrder, tracking: localTracking };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
    }
  }

  // Guest WhatsApp checkout path: persist locally so tracking & stock update seamlessly
  const stockOverrides = loadLocalStockOverrides();
  for (const item of items) {
    const prod = params.productMap[item.productId];
    if (prod) {
      stockOverrides[item.productId] = Math.max(0, prod.stock - item.quantity);
    }
  }
  saveLocalStockOverrides(stockOverrides);
  saveLocalOrder(localOrder, localTracking);
  return { order: localOrder, tracking: localTracking };
}

export async function markOrderWhatsappDispatched(order: Order): Promise<void> {
  if (order.source === 'cloud') {
    const path = `orders/${order.id}`;
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        whatsappSent: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
  const localOrders = loadLocalOrders().map((o) =>
    o.id === order.id ? { ...o, whatsappSent: true, updatedAt: new Date().toISOString() } : o
  );
  try {
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(localOrders));
  } catch {
    // ignore
  }
}

export async function updateOrderStatusAdmin(
  order: Order,
  nextStatus: OrderStatus
): Promise<void> {
  const path = `orders/${order.id}`;
  const batch = writeBatch(db);
  batch.update(doc(db, 'orders', order.id), {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'orderTracking', order.trackingCode), {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function lookupOrderTracking(
  rawCode: string
): Promise<OrderTracking | null> {
  const code = rawCode.trim().toUpperCase();
  if (!/^AG-[A-Z0-9-]+$/.test(code)) {
    return null;
  }

  // Check Firestore public-safe split collection first
  const path = `orderTracking/${code}`;
  try {
    const snap = await getDoc(doc(db, 'orderTracking', code));
    if (snap.exists()) {
      const d = snap.data();
      return {
        trackingCode: String(d.trackingCode ?? code),
        orderId: String(d.orderId ?? ''),
        userId: String(d.userId ?? ''),
        status: d.status,
        deliveryMethod: d.deliveryMethod,
        deliveryArea: String(d.deliveryArea ?? ''),
        itemCount: Number(d.itemCount ?? 1),
        itemSummary: String(d.itemSummary ?? ''),
        totalNpr: Number(d.totalNpr ?? 0),
        estimatedDelivery: String(d.estimatedDelivery ?? ''),
        createdAt: timestampToIso(d.createdAt),
        updatedAt: timestampToIso(d.updatedAt),
        source: 'cloud',
      };
    }
  } catch (error) {
    // If offline or rule denies malformed key, fall back cleanly to local receipt store
    console.warn('Cloud tracking lookup fallback for', path, error);
  }

  const localMap = loadLocalTrackingMap();
  return localMap[code] || null;
}

export function subscribeLiveTrackingCode(
  rawCode: string,
  onData: (tracking: OrderTracking | null) => void
): Unsubscribe {
  const code = rawCode.trim().toUpperCase();
  if (!/^AG-[A-Z0-9-]+$/.test(code)) {
    onData(null);
    return () => {};
  }

  const ref = doc(db, 'orderTracking', code);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        onData({
          trackingCode: String(d.trackingCode ?? code),
          orderId: String(d.orderId ?? ''),
          userId: String(d.userId ?? ''),
          status: d.status,
          deliveryMethod: d.deliveryMethod,
          deliveryArea: String(d.deliveryArea ?? ''),
          itemCount: Number(d.itemCount ?? 1),
          itemSummary: String(d.itemSummary ?? ''),
          totalNpr: Number(d.totalNpr ?? 0),
          estimatedDelivery: String(d.estimatedDelivery ?? ''),
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
          source: 'cloud',
        });
      } else {
        const localMap = loadLocalTrackingMap();
        onData(localMap[code] || null);
      }
    },
    () => {
      const localMap = loadLocalTrackingMap();
      onData(localMap[code] || null);
    }
  );
}
