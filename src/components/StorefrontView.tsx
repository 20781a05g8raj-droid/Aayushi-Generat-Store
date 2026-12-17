import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Layers,
  MapPin,
  MessageCircle,
  Palette,
  PenTool,
  Phone,
  Search,
  ShoppingBag,
} from 'lucide-react';
import type { AppView, Product, ProductCategory } from '../types/store';
import {
  buildWhatsAppSupportUrl,
  filterAndSortProducts,
  formatNpr,
  PRODUCT_CATEGORIES,
  STORE_ADDRESS,
  STORE_HOURS,
  STORE_NAME,
  STORE_PHONE_DISPLAY,
  type ProductSortOption,
} from '../utils/storeLogic';
import { HERO_BOUTIQUE_DARK_URL, HERO_IMAGE_URL } from '../data/seedCatalog';
import { ProductMedia } from './ProductMedia';

interface StorefrontViewProps {
  products: Product[];
  loading: boolean;
  onAddToCart: (product: Product, quantity?: number) => void;
  onInspectProduct: (product: Product) => void;
  onNavigate: (view: AppView) => void;
}

const ARCH_CATEGORIES: {
  id: ProductCategory;
  label: string;
  subtitle: string;
  bg: string;
  border: string;
  iconColor: string;
  activeRing: string;
  Icon: typeof BookOpen;
}[] = [
  {
    id: 'Notebooks',
    label: 'Notebooks',
    subtitle: 'Linen & Grid Paper',
    bg: 'bg-[#E2EAF0]',
    border: 'border-[#C4D3DF]',
    iconColor: 'text-[#1E3A5F]',
    activeRing: 'ring-2 ring-[#1E3A5F] bg-[#D6E3EC]',
    Icon: BookOpen,
  },
  {
    id: 'Pens & Writing',
    label: 'Pens & Writing',
    subtitle: 'Brass & Fineliners',
    bg: 'bg-[#F4E8D8]',
    border: 'border-[#E0C8AA]',
    iconColor: 'text-[#8C4A20]',
    activeRing: 'ring-2 ring-[#8C4A20] bg-[#EEDCC6]',
    Icon: PenTool,
  },
  {
    id: 'Art Supplies',
    label: 'Art Supplies',
    subtitle: 'Pigments & Cotton Pads',
    bg: 'bg-[#E1EAE0]',
    border: 'border-[#C0D1BD]',
    iconColor: 'text-[#284B35]',
    activeRing: 'ring-2 ring-[#284B35] bg-[#D4E2D2]',
    Icon: Palette,
  },
  {
    id: 'Desk Essentials',
    label: 'Desk Essentials',
    subtitle: 'Trays & Brass Scales',
    bg: 'bg-[#F1E2DC]',
    border: 'border-[#DCBFB5]',
    iconColor: 'text-[#7F382B]',
    activeRing: 'ring-2 ring-[#7F382B] bg-[#E9D4CB]',
    Icon: Layers,
  },
];

const CATEGORY_TEXT_ACCENT: Record<ProductCategory, string> = {
  Notebooks: 'text-[#1E3A5F]',
  'Pens & Writing': 'text-[#8C4A20]',
  'Art Supplies': 'text-[#284B35]',
  'Desk Essentials': 'text-[#7F382B]',
};

export function StorefrontView({
  products,
  loading,
  onAddToCart,
  onInspectProduct,
  onNavigate,
}: StorefrontViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ProductSortOption>('featured');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const visibleProducts = useMemo(
    () =>
      filterAndSortProducts(products, {
        category: selectedCategory,
        query: searchQuery,
        sortBy,
      }),
    [products, selectedCategory, searchQuery, sortBy]
  );

  const handleQuickAdd = (product: Product) => {
    if (product.stock <= 0) return;
    onAddToCart(product, 1);
    setJustAddedId(product.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === product.id ? null : curr));
    }, 1100);
  };

  return (
    <div>
      {/* Band 1: Full-Bleed Dark Atmospheric Boutique Hero (Inspired by general-store.co.za) */}
      <section className="relative min-h-[540px] lg:min-h-[600px] flex items-center justify-center overflow-hidden bg-[#171E19]">
        <img
          src={HERO_BOUTIQUE_DARK_URL}
          alt="Warm dimly lit boutique counter at Aayushi General showcasing linen notebooks, brass pens, inkwells, and watercolor sets"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const img = e.currentTarget;
            if (!img.dataset.fallbackApplied) {
              img.dataset.fallbackApplied = '1';
              img.src = HERO_IMAGE_URL;
            }
          }}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#141A16]/72 via-[#141A16]/58 to-[#141A16]/82"
        />

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
          <p className="text-xs sm:text-sm font-medium tracking-[0.14em] text-[#C8D4B8] mb-4">
            Birgunj, Nepal · Adarshnagar Main Road · {STORE_PHONE_DISPLAY}
          </p>
          <h1
            className="font-display text-4xl sm:text-6xl lg:text-[4.25rem] font-semibold text-[#FAF8F3] leading-[1.08] tracking-tight mb-5"
            style={{ textWrap: 'balance' }}
          >
            {STORE_NAME}
          </h1>
          <p className="text-base sm:text-lg text-[#E8E3D8] leading-relaxed max-w-2xl mx-auto mb-9">
            Inspiring Fine Notebooks, Precision Pens &amp; Artist Supplies — delivered across
            Birgunj with live stock tracking and direct WhatsApp ordering.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="#catalog"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#A5B395] text-[#171E19] text-sm font-semibold tracking-wide hover:bg-[#B6C3A7] transition-colors whitespace-nowrap shrink-0"
            >
              Browse Collection
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>

            <a
              href={buildWhatsAppSupportUrl('Quick Stationery Order')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-[#FAF8F3]/40 bg-[#171E19]/45 backdrop-blur-xs text-[#FAF8F3] text-sm font-medium hover:bg-[#FAF8F3]/15 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4 text-[#B7C6A5]" aria-hidden="true" />
              Order on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Band 2: Warm Linen Sand Editorial Arch Story Section */}
      <section className="bg-[#EFECE3] border-b border-[#DFD9CC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            {/* Iconic Arched Photography Showcase */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-[390px]">
                <div className="aspect-[4/4.6] rounded-t-[220px] rounded-b-xl overflow-hidden border border-[#D8D1C1] bg-[#E3DDD0] shadow-md">
                  <img
                    src={HERO_IMAGE_URL}
                    alt="Linen hardcover notebooks, brass fountain pen, cobalt glass inkwell, and artist watercolor palette"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Delicate botanical stationery sprig accent */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 120"
                  className="w-24 h-24 absolute -bottom-5 -right-5 text-[#7F936D] pointer-events-none hidden sm:block"
                  fill="none"
                >
                  <path
                    d="M20 105 C 42 74, 65 48, 98 20"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M46 74 C 36 58, 44 44, 60 52 C 56 64, 52 70, 46 74 Z"
                    fill="#9BAE89"
                    fillOpacity="0.45"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M66 52 C 78 44, 92 50, 86 64 C 76 62, 70 58, 66 52 Z"
                    fill="#C68952"
                    fillOpacity="0.35"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M78 34 C 72 20, 84 12, 94 24 C 88 30, 82 32, 78 34 Z"
                    fill="#9BAE89"
                    fillOpacity="0.55"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                </svg>
              </div>
            </div>

            {/* Editorial Story & Proof */}
            <div className="lg:col-span-7">
              <h2
                className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-medium text-[#758964] leading-[1.15] tracking-tight mb-4"
                style={{ textWrap: 'balance' }}
              >
                From Daily Notebooks To Fine Artist Pigments,
              </h2>
              <p className="text-lg font-semibold text-[#232D25] leading-snug mb-5">
                our curated Birgunj stationery lineup brings craft paper, smooth writing tools,
                and studio pigments straight to your doorstep.
              </p>
              <p className="text-sm sm:text-base text-[#4A534B] leading-relaxed mb-7 max-w-2xl">
                At {STORE_NAME} on Adarshnagar Main Road, every notebook, pen set, and watercolor
                palette is synced directly with our real-time store inventory. Reserve what you
                need online, confirm effortlessly on WhatsApp at{' '}
                <span className="font-mono-num font-medium text-[#1D241F]">
                  {STORE_PHONE_DISPLAY}
                </span>
                , and track your local Birgunj rider live.
              </p>

              {/* 4-point colored hairline proof grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-[#D8D1C2]">
                <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E2DCD0]">
                  <p className="text-sm font-semibold text-[#284B35] mb-1">
                    2–4 Hr Birgunj Express
                  </p>
                  <p className="text-xs text-[#545D55] leading-relaxed">
                    Fast local delivery across Adarshnagar, Ghantaghar, Maisthan &amp; wards.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E2DCD0]">
                  <p className="text-sm font-semibold text-[#8C4A20] mb-1">
                    WhatsApp Order Desk
                  </p>
                  <p className="text-xs text-[#545D55] leading-relaxed">
                    Instant Cash on Delivery, eSewa, or Khalti coordination on {STORE_PHONE_DISPLAY}.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E2DCD0]">
                  <p className="text-sm font-semibold text-[#1E3A5F] mb-1">
                    Live Store Inventory
                  </p>
                  <p className="text-xs text-[#545D55] leading-relaxed">
                    Real-time counter stock updates so every item in your cart is ready to pack.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E2DCD0]">
                  <p className="text-sm font-semibold text-[#7F382B] mb-1">
                    Live Order Tracking
                  </p>
                  <p className="text-xs text-[#545D55] leading-relaxed">
                    Follow Received, Confirmed, Packed, and Out for Delivery updates anytime.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Band 3: Multi-Color Arched Category Showcase & Live Store Catalog */}
      <section id="catalog" className="bg-[#F7F4ED] border-b border-[#DFD9CC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          {/* Centered Editorial Heading + Arched Multi-Color Category Tiles */}
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs font-medium tracking-wide text-[#6A756B] mb-2">
              Explore by Craft · Prices in NPR
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#758964] tracking-tight">
              Our Products
            </h2>
          </div>

          <div
            className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 max-w-4xl mx-auto mb-12"
            aria-label="Browse by stationery collection"
          >
            {ARCH_CATEGORIES.map((cat) => {
              const Icon = cat.Icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setSelectedCategory((curr) => (curr === cat.id ? 'All' : cat.id))
                  }
                  aria-pressed={isSelected}
                  className={`group flex flex-col items-center justify-center text-center pt-8 pb-6 px-4 rounded-t-[120px] rounded-b-2xl border transition-all duration-200 hover:-translate-y-0.5 ${
                    cat.bg
                  } ${cat.border} ${isSelected ? cat.activeRing : 'hover:shadow-sm'}`}
                >
                  <Icon
                    className={`w-7 h-7 mb-3 transition-transform duration-200 group-hover:scale-110 ${cat.iconColor}`}
                    aria-hidden="true"
                  />
                  <span className="text-sm font-semibold text-[#1D241F] leading-snug">
                    {cat.label}
                  </span>
                  <span className="text-[11px] text-[#535D54] mt-0.5">{cat.subtitle}</span>
                </button>
              );
            })}
          </div>

          {/* Filter Tabs + Search + Sort Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 mb-8 border-b border-[#DFD9CC]">
            <div
              role="tablist"
              aria-label="Filter stationery by category"
              className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0"
            >
              {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#223328] text-[#FAF8F3]'
                        : 'text-[#4B554C] hover:bg-[#EAE5D8] hover:text-[#1D241F]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex-1 sm:w-72">
                <Search
                  className="w-4 h-4 text-[#7D857D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor="catalog-search" className="sr-only">
                  Search products
                </label>
                <input
                  id="catalog-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notebooks, pens, SKU"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8D2C5] rounded-lg text-[#1D241F] placeholder:text-[#868E86] focus:outline-none focus:border-[#6F825C] focus:ring-2 focus:ring-[#6F825C]/20"
                />
              </div>

              <div className="shrink-0">
                <label htmlFor="catalog-sort" className="sr-only">
                  Sort products
                </label>
                <select
                  id="catalog-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as ProductSortOption)}
                  className="w-full sm:w-auto pl-3.5 pr-9 py-2.5 text-sm bg-[#FFFDF9] border border-[#D8D2C5] rounded-lg text-[#1D241F] focus:outline-none focus:border-[#6F825C]"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="stock_desc">Availability: Highest Stock</option>
                </select>
              </div>
            </div>
          </div>

          {/* Product Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="bg-[#FFFDF9] border border-[#E2DCD0] rounded-2xl overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-[#EAE5D8]" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-28 bg-[#EAE5D8] rounded" />
                    <div className="h-5 w-3/4 bg-[#EAE5D8] rounded" />
                    <div className="h-4 w-1/2 bg-[#EAE5D8] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleProducts.length === 0 ? (
            <div className="bg-[#FFFDF9] border border-[#DFD9CC] rounded-2xl p-12 text-center">
              <p className="font-display text-xl font-medium text-[#1D241F] mb-2">
                No matching stationery items found
              </p>
              <p className="text-sm text-[#5A635B] mb-6">
                Try clearing your search or switch to another collection to browse our Birgunj
                stock.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#223328] text-[#FAF8F3] text-sm font-medium hover:bg-[#18261D] transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7"
              data-testid="product-grid"
            >
              {visibleProducts.map((product) => {
                const outOfStock = product.stock <= 0;
                const lowStock =
                  product.stock > 0 && product.stock <= product.lowStockThreshold;
                const wasJustAdded = justAddedId === product.id;

                return (
                  <article
                    key={product.id}
                    className="group bg-[#FFFDF9] border border-[#E2DCD0] rounded-2xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-[#C9C1B0]"
                  >
                    <button
                      type="button"
                      onClick={() => onInspectProduct(product)}
                      aria-label={`View details for ${product.name}`}
                      className="block w-full text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#6F825C]"
                    >
                      <ProductMedia
                        imageUrl={product.imageUrl}
                        alt={product.name}
                        category={product.category}
                        className="aspect-[4/3] w-full"
                      />
                    </button>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                          <span className="truncate text-[#666F67]">
                            <span className={`font-semibold ${CATEGORY_TEXT_ACCENT[product.category]}`}>
                              {product.category}
                            </span>{' '}
                            · <span className="font-mono-num">{product.sku}</span>
                          </span>
                          <span
                            className={`whitespace-nowrap shrink-0 font-medium ${
                              outOfStock
                                ? 'text-[#9B2C2C]'
                                : lowStock
                                  ? 'text-[#A05A1F]'
                                  : 'text-[#285E3B]'
                            }`}
                          >
                            {outOfStock
                              ? 'Out of stock'
                              : lowStock
                                ? `Low · ${product.stock} left`
                                : `${product.stock} in stock`}
                          </span>
                        </div>

                        <h3 className="text-base font-semibold text-[#1B241E] leading-snug mb-1">
                          <button
                            type="button"
                            onClick={() => onInspectProduct(product)}
                            className="text-left hover:text-[#5B7249] transition-colors"
                          >
                            {product.name}
                          </button>
                        </h3>

                        <p className="text-xs text-[#646D65] line-clamp-1">
                          {product.specs}
                        </p>
                      </div>

                      <div className="pt-3.5 border-t border-[#EEEAE0] flex items-center justify-between gap-3">
                        <div>
                          <p className="font-mono-num text-base font-semibold text-[#1B241E]">
                            {formatNpr(product.priceNpr)}
                          </p>
                          <p className="text-[11px] text-[#6B746C]">{product.unit}</p>
                        </div>

                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => handleQuickAdd(product)}
                          aria-label={`Add ${product.name} to cart`}
                          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                            outOfStock
                              ? 'bg-[#EAE6DC] text-[#9A9E96] cursor-not-allowed'
                              : wasJustAdded
                                ? 'bg-[#1F6A41] text-white'
                                : 'bg-[#223328] text-[#FAF8F3] hover:bg-[#17241B]'
                          }`}
                        >
                          {wasJustAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              Added
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 text-[#B7C6A5]" aria-hidden="true" />
                              {outOfStock ? 'Sold Out' : 'Add to Cart'}
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Band 4: Rich Botanical Forest Color Block (WhatsApp Ordering & Birgunj Delivery) */}
      <section className="bg-[#203227] text-[#FAF8F3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-wide text-[#B7C6A5] mb-2">
                Seamless Ordering in Birgunj
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#FAF8F3] tracking-tight mb-3">
                From online cart to WhatsApp dispatch in under a minute
              </h2>
              <p className="text-sm text-[#D5DBD2] leading-relaxed">
                Every order connects straight to our Birgunj store counter and WhatsApp desk at{' '}
                <span className="font-mono-num font-semibold text-[#E5BC82]">
                  {STORE_PHONE_DISPLAY}
                </span>{' '}
                for instant confirmation and live updates.
              </p>
            </div>

            <a
              href={buildWhatsAppSupportUrl('Direct Stationery Order')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#A5B395] text-[#171E19] text-sm font-semibold hover:bg-[#B8C5A9] transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              Chat on WhatsApp
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-[#293E31] border border-[#3B5444]">
              <p className="font-mono-num text-xs font-semibold text-[#E5BC82] mb-2.5">
                01. Reserve Stock Online
              </p>
              <h3 className="text-base font-semibold text-[#FAF8F3] mb-2">
                Pick notebooks, pens &amp; art kits
              </h3>
              <p className="text-sm text-[#CDD5CA] leading-relaxed">
                Add items to your bag and select Birgunj Express, Standard Delivery, or free
                30-minute store pickup in Adarshnagar.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#293E31] border border-[#3B5444]">
              <p className="font-mono-num text-xs font-semibold text-[#B7C6A5] mb-2.5">
                02. Confirm via WhatsApp
              </p>
              <h3 className="text-base font-semibold text-[#FAF8F3] mb-2">
                One-tap itemized WhatsApp order
              </h3>
              <p className="text-sm text-[#CDD5CA] leading-relaxed">
                Your bag automatically formats into a clean WhatsApp order with your unique
                Tracking ID for Cash on Delivery or eSewa/Khalti payment.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-[#293E31] border border-[#3B5444]">
              <p className="font-mono-num text-xs font-semibold text-[#E2A58A] mb-2.5">
                03. Track Live Updates
              </p>
              <h3 className="text-base font-semibold text-[#FAF8F3] mb-2">
                Follow delivery across Birgunj
              </h3>
              <p className="text-sm text-[#CDD5CA] leading-relaxed">
                Enter your Order ID in Track Order anytime to watch confirmation, packing, and
                local rider dispatch updates in real time.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Band 5: Deep Espresso Boutique Footer */}
      <footer className="bg-[#161D18] text-[#D7D2C6] border-t border-[#2A352D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-[#2B362E]">
            <div>
              <p className="font-display text-xl font-semibold text-[#FAF8F3] mb-2">
                {STORE_NAME}
              </p>
              <p className="text-sm text-[#B8B4A8] leading-relaxed max-w-xs">
                Birgunj&apos;s curated neighborhood and online destination for fine notebooks,
                writing instruments, school essentials, and artist supplies.
              </p>
            </div>

            <div className="space-y-2 text-sm text-[#C8C3B8]">
              <p className="font-semibold text-[#FAF8F3] mb-2">Visit or Contact Us</p>
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#A5B395] mt-0.5 shrink-0" aria-hidden="true" />
                <span>{STORE_ADDRESS}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#A5B395] shrink-0" aria-hidden="true" />
                <a
                  href={`tel:${STORE_PHONE_DISPLAY.replace(/\s+/g, '')}`}
                  className="font-mono-num hover:text-[#E5BC82] transition-colors"
                >
                  {STORE_PHONE_DISPLAY}
                </a>
              </p>
              <p className="text-xs text-[#9C9A90] pt-1">{STORE_HOURS}</p>
            </div>

            <div className="space-y-2 text-sm">
              <p className="font-semibold text-[#FAF8F3] mb-2">Store Links</p>
              <div className="flex flex-col items-start gap-1.5 text-[#C8C3B8]">
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="hover:text-[#A5B395] transition-colors"
                >
                  Track an Order
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('support')}
                  className="hover:text-[#A5B395] transition-colors"
                >
                  WhatsApp Customer Support
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-[#A5B395] transition-colors"
                >
                  Store Inventory Admin
                </button>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9C9A90]">
            <p>© {new Date().getFullYear()} {STORE_NAME}, Birgunj. All rights reserved.</p>
            <a
              href={buildWhatsAppSupportUrl('General Inquiry')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[#A5B395] font-medium hover:text-[#C5D2B5]"
            >
              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
              WhatsApp Order Desk: {STORE_PHONE_DISPLAY}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
