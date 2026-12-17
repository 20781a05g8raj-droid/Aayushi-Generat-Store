import { useEffect, useMemo, useState } from 'react';
import {
  Database,
  Edit3,
  Lock,
  LogOut,
  MessageCircle,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  Order,
  OrderStatus,
  Product,
  ProductCategory,
  ProductFormInput,
} from '../types/store';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  buildWhatsAppCustomerStatusUrl,
  DELIVERY_OPTIONS,
  formatNpr,
  ORDER_STATUS_LABELS,
  PRODUCT_CATEGORIES,
  STORE_NAME,
  validateProductForm,
} from '../utils/storeLogic';
import {
  deleteProductFromFirestore,
  saveProductToFirestore,
  seedStarterCatalogToFirestore,
  subscribeAdminProducts,
  subscribeOrders,
  updateOrderStatusAdmin,
  updateProductStockInFirestore,
} from '../lib/storeService';
import { ProductMedia } from './ProductMedia';

interface AdminPanelViewProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

const IMAGE_PRESETS = [
  {
    label: 'Linen Hardcover Notebooks',
    value: '/src/assets/images/product_linen_notebook_1797332726225.jpg',
  },
  {
    label: 'Brass & Matte Fountain Pens',
    value: '/src/assets/images/product_fountain_pens_1797332725329.jpg',
  },
  {
    label: '24-Pan Artist Watercolor Set',
    value: '/src/assets/images/product_watercolor_art_1797332726790.jpg',
  },
  {
    label: 'Architectural Markers & Graphite Kit',
    value: '/src/assets/images/product_sketch_markers_1797332726806.jpg',
  },
  {
    label: 'Stitched Journal & Desk Tray Kit',
    value: '/src/assets/images/product_desk_organizer_1797332727273.jpg',
  },
  { label: 'Studio Vector: Grid Notebooks', value: 'svg:grid-notebook-pack' },
  { label: 'Studio Vector: Technical Fineliners', value: 'svg:technical-fineliner-set' },
  { label: 'Studio Vector: Cotton Watercolor Pad', value: 'svg:watercolor-cotton-pad' },
];

const ALL_ORDER_STATUSES: OrderStatus[] = [
  'received',
  'confirmed',
  'packed',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

const EMPTY_FORM: ProductFormInput = {
  sku: 'AG-NB-501',
  name: '',
  category: 'Notebooks',
  description: '',
  priceNpr: 450,
  stock: 20,
  lowStockThreshold: 5,
  unit: 'Single Item',
  specs: '',
  imageUrl: IMAGE_PRESETS[0].value,
  featured: false,
  active: true,
};

export function AdminPanelView({
  user,
  authReady,
  isAdmin,
  onSignInGoogle,
  onSignOut,
}: AdminPanelViewProps) {
  const [activeTab, setActiveTab] = useState<'inventory' | 'orders'>('inventory');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formState, setFormState] = useState<ProductFormInput>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [savingProduct, setSavingProduct] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    const unsubProducts = subscribeAdminProducts(
      (items) => {
        setProducts(items);
        setLoadingData(false);
      },
      (err) => {
        setErrorNotice(err.message);
        setLoadingData(false);
      }
    );

    const unsubOrders = subscribeOrders(
      { isAdmin: true, userId: user.uid },
      (list) => setOrders(list),
      (err) => setErrorNotice(err.message)
    );

    return () => {
      unsubProducts();
      unsubOrders();
    };
  }, [authReady, user, isAdmin]);

  const kpis = useMemo(() => {
    const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);
    const lowStockCount = products.filter((p) => p.stock <= p.lowStockThreshold).length;
    const activeOrdersCount = orders.filter(
      (o) => o.status !== 'delivered' && o.status !== 'cancelled'
    ).length;
    const grossRevenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.totalNpr, 0);
    return { totalUnits, lowStockCount, activeOrdersCount, grossRevenue };
  }, [products, orders]);

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 text-center text-sm text-[#5A635B]">
        Verifying admin session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-[#FAF8F3] border border-[#DDD6C8] rounded-2xl overflow-hidden shadow-sm">
          <div className="bg-[#203227] px-8 py-7 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#2E4537] text-[#B7C6A5] flex items-center justify-center mx-auto mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#FAF8F3]">
              {STORE_NAME} Admin Panel
            </h1>
          </div>

          <div className="p-8 text-center">
            <p className="text-sm text-[#4F5850] leading-relaxed mb-6">
              Sign in with your verified store owner Google account to manage products, update
              real-time Birgunj inventory, and advance live WhatsApp order tracking statuses.
            </p>
            <button
              type="button"
              onClick={() => void onSignInGoogle()}
              className="w-full py-3 px-5 rounded-lg bg-[#223328] text-[#FAF8F3] text-sm font-semibold hover:bg-[#17241B] transition-colors"
            >
              Sign in with Google
            </button>
            <p className="text-xs text-[#6B746C] mt-4">
              Authorized owner account:{' '}
              <span className="font-mono-num text-[#1B241E]">{BOOTSTRAPPED_ADMIN_EMAIL}</span>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-[#FAF8F3] border border-[#DDD6C8] rounded-2xl p-8 text-center">
          <h1 className="font-display text-2xl font-semibold text-[#1B241E] mb-2">
            Admin Access Restricted
          </h1>
          <p className="text-sm text-[#545D55] leading-relaxed mb-6">
            You are signed in as{' '}
            <span className="font-mono-num text-[#1B241E]">{user.email}</span>. Only authorized
            Aayushi General store managers can modify catalog inventory and customer orders.
          </p>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#D4CDBF] bg-[#FFFDF9] text-[#1B241E] text-sm font-medium hover:bg-[#EFEBE0]"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormState(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormState({
      id: product.id,
      sku: product.sku,
      name: product.name,
      category: product.category,
      description: product.description,
      priceNpr: product.priceNpr,
      stock: product.stock,
      lowStockThreshold: product.lowStockThreshold,
      unit: product.unit,
      specs: product.specs,
      imageUrl: product.imageUrl,
      featured: product.featured,
      active: product.active,
    });
    setFormErrors({});
    setModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateProductForm(formState);
    if (!validation.valid) {
      setFormErrors(validation.errors);
      return;
    }
    setSavingProduct(true);
    setErrorNotice(null);
    try {
      await saveProductToFirestore(formState, editingProduct);
      setModalOpen(false);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    setErrorNotice(null);
    try {
      await seedStarterCatalogToFirestore();
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Failed to seed catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const handleAdjustStock = async (product: Product, delta: number) => {
    try {
      await updateProductStockInFirestore(product.id, Math.max(0, product.stock + delta));
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to update stock.');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    try {
      await deleteProductFromFirestore(productId);
      setConfirmDeleteId(null);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to delete product.');
    }
  };

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    try {
      await updateOrderStatusAdmin(order, nextStatus);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Unable to update order status.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Admin Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#6F825C] mb-1">
            Real-Time Inventory &amp; Orders · Signed in as {user.email}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#1B241E] tracking-tight">
            Store Admin Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {products.length === 0 && !loadingData && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedCatalog()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#C6D2BA] bg-[#E5EEE0] text-[#203227] text-xs font-semibold hover:bg-[#D8E5D1]"
            >
              <Database className="w-4 h-4 text-[#285E3B]" />
              {seeding ? 'Syncing Catalog...' : 'Seed 8 Starter Products'}
            </button>
          )}

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#223328] text-[#FAF8F3] text-xs font-semibold hover:bg-[#17241B] transition-colors"
          >
            <Plus className="w-4 h-4 text-[#B7C6A5]" />
            Add Product
          </button>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4CDBF] bg-[#FFFDF9] text-[#2C362E] text-xs font-medium hover:bg-[#EFEBE0]"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {errorNotice && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-lg bg-[#FDF2F2] border border-[#F5C6C6] text-xs text-[#9B2C2C] flex items-center justify-between gap-4"
        >
          <span>{errorNotice}</span>
          <button
            type="button"
            onClick={() => setErrorNotice(null)}
            className="font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 4-Column Multi-Tone KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-[#E2EAF0] border border-[#C4D3DF] rounded-xl p-5">
          <p className="text-xs font-medium text-[#1E3A5F] mb-1">Catalog Products</p>
          <p className="font-mono-num text-2xl font-semibold text-[#1B241E]">
            {products.length}
          </p>
        </div>
        <div className="bg-[#E1EAE0] border border-[#C0D1BD] rounded-xl p-5">
          <p className="text-xs font-medium text-[#284B35] mb-1">Units in Stock</p>
          <p className="font-mono-num text-2xl font-semibold text-[#1B241E]">
            {kpis.totalUnits}
          </p>
        </div>
        <div className="bg-[#F4E8D8] border border-[#E0C8AA] rounded-xl p-5">
          <p className="text-xs font-medium text-[#8C4A20] mb-1">Low Stock Alerts</p>
          <p
            className={`font-mono-num text-2xl font-semibold ${
              kpis.lowStockCount > 0 ? 'text-[#8C4A20]' : 'text-[#1B241E]'
            }`}
          >
            {kpis.lowStockCount}
          </p>
        </div>
        <div className="bg-[#203227] text-[#FAF8F3] rounded-xl p-5">
          <p className="text-xs font-medium text-[#B7C6A5] mb-1">
            Order Revenue ({kpis.activeOrdersCount} active)
          </p>
          <p className="font-mono-num text-2xl font-semibold text-[#FAF8F3]">
            {formatNpr(kpis.grossRevenue)}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div
        role="tablist"
        aria-label="Admin workspace sections"
        className="inline-flex items-center gap-1 p-1 bg-[#E7E2D6] rounded-lg mb-6"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'inventory'}
          onClick={() => setActiveTab('inventory')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            activeTab === 'inventory'
              ? 'bg-[#223328] text-[#FAF8F3] shadow-xs'
              : 'text-[#4B554C] hover:text-[#1B241E]'
          }`}
        >
          Inventory &amp; Products ({products.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'orders'}
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            activeTab === 'orders'
              ? 'bg-[#223328] text-[#FAF8F3] shadow-xs'
              : 'text-[#4B554C] hover:text-[#1B241E]'
          }`}
        >
          Customer Orders ({orders.length})
        </button>
      </div>

      {/* Inventory Table */}
      {activeTab === 'inventory' && (
        <div className="bg-[#FFFDF9] border border-[#DDD6C8] rounded-2xl overflow-hidden">
          {loadingData ? (
            <div className="p-10 text-center text-sm text-[#5A635B]">
              Loading live inventory...
            </div>
          ) : products.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-display text-lg font-medium text-[#1B241E] mb-2">
                Firestore catalog is currently empty
              </p>
              <p className="text-sm text-[#5A635B] mb-6 max-w-md mx-auto">
                Click &ldquo;Seed 8 Starter Products&rdquo; above to load the curated stationery
                catalog into your live Firestore database, or add your first custom product.
              </p>
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedCatalog()}
                className="px-5 py-2.5 rounded-lg bg-[#223328] text-[#FAF8F3] text-sm font-medium hover:bg-[#17241B]"
              >
                {seeding ? 'Syncing...' : 'Seed 8 Starter Products'}
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2DCD0] bg-[#EFECE3] text-xs font-semibold text-[#4A534B]">
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">Category / SKU</th>
                    <th className="py-3.5 px-4">Price</th>
                    <th className="py-3.5 px-4">Live Stock</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBE5D9] text-sm">
                  {products.map((p) => {
                    const isLow = p.stock <= p.lowStockThreshold;
                    return (
                      <tr key={p.id} className="hover:bg-[#F7F4ED]">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-10 rounded overflow-hidden border border-[#DDD6C8] shrink-0">
                              <ProductMedia
                                imageUrl={p.imageUrl}
                                alt={p.name}
                                category={p.category}
                                className="w-full h-full"
                              />
                            </div>
                            <div>
                              <p className="font-semibold text-[#1B241E]">{p.name}</p>
                              <p className="text-xs text-[#646D65]">
                                {p.unit} {!p.active && '· Hidden'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#545D55]">
                          <p>{p.category}</p>
                          <p className="font-mono-num text-[#838A83]">{p.sku}</p>
                        </td>
                        <td className="py-3.5 px-4 font-mono-num font-medium text-[#1B241E]">
                          {formatNpr(p.priceNpr)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleAdjustStock(p, -1)}
                              aria-label={`Decrease stock for ${p.name}`}
                              className="w-7 h-7 rounded border border-[#D4CDBF] flex items-center justify-center text-[#2C362E] hover:bg-[#EFEBE0]"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span
                              className={`font-mono-num w-10 text-center text-sm font-semibold ${
                                p.stock === 0
                                  ? 'text-[#9B2C2C]'
                                  : isLow
                                    ? 'text-[#8C4A20]'
                                    : 'text-[#1B241E]'
                              }`}
                            >
                              {p.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleAdjustStock(p, 1)}
                              aria-label={`Increase stock for ${p.name}`}
                              className="w-7 h-7 rounded border border-[#D4CDBF] flex items-center justify-center text-[#2C362E] hover:bg-[#EFEBE0]"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleAdjustStock(p, 5)}
                              className="px-2 py-1 rounded border border-[#DDD6C8] text-[11px] font-mono-num text-[#545D55] hover:bg-[#EFEBE0]"
                            >
                              +5
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              aria-label={`Edit ${p.name}`}
                              className="p-2 rounded-lg text-[#545D55] hover:bg-[#EFEBE0] hover:text-[#1B241E]"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {confirmDeleteId === p.id ? (
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(p.id)}
                                className="px-2.5 py-1 rounded bg-[#9B2C2C] text-white text-xs font-medium hover:bg-[#7F1D1D]"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(p.id)}
                                aria-label={`Delete ${p.name}`}
                                className="p-2 rounded-lg text-[#747B74] hover:bg-[#FDF2F2] hover:text-[#9B2C2C]"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Orders Table */}
      {activeTab === 'orders' && (
        <div className="bg-[#FFFDF9] border border-[#DDD6C8] rounded-2xl overflow-hidden">
          {orders.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#5A635B]">
              No cloud orders received yet. When customers place authenticated orders, they appear
              here in real time for status updates and WhatsApp dispatch.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2DCD0] bg-[#EFECE3] text-xs font-semibold text-[#4A534B]">
                    <th className="py-3.5 px-4">Order ID</th>
                    <th className="py-3.5 px-4">Customer &amp; Birgunj Area</th>
                    <th className="py-3.5 px-4">Items &amp; Total</th>
                    <th className="py-3.5 px-4">Live Status</th>
                    <th className="py-3.5 px-4 text-right">WhatsApp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBE5D9] text-xs">
                  {orders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#F7F4ED]">
                      <td className="py-4 px-4 align-top">
                        <p className="font-mono-num text-sm font-semibold text-[#1B241E]">
                          {order.trackingCode}
                        </p>
                        <p className="text-[#646D65] mt-0.5">
                          {DELIVERY_OPTIONS[order.deliveryMethod]?.label}
                        </p>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <p className="font-semibold text-[#1B241E]">{order.customerName}</p>
                        <p className="font-mono-num text-[#545D55]">{order.customerPhone}</p>
                        <p className="text-[#646D65] mt-0.5">
                          {order.deliveryArea} · {order.deliveryAddress}
                        </p>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <ul className="space-y-0.5 text-[#3A443C] mb-1">
                          {order.items.map((item) => (
                            <li key={item.productId}>
                              {item.quantity}x {item.name}
                            </li>
                          ))}
                        </ul>
                        <p className="font-mono-num font-semibold text-[#1B241E]">
                          {formatNpr(order.totalNpr)}
                        </p>
                      </td>
                      <td className="py-4 px-4 align-top">
                        <label htmlFor={`status-${order.id}`} className="sr-only">
                          Update status for {order.trackingCode}
                        </label>
                        <select
                          id={`status-${order.id}`}
                          value={order.status}
                          onChange={(e) =>
                            void handleStatusChange(order, e.target.value as OrderStatus)
                          }
                          className="px-2.5 py-1.5 rounded-md border border-[#D4CDBF] bg-[#FFFDF9] text-xs font-medium text-[#1B241E] focus:outline-none focus:border-[#6F825C]"
                        >
                          {ALL_ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {ORDER_STATUS_LABELS[st]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-4 px-4 align-top text-right">
                        <a
                          href={buildWhatsAppCustomerStatusUrl(order)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#1E6B42] text-[#1E6B42] hover:bg-[#E7F2EC] font-medium whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Notify
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#161D18]/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-product-modal-title"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] shadow-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-[#203227] text-[#FAF8F3] flex items-center justify-between">
              <h2
                id="admin-product-modal-title"
                className="font-display text-xl font-semibold text-[#FAF8F3]"
              >
                {editingProduct ? `Edit ${editingProduct.name}` : 'Add New Stationery Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close product editor"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#D4DCCE] hover:bg-[#2B4234]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prod-name" className="block text-xs font-semibold text-[#232D25] mb-1">
                    Product Name
                  </label>
                  <input
                    id="prod-name"
                    type="text"
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg"
                  />
                  {formErrors.name && <p className="text-xs text-red-700 mt-1">{formErrors.name}</p>}
                </div>

                <div>
                  <label htmlFor="prod-sku" className="block text-xs font-semibold text-[#232D25] mb-1">
                    SKU Code
                  </label>
                  <input
                    id="prod-sku"
                    type="text"
                    value={formState.sku}
                    onChange={(e) =>
                      setFormState({ ...formState, sku: e.target.value.toUpperCase() })
                    }
                    className="w-full px-3 py-2 text-sm font-mono-num uppercase bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg"
                  />
                  {formErrors.sku && <p className="text-xs text-red-700 mt-1">{formErrors.sku}</p>}
                </div>

                <div>
                  <label htmlFor="prod-category" className="block text-xs font-semibold text-[#232D25] mb-1">
                    Category
                  </label>
                  <select
                    id="prod-category"
                    value={formState.category}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        category: e.target.value as ProductCategory,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#D4CDBF] rounded-lg bg-[#FFFDF9]"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="prod-unit" className="block text-xs font-semibold text-[#232D25] mb-1">
                    Unit Label
                  </label>
                  <input
                    id="prod-unit"
                    type="text"
                    value={formState.unit}
                    onChange={(e) => setFormState({ ...formState, unit: e.target.value })}
                    placeholder="e.g. Pack of 3, Single Pen"
                    className="w-full px-3 py-2 text-sm bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg"
                  />
                  {formErrors.unit && <p className="text-xs text-red-700 mt-1">{formErrors.unit}</p>}
                </div>

                <div>
                  <label htmlFor="prod-price" className="block text-xs font-semibold text-[#232D25] mb-1">
                    Price (NPR)
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    min={10}
                    max={250000}
                    value={formState.priceNpr}
                    onChange={(e) =>
                      setFormState({ ...formState, priceNpr: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 text-sm font-mono-num bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg"
                  />
                  {formErrors.priceNpr && (
                    <p className="text-xs text-red-700 mt-1">{formErrors.priceNpr}</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="prod-stock" className="block text-xs font-semibold text-[#232D25] mb-1">
                      Stock Qty
                    </label>
                    <input
                      id="prod-stock"
                      type="number"
                      min={0}
                      max={10000}
                      value={formState.stock}
                      onChange={(e) =>
                        setFormState({ ...formState, stock: parseInt(e.target.value || '0', 10) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono-num bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg"
                    />
                    {formErrors.stock && (
                      <p className="text-xs text-red-700 mt-1">{formErrors.stock}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="prod-threshold" className="block text-xs font-semibold text-[#232D25] mb-1">
                      Low Alert
                    </label>
                    <input
                      id="prod-threshold"
                      type="number"
                      min={1}
                      max={500}
                      value={formState.lowStockThreshold}
                      onChange={(e) =>
                        setFormState({
                          ...formState,
                          lowStockThreshold: parseInt(e.target.value || '1', 10),
                        })
                      }
                      className="w-full px-3 py-2 text-sm font-mono-num bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="prod-specs" className="block text-xs font-semibold text-[#232D25] mb-1">
                  Key Specifications
                </label>
                <input
                  id="prod-specs"
                  type="text"
                  value={formState.specs}
                  onChange={(e) => setFormState({ ...formState, specs: e.target.value })}
                  placeholder="e.g. A5 · 192 Pages · 120 GSM Cream Paper"
                  className="w-full px-3 py-2 text-sm bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg"
                />
                {formErrors.specs && <p className="text-xs text-red-700 mt-1">{formErrors.specs}</p>}
              </div>

              <div>
                <label htmlFor="prod-desc" className="block text-xs font-semibold text-[#232D25] mb-1">
                  Description
                </label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg"
                />
                {formErrors.description && (
                  <p className="text-xs text-red-700 mt-1">{formErrors.description}</p>
                )}
              </div>

              <div>
                <label htmlFor="prod-image" className="block text-xs font-semibold text-[#232D25] mb-1">
                  Studio Photo Preset
                </label>
                <select
                  id="prod-image"
                  value={formState.imageUrl}
                  onChange={(e) => setFormState({ ...formState, imageUrl: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#D4CDBF] rounded-lg bg-[#FFFDF9]"
                >
                  {IMAGE_PRESETS.map((preset) => (
                    <option key={preset.value} value={preset.value}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2C362E]">
                  <input
                    type="checkbox"
                    checked={formState.featured}
                    onChange={(e) => setFormState({ ...formState, featured: e.target.checked })}
                    className="accent-[#223328]"
                  />
                  Featured on Storefront
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#2C362E]">
                  <input
                    type="checkbox"
                    checked={formState.active}
                    onChange={(e) => setFormState({ ...formState, active: e.target.checked })}
                    className="accent-[#223328]"
                  />
                  Active (Visible to Customers)
                </label>
              </div>

              <div className="pt-4 border-t border-[#E4DDD0] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-lg border border-[#D4CDBF] text-xs font-medium text-[#2C362E] hover:bg-[#EFEBE0]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-5 py-2.5 rounded-lg bg-[#223328] text-[#FAF8F3] text-xs font-semibold hover:bg-[#17241B] disabled:bg-[#B2B7AE]"
                >
                  {savingProduct ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
