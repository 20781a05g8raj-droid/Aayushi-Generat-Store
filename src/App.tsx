import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type {
  AppView,
  CartItem,
  CheckoutFormInput,
  Order,
  OrderTracking,
  Product,
} from './types/store';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  checkIsUserAdmin,
  loadLocalOrders,
  markOrderWhatsappDispatched,
  placeOrder,
  subscribeOrders,
  subscribePublicProducts,
} from './lib/storeService';
import { applyInventoryDecrement } from './utils/storeLogic';
import { SEED_PRODUCTS } from './data/seedCatalog';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { StorefrontView } from './components/StorefrontView';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { OrderTrackingView } from './components/OrderTrackingView';
import { SupportView } from './components/SupportView';
import { AdminPanelView } from './components/AdminPanelView';

const CART_STORAGE_KEY = 'aayushi_general_cart_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function StoreAppContent() {
  const [activeView, setActiveView] = useState<AppView>('shop');
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [cloudCatalogActive, setCloudCatalogActive] = useState(false);
  const [productsLoading, setProductsLoading] = useState(true);

  const [cartItems, setCartItems] = useState<CartItem[]>(loadInitialCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [trackingQueryCode, setTrackingQueryCode] = useState('');

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  // Order history (cloud + local guest receipts)
  const [cloudOrders, setCloudOrders] = useState<Order[]>([]);
  const [localOrders, setLocalOrders] = useState<Order[]>(loadLocalOrders);

  // Boot Firestore connectivity check
  useEffect(() => {
    void testConnection();
  }, []);

  // Auth readiness gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const adminStatus = await checkIsUserAdmin(
          nextUser.uid,
          nextUser.email,
          Boolean(nextUser.emailVerified)
        );
        setIsAdmin(adminStatus);
      } else {
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Live public catalog subscription
  useEffect(() => {
    const unsub = subscribePublicProducts(
      (nextProducts, fromCloud) => {
        setProducts(nextProducts);
        setCloudCatalogActive(fromCloud);
        setProductsLoading(false);
      },
      () => {
        setProductsLoading(false);
      }
    );
    return unsub;
  }, []);

  // Live authenticated customer orders subscription
  useEffect(() => {
    if (!authReady || !user) {
      setCloudOrders([]);
      return;
    }
    const unsub = subscribeOrders(
      { isAdmin: false, userId: user.uid },
      (list) => setCloudOrders(list),
      () => {
        // Handled cleanly in handleFirestoreError log
      }
    );
    return unsub;
  }, [authReady, user]);

  // Persist cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore
    }
  }, [cartItems]);

  const productMap = useMemo(
    () => Object.fromEntries(products.map((p) => [p.id, p])),
    [products]
  );

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const recentOrders = useMemo(() => {
    const seen = new Set<string>();
    const combined: Order[] = [];
    for (const o of [...cloudOrders, ...localOrders]) {
      if (!seen.has(o.trackingCode)) {
        seen.add(o.trackingCode);
        combined.push(o);
      }
    }
    return combined;
  }, [cloudOrders, localOrders]);

  const handleAddToCart = (product: Product, quantity: number = 1) => {
    if (product.stock <= 0) return;
    setCartItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + quantity);
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: nextQty } : i
        );
      }
      return [...prev, { productId: product.id, quantity: Math.min(product.stock, quantity) }];
    });
  };

  const handleUpdateQuantity = (productId: string, nextQty: number) => {
    const prod = productMap[productId];
    if (nextQty <= 0) {
      setCartItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    const clamped = prod ? Math.min(prod.stock, nextQty) : nextQty;
    setCartItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: clamped } : i))
    );
  };

  const handleRemoveItem = (productId: string) => {
    setCartItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const handleSubmitOrder = async (
    form: CheckoutFormInput
  ): Promise<{ order: Order; tracking: OrderTracking }> => {
    const result = await placeOrder({
      form,
      cartItems,
      productMap,
      userId: user?.uid || null,
      emailVerified: Boolean(user?.emailVerified),
      cloudCatalogActive,
    });

    // Reflect immediate inventory reduction in storefront state
    if (!cloudCatalogActive || !user) {
      setProducts((prev) => applyInventoryDecrement(prev, result.order.items));
    }

    setCartItems([]);
    setLocalOrders(loadLocalOrders());
    return result;
  };

  const handleTrackOrder = (trackingCode: string) => {
    setTrackingQueryCode(trackingCode);
    setActiveView('track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignInGoogle = async () => {
    try {
      await signInWithGoogle();
    } catch (error) {
      console.error('Google Sign-In cancelled or failed:', error);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-[#1D241F] flex flex-col">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        cartCount={totalCartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'shop' && (
          <StorefrontView
            products={products}
            loading={productsLoading}
            onAddToCart={handleAddToCart}
            onInspectProduct={(p) => setSelectedProduct(p)}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'track' && (
          <OrderTrackingView
            initialCode={trackingQueryCode}
            recentOrders={recentOrders}
          />
        )}

        {activeView === 'support' && <SupportView />}

        {activeView === 'admin' && (
          <AdminPanelView
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            onSignInGoogle={handleSignInGoogle}
            onSignOut={signOutUser}
          />
        )}
      </main>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cartItems={cartItems}
        productMap={productMap}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onSubmitOrder={handleSubmitOrder}
        onMarkWhatsappSent={markOrderWhatsappDispatched}
        onTrackOrder={handleTrackOrder}
        user={user}
        onSignInGoogle={handleSignInGoogle}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreAppContent />
    </ErrorBoundary>
  );
}
