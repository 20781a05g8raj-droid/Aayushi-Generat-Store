import { useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { Product } from '../types/store';
import {
  buildWhatsAppDirectProductUrl,
  formatNpr,
  STORE_ADDRESS,
} from '../utils/storeLogic';
import { ProductMedia } from './ProductMedia';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= product.lowStockThreshold;
  const maxQty = Math.max(1, product.stock);
  const clampedQty = Math.min(quantity, maxQty);

  const handleAdd = () => {
    if (isOutOfStock) return;
    onAddToCart(product, clampedQty);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#161D18]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl bg-[#FAF8F3] rounded-2xl border border-[#DDD6C8] overflow-hidden shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-lg bg-[#FAF8F3]/90 border border-[#D8D1C2] text-[#2C362E] hover:text-[#161D18] hover:bg-white flex items-center justify-center transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 items-stretch">
          {/* Left: Product Imagery */}
          <div className="bg-[#EAE5D8] min-h-[280px] md:min-h-[420px]">
            <ProductMedia
              imageUrl={product.imageUrl}
              alt={product.name}
              category={product.category}
              className="w-full h-full aspect-[4/3] md:aspect-auto"
            />
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#646D65] mb-2">
                <span className="font-semibold text-[#5C714A]">{product.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{product.sku}</span>
                <span aria-hidden="true">·</span>
                <span>{product.unit}</span>
              </div>

              <h2
                id="product-modal-title"
                className="font-display text-2xl sm:text-3xl font-semibold text-[#1B241E] leading-tight mb-3"
              >
                {product.name}
              </h2>

              <div className="flex items-baseline justify-between gap-4 pb-5 mb-5 border-b border-[#E1DBD0]">
                <span className="font-mono-num text-2xl font-semibold text-[#1B241E]">
                  {formatNpr(product.priceNpr)}
                </span>
                <span
                  className={`text-xs font-medium ${
                    isOutOfStock
                      ? 'text-[#9B2C2C]'
                      : isLowStock
                        ? 'text-[#A05A1F]'
                        : 'text-[#285E3B]'
                  }`}
                >
                  {isOutOfStock
                    ? 'Out of stock'
                    : isLowStock
                      ? `Low stock · ${product.stock} left`
                      : `In stock · ${product.stock} available`}
                </span>
              </div>

              <p className="text-sm text-[#4A534B] leading-relaxed mb-4">
                {product.description}
              </p>

              <div className="text-xs text-[#5E675F] space-y-1.5 pt-2">
                <p>
                  <span className="font-medium text-[#1D241F]">Specifications:</span>{' '}
                  {product.specs}
                </p>
                <p>
                  <span className="font-medium text-[#1D241F]">Local Dispatch:</span>{' '}
                  Same-day delivery in Birgunj or 30-min pickup at {STORE_ADDRESS}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#E1DBD0]">
              {!isOutOfStock && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-[#2C362E]">Quantity</span>
                  <div className="inline-flex items-center border border-[#D4CDBF] rounded-lg bg-[#FFFDF9]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="w-10 h-10 flex items-center justify-center text-[#2C362E] hover:bg-[#EFEBE0] rounded-l-lg"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-12 text-center font-mono-num text-sm font-semibold text-[#1B241E]">
                      {clampedQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                      aria-label="Increase quantity"
                      className="w-10 h-10 flex items-center justify-center text-[#2C362E] hover:bg-[#EFEBE0] rounded-r-lg"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={handleAdd}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#223328] text-[#FAF8F3] text-sm font-medium hover:bg-[#17241B] disabled:bg-[#DDD8CC] disabled:text-[#8A8E86] transition-colors"
                >
                  <ShoppingBag className="w-4 h-4 text-[#B7C6A5]" />
                  {isOutOfStock
                    ? 'Out of Stock'
                    : `Add to Cart · ${formatNpr(product.priceNpr * clampedQty)}`}
                </button>

                <a
                  href={buildWhatsAppDirectProductUrl(product, clampedQty)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-[#1E6B42] text-[#1E6B42] bg-[#FFFDF9] hover:bg-[#E7F2EC] text-sm font-medium transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Order via WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
