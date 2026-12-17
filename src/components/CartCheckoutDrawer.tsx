import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  CartItem,
  CheckoutFormInput,
  DeliveryMethod,
  Order,
  OrderTracking,
  PaymentMethod,
  Product,
} from '../types/store';
import {
  BIRGUNJ_DELIVERY_AREAS,
  buildWhatsAppOrderMessage,
  buildWhatsAppOrderUrl,
  calculateCartTotals,
  DELIVERY_OPTIONS,
  formatNpr,
  PAYMENT_LABELS,
  STORE_PHONE_DISPLAY,
  validateCheckoutForm,
} from '../utils/storeLogic';
import { ProductMedia } from './ProductMedia';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  productMap: Record<string, Product>;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onSubmitOrder: (form: CheckoutFormInput) => Promise<{ order: Order; tracking: OrderTracking }>;
  onMarkWhatsappSent: (order: Order) => Promise<void>;
  onTrackOrder: (trackingCode: string) => void;
  user: User | null;
  onSignInGoogle: () => Promise<void>;
}

type DrawerStep = 'bag' | 'checkout' | 'confirmed';

export function CartCheckoutDrawer({
  open,
  onClose,
  cartItems,
  productMap,
  onUpdateQuantity,
  onRemoveItem,
  onSubmitOrder,
  onMarkWhatsappSent,
  onTrackOrder,
  user,
  onSignInGoogle,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('bag');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('birgunj_standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryArea, setDeliveryArea] = useState(BIRGUNJ_DELIVERY_AREAS[0]);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  if (!open) return null;

  const totals = calculateCartTotals(cartItems, productMap, deliveryMethod);

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
    }
    onClose();
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const form: CheckoutFormInput = {
      customerName,
      customerPhone,
      deliveryArea,
      deliveryAddress,
      deliveryMethod,
      paymentMethod,
      notes,
    };

    const validation = validateCheckoutForm(form, cartItems, productMap);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const { order } = await onSubmitOrder(form);
      setConfirmedOrder(order);
      setStep('confirmed');
    } catch (err) {
      setErrors({
        submit:
          err instanceof Error
            ? err.message
            : 'Unable to submit order right now. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!confirmedOrder) return;
    try {
      await navigator.clipboard.writeText(buildWhatsAppOrderMessage(confirmedOrder));
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 1800);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#161D18]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart and WhatsApp checkout"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg bg-[#FAF8F3] h-full flex flex-col shadow-2xl border-l border-[#DDD6C8]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 bg-[#203227] text-[#FAF8F3] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => {
                  setErrors({});
                  setStep('bag');
                }}
                aria-label="Back to shopping bag"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#D4DCCE] hover:bg-[#2B4234]"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-xl font-semibold text-[#FAF8F3]">
              {step === 'bag'
                ? `Your Bag (${totals.itemCount})`
                : step === 'checkout'
                  ? 'Secure Birgunj Checkout'
                  : 'Order Confirmed'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close cart drawer"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#D4DCCE] hover:bg-[#2B4234] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'bag' && (
            <>
              {cartItems.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="w-12 h-12 rounded-xl bg-[#EAE5D8] text-[#6F825C] flex items-center justify-center mx-auto mb-4">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <p className="font-display text-lg font-medium text-[#1B241E] mb-1.5">
                    Your stationery bag is empty
                  </p>
                  <p className="text-sm text-[#5A635B] mb-6">
                    Add notebooks, pens, or art supplies to place an order for Birgunj delivery.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-5 py-2.5 rounded-lg bg-[#223328] text-[#FAF8F3] text-sm font-medium hover:bg-[#17241B]"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Line Items */}
                  <ul className="divide-y divide-[#E4DDD0]">
                    {cartItems.map((entry) => {
                      const product = productMap[entry.productId];
                      if (!product) return null;
                      return (
                        <li key={entry.productId} className="py-4 first:pt-0 flex gap-4">
                          <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0 border border-[#DDD6C8]">
                            <ProductMedia
                              imageUrl={product.imageUrl}
                              alt={product.name}
                              category={product.category}
                              className="w-full h-full"
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-[#1B241E] leading-snug">
                                {product.name}
                              </p>
                              <button
                                type="button"
                                onClick={() => onRemoveItem(product.id)}
                                aria-label={`Remove ${product.name} from cart`}
                                className="p-1 text-[#8D938B] hover:text-[#9B2C2C] transition-colors shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <p className="text-xs text-[#646D65] mb-2.5">
                              {formatNpr(product.priceNpr)} · {product.stock} in stock
                            </p>

                            <div className="flex items-center justify-between gap-3">
                              <div className="inline-flex items-center border border-[#D4CDBF] rounded-md bg-[#FFFDF9]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateQuantity(product.id, entry.quantity - 1)
                                  }
                                  aria-label={`Decrease quantity of ${product.name}`}
                                  className="w-8 h-8 flex items-center justify-center text-[#2C362E] hover:bg-[#EFEBE0]"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-9 text-center font-mono-num text-xs font-semibold text-[#1B241E]">
                                  {entry.quantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={entry.quantity >= product.stock}
                                  onClick={() =>
                                    onUpdateQuantity(product.id, entry.quantity + 1)
                                  }
                                  aria-label={`Increase quantity of ${product.name}`}
                                  className="w-8 h-8 flex items-center justify-center text-[#2C362E] hover:bg-[#EFEBE0] disabled:text-[#C5C2B8]"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <span className="font-mono-num text-sm font-semibold text-[#1B241E]">
                                {formatNpr(product.priceNpr * entry.quantity)}
                              </span>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Delivery Option Selector */}
                  <div className="pt-4 border-t border-[#E4DDD0]">
                    <p className="text-sm font-semibold text-[#1B241E] mb-3">
                      Birgunj Delivery Option
                    </p>
                    <div className="space-y-2.5">
                      {(Object.keys(DELIVERY_OPTIONS) as DeliveryMethod[]).map((methodKey) => {
                        const opt = DELIVERY_OPTIONS[methodKey];
                        const selected = deliveryMethod === methodKey;
                        const qualifiesFree =
                          opt.freeThresholdNpr !== null &&
                          totals.subtotalNpr >= opt.freeThresholdNpr;
                        return (
                          <label
                            key={methodKey}
                            className={`flex items-start gap-3 p-3.5 rounded-lg border cursor-pointer transition-colors ${
                              selected
                                ? 'border-[#5C714A] bg-[#E8EFE2]/70'
                                : 'border-[#DFD9CC] bg-[#FFFDF9] hover:border-[#C7BFAE]'
                            }`}
                          >
                            <input
                              type="radio"
                              name="deliveryMethod"
                              value={methodKey}
                              checked={selected}
                              onChange={() => {
                                setDeliveryMethod(methodKey);
                                if (methodKey === 'store_pickup') {
                                  setPaymentMethod('store_pay');
                                } else if (paymentMethod === 'store_pay') {
                                  setPaymentMethod('cod');
                                }
                              }}
                              className="mt-1 accent-[#223328]"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-medium text-[#1B241E]">
                                  {opt.label}
                                </span>
                                <span className="font-mono-num text-xs font-semibold text-[#285E3B] whitespace-nowrap">
                                  {opt.feeNpr === 0 || qualifiesFree
                                    ? 'FREE'
                                    : formatNpr(opt.feeNpr)}
                                </span>
                              </div>
                              <p className="text-xs text-[#606961] mt-0.5">{opt.eta}</p>
                            </div>
                          </label>
                        );
                      })}
                    </div>

                    {totals.freeDeliveryGapNpr > 0 && (
                      <p className="text-xs text-[#545D55] mt-3">
                        Add{' '}
                        <span className="font-mono-num font-semibold text-[#8C4A20]">
                          {formatNpr(totals.freeDeliveryGapNpr)}
                        </span>{' '}
                        more for free {DELIVERY_OPTIONS[deliveryMethod].label.toLowerCase()}.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-4" noValidate>
              {!user && (
                <div className="p-3.5 rounded-lg bg-[#EFECE3] border border-[#DDD6C8] flex items-center justify-between gap-3">
                  <p className="text-xs text-[#4A534B] leading-relaxed">
                    Checkout works immediately as a guest, or sign in with Google to sync order
                    history across devices.
                  </p>
                  <button
                    type="button"
                    onClick={() => void onSignInGoogle()}
                    className="text-xs font-semibold text-[#223328] underline hover:text-[#5C714A] whitespace-nowrap shrink-0"
                  >
                    Sign In
                  </button>
                </div>
              )}

              {errors.cart && (
                <p role="alert" className="text-xs font-medium text-[#9B2C2C] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg p-3">
                  {errors.cart}
                </p>
              )}
              {errors.submit && (
                <p role="alert" className="text-xs font-medium text-[#9B2C2C] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg p-3">
                  {errors.submit}
                </p>
              )}

              <div>
                <label
                  htmlFor="checkout-name"
                  className="block text-xs font-semibold text-[#232D25] mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  required
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Aarav Gupta"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg text-[#1B241E] focus:outline-none focus:border-[#6F825C] focus:ring-2 focus:ring-[#6F825C]/20"
                />
                {errors.customerName && (
                  <p className="text-xs text-red-700 mt-1">{errors.customerName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-semibold text-[#232D25] mb-1.5"
                >
                  WhatsApp / Mobile Number (Nepal)
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  required
                  maxLength={20}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+977 98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg text-[#1B241E] focus:outline-none focus:border-[#6F825C] focus:ring-2 focus:ring-[#6F825C]/20"
                />
                {errors.customerPhone && (
                  <p className="text-xs text-red-700 mt-1">{errors.customerPhone}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-area"
                  className="block text-xs font-semibold text-[#232D25] mb-1.5"
                >
                  Birgunj Neighborhood / Ward
                </label>
                <select
                  id="checkout-area"
                  value={deliveryArea}
                  onChange={(e) => setDeliveryArea(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg text-[#1B241E] focus:outline-none focus:border-[#6F825C]"
                >
                  {BIRGUNJ_DELIVERY_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area}
                    </option>
                  ))}
                </select>
                {errors.deliveryArea && (
                  <p className="text-xs text-red-700 mt-1">{errors.deliveryArea}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-address"
                  className="block text-xs font-semibold text-[#232D25] mb-1.5"
                >
                  {deliveryMethod === 'store_pickup'
                    ? 'Pickup Timing Note (Optional)'
                    : 'Street Address & Nearby Landmark'}
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  required={deliveryMethod !== 'store_pickup'}
                  maxLength={240}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder={
                    deliveryMethod === 'store_pickup'
                      ? 'e.g. Picking up at 4:00 PM today'
                      : 'e.g. Near Ghantaghar Chowk, House #14'
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg text-[#1B241E] focus:outline-none focus:border-[#6F825C] focus:ring-2 focus:ring-[#6F825C]/20"
                />
                {errors.deliveryAddress && (
                  <p className="text-xs text-red-700 mt-1">{errors.deliveryAddress}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-payment"
                  className="block text-xs font-semibold text-[#232D25] mb-1.5"
                >
                  Payment Preference
                </label>
                <select
                  id="checkout-payment"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg text-[#1B241E] focus:outline-none focus:border-[#6F825C]"
                >
                  {(Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map((key) => (
                    <option key={key} value={key}>
                      {PAYMENT_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="checkout-notes"
                  className="block text-xs font-semibold text-[#232D25] mb-1.5"
                >
                  Special Instructions (Optional)
                </label>
                <textarea
                  id="checkout-notes"
                  rows={2}
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Preferred notebook ruling, ink color, or delivery timing..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg text-[#1B241E] focus:outline-none focus:border-[#6F825C] focus:ring-2 focus:ring-[#6F825C]/20"
                />
                {errors.notes && (
                  <p className="text-xs text-red-700 mt-1">{errors.notes}</p>
                )}
              </div>

              <div className="flex items-start gap-2.5 pt-2 text-xs text-[#5A635B]">
                <ShieldCheck className="w-4 h-4 text-[#285E3B] shrink-0 mt-0.5" />
                <p>
                  Placing this order reserves live stock immediately and generates your itemized
                  WhatsApp dispatch slip for {STORE_PHONE_DISPLAY}.
                </p>
              </div>
            </form>
          )}

          {step === 'confirmed' && confirmedOrder && (
            <div className="space-y-6">
              <div className="p-5 rounded-xl bg-[#E4EFE2] border border-[#BFD4BA]">
                <div className="flex items-center gap-2.5 text-[#1F4A2F] font-semibold text-sm mb-2">
                  <CheckCircle2 className="w-5 h-5 text-[#285E3B] shrink-0" />
                  <span>Order Reserved — Ready for WhatsApp Confirmation</span>
                </div>
                <p className="text-xs text-[#2B4E38] leading-relaxed mb-4">
                  Send your pre-filled order message to Aayushi General on WhatsApp so our
                  Birgunj team dispatches your stationery immediately.
                </p>
                <div className="bg-[#FFFDF9] border border-[#C6D8C2] rounded-lg px-4 py-3 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-[#606961]">Live Tracking ID</p>
                    <p
                      className="font-mono-num text-lg font-semibold text-[#1B241E]"
                      data-testid="confirmed-tracking-code"
                    >
                      {confirmedOrder.trackingCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onTrackOrder(confirmedOrder.trackingCode);
                      handleClose();
                    }}
                    className="text-xs font-semibold text-[#223328] underline hover:text-[#5C714A]"
                  >
                    Track Live Status
                  </button>
                </div>
              </div>

              {/* Primary WhatsApp Dispatch CTA */}
              <div className="space-y-2.5">
                <a
                  href={buildWhatsAppOrderUrl(confirmedOrder)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => void onMarkWhatsappSent(confirmedOrder)}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg bg-[#1E6B42] text-white text-sm font-semibold hover:bg-[#175534] transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  Send Order on WhatsApp ({STORE_PHONE_DISPLAY})
                </a>

                <button
                  type="button"
                  onClick={() => void handleCopyMessage()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#D4CDBF] bg-[#FFFDF9] text-[#2C362E] text-xs font-medium hover:bg-[#EFEBE0] transition-colors"
                >
                  {copiedMessage ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#285E3B]" />
                      Order Summary Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy WhatsApp Order Message
                    </>
                  )}
                </button>
              </div>

              {/* Receipt Summary */}
              <div className="border-t border-[#E4DDD0] pt-5 space-y-3 text-sm">
                <p className="font-semibold text-[#1B241E]">Order Summary</p>
                <div className="space-y-2 text-xs text-[#545D55]">
                  {confirmedOrder.items.map((item) => (
                    <div key={item.productId} className="flex justify-between gap-2">
                      <span>
                        {item.quantity}x {item.name}
                      </span>
                      <span className="font-mono-num text-[#1B241E] font-medium">
                        {formatNpr(item.unitPriceNpr * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-[#E9E3D7] pt-3 space-y-1 text-xs">
                  <div className="flex justify-between text-[#545D55]">
                    <span>Delivery ({DELIVERY_OPTIONS[confirmedOrder.deliveryMethod].label})</span>
                    <span className="font-mono-num">
                      {confirmedOrder.deliveryFeeNpr === 0
                        ? 'FREE'
                        : formatNpr(confirmedOrder.deliveryFeeNpr)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-semibold text-[#1B241E] pt-1">
                    <span>Total Payable</span>
                    <span className="font-mono-num">{formatNpr(confirmedOrder.totalNpr)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {step !== 'confirmed' && cartItems.length > 0 && (
          <div className="px-6 py-4 border-t border-[#DDD6C8] bg-[#EFECE3] space-y-3">
            <div className="space-y-1 text-xs text-[#545D55]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono-num text-[#1B241E]">
                  {formatNpr(totals.subtotalNpr)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{DELIVERY_OPTIONS[deliveryMethod].label}</span>
                <span className="font-mono-num text-[#1B241E]">
                  {totals.deliveryFeeNpr === 0 ? 'FREE' : formatNpr(totals.deliveryFeeNpr)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#1B241E] pt-1.5 border-t border-[#DDD6C8]">
                <span>Total</span>
                <span className="font-mono-num">{formatNpr(totals.totalNpr)}</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                key="bag-proceed-btn"
                type="button"
                onClick={() => {
                  setErrors({});
                  setStep('checkout');
                }}
                className="w-full py-3 px-4 rounded-lg bg-[#223328] text-[#FAF8F3] text-sm font-semibold hover:bg-[#17241B] transition-colors"
              >
                Proceed to Checkout
              </button>
            ) : (
              <button
                key="checkout-submit-btn"
                type="submit"
                form="checkout-form"
                disabled={submitting}
                className="w-full py-3 px-4 rounded-lg bg-[#1E6B42] text-white text-sm font-semibold hover:bg-[#175534] disabled:bg-[#B2B7AE] transition-colors"
              >
                {submitting
                  ? 'Confirming Stock & Order...'
                  : `Place Order · ${formatNpr(totals.totalNpr)}`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
