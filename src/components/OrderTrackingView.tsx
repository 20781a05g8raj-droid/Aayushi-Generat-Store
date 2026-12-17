import { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  MessageCircle,
  Package,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import type { Order, OrderTracking } from '../types/store';
import {
  buildWhatsAppSupportUrl,
  DELIVERY_OPTIONS,
  formatNpr,
  getOrderProgressIndex,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STAGES,
  STORE_PHONE_DISPLAY,
} from '../utils/storeLogic';
import { subscribeLiveTrackingCode } from '../lib/storeService';

interface OrderTrackingViewProps {
  initialCode: string;
  recentOrders: Order[];
}

export function OrderTrackingView({
  initialCode,
  recentOrders,
}: OrderTrackingViewProps) {
  const [inputCode, setInputCode] = useState(initialCode);
  const [activeCode, setActiveCode] = useState(initialCode);
  const [tracking, setTracking] = useState<OrderTracking | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(Boolean(initialCode));

  useEffect(() => {
    if (initialCode) {
      setInputCode(initialCode);
      setActiveCode(initialCode);
      setHasSearched(true);
    }
  }, [initialCode]);

  useEffect(() => {
    if (!activeCode.trim()) {
      setTracking(null);
      return;
    }
    setLoading(true);
    const unsub = subscribeLiveTrackingCode(activeCode, (result) => {
      setTracking(result);
      setLoading(false);
    });
    return unsub;
  }, [activeCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toUpperCase();
    setHasSearched(true);
    setActiveCode(cleaned);
  };

  const progressIndex = tracking ? getOrderProgressIndex(tracking.status) : -1;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-2xl mb-8">
        <p className="text-xs font-medium tracking-wide text-[#6F825C] mb-1.5">
          Real-Time Birgunj Order Status
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B241E] tracking-tight mb-3">
          Track Your Stationery Order
        </h1>
        <p className="text-sm text-[#545D55] leading-relaxed">
          Enter your Order ID (for example <span className="font-mono-num text-[#1B241E]">AG-XXXXXX</span>)
          to view live confirmation, packing, and Birgunj rider delivery updates.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#FAF8F3] border border-[#DDD6C8] rounded-2xl p-5 sm:p-6 mb-8"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#7D857D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="tracking-code-input" className="sr-only">
              Order Tracking ID
            </label>
            <input
              id="tracking-code-input"
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              placeholder="Enter Order ID (e.g. AG-7K2M9P)"
              className="w-full pl-10 pr-4 py-3 text-sm font-mono-num uppercase bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg text-[#1B241E] placeholder:text-[#8A918A] focus:outline-none focus:border-[#6F825C] focus:ring-2 focus:ring-[#6F825C]/20"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-[#223328] text-[#FAF8F3] text-sm font-semibold hover:bg-[#17241B] transition-colors whitespace-nowrap shrink-0"
          >
            Track Live Status
          </button>
        </div>

        {/* Recent Orders Quick Select */}
        {recentOrders.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[#E6DFD2] flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#606961] mr-1">Your recent orders:</span>
            {recentOrders.slice(0, 5).map((ord) => (
              <button
                key={ord.id}
                type="button"
                onClick={() => {
                  setInputCode(ord.trackingCode);
                  setActiveCode(ord.trackingCode);
                  setHasSearched(true);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-mono-num font-medium border transition-colors ${
                  activeCode === ord.trackingCode
                    ? 'border-[#223328] bg-[#223328] text-[#FAF8F3]'
                    : 'border-[#D8D1C2] bg-[#EFECE3] text-[#2C362E] hover:border-[#6F825C]'
                }`}
              >
                {ord.trackingCode}
              </button>
            ))}
          </div>
        )}
      </form>

      {/* Live Result Panel */}
      {loading ? (
        <div className="bg-[#FAF8F3] border border-[#DDD6C8] rounded-2xl p-10 text-center text-sm text-[#5A635B]">
          Checking live status for <span className="font-mono-num text-[#1B241E]">{activeCode}</span>...
        </div>
      ) : tracking ? (
        <div
          className="bg-[#FAF8F3] border border-[#DDD6C8] rounded-2xl overflow-hidden shadow-xs"
          data-testid="tracking-result"
        >
          {/* Deep Forest Color-Blocked Summary Header */}
          <div className="p-6 sm:p-8 bg-[#203227] text-[#FAF8F3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#C6D3B8] mb-1">
                <span>Order Tracking</span>
                <span aria-hidden="true">·</span>
                <span>{DELIVERY_OPTIONS[tracking.deliveryMethod].label}</span>
                <span aria-hidden="true">·</span>
                <span>{tracking.deliveryArea}, Birgunj</span>
              </div>
              <h2 className="font-mono-num text-2xl font-semibold text-[#FAF8F3]">
                {tracking.trackingCode}
              </h2>
            </div>

            <div className="sm:text-right">
              <p className="text-xs text-[#B7C6A5] mb-0.5">Current Status</p>
              <p
                className={`text-sm font-semibold ${
                  tracking.status === 'cancelled'
                    ? 'text-[#F5A8A8]'
                    : tracking.status === 'delivered'
                      ? 'text-[#B7DFBA]'
                      : 'text-[#E5BC82]'
                }`}
              >
                {ORDER_STATUS_LABELS[tracking.status]}
              </p>
            </div>
          </div>

          {/* 5-Stage Timeline */}
          <div className="p-6 sm:p-8 border-b border-[#E4DDD0] bg-[#FFFDF9]">
            {tracking.status === 'cancelled' ? (
              <div className="flex items-start gap-3 p-4 rounded-lg bg-[#FDF2F2] border border-[#F5C6C6] text-[#9B2C2C]">
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold">Order Cancelled</p>
                  <p className="text-xs mt-1 text-[#8A2626]">
                    This order has been cancelled. Contact Aayushi General on WhatsApp if you
                    would like to place a revised stationery order.
                  </p>
                </div>
              </div>
            ) : (
              <ol className="relative space-y-6">
                {ORDER_STATUS_STAGES.map((stage, idx) => {
                  const completed = idx < progressIndex;
                  const current = idx === progressIndex;
                  const isLast = idx === ORDER_STATUS_STAGES.length - 1;
                  return (
                    <li key={stage.status} className="relative flex items-start gap-4">
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className={`absolute left-[15px] top-8 w-[2px] h-[calc(100%+0.75rem)] ${
                            completed ? 'bg-[#5C714A]' : 'bg-[#E2DDD0]'
                          }`}
                        />
                      )}
                      <div
                        className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 border ${
                          completed
                            ? 'bg-[#285E3B] border-[#285E3B] text-white'
                            : current
                              ? 'bg-[#8C4A20] border-[#8C4A20] text-[#FAF8F3]'
                              : 'bg-[#FAF8F3] border-[#D4CDBF] text-[#949B92]'
                        }`}
                      >
                        {completed ? (
                          <Check className="w-4 h-4" />
                        ) : current ? (
                          <Truck className="w-4 h-4" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <div className="pt-0.5">
                        <p
                          className={`text-sm font-semibold ${
                            completed || current ? 'text-[#1B241E]' : 'text-[#949B92]'
                          }`}
                        >
                          {stage.label}
                          {current && (
                            <span className="ml-2 text-xs font-medium text-[#8C4A20]">
                              · Current step
                            </span>
                          )}
                        </p>
                        <p
                          className={`text-xs mt-0.5 leading-relaxed ${
                            completed || current ? 'text-[#545D55]' : 'text-[#9BA299]'
                          }`}
                        >
                          {stage.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          {/* Order Metadata & WhatsApp Help */}
          <div className="p-6 sm:p-8 bg-[#EFECE3] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5 text-xs text-[#545D55]">
              <p className="flex items-center gap-2 text-[#1B241E] font-medium">
                <Package className="w-4 h-4 text-[#6F825C]" />
                <span>
                  {tracking.itemCount} item(s): {tracking.itemSummary}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#8C4A20]" />
                <span>Estimated delivery: {tracking.estimatedDelivery}</span>
              </p>
              <p>
                Total Payable:{' '}
                <span className="font-mono-num font-semibold text-[#1B241E]">
                  {formatNpr(tracking.totalNpr)}
                </span>
              </p>
            </div>

            <a
              href={buildWhatsAppSupportUrl(
                'Live Order Update',
                tracking.trackingCode,
                `Hi Aayushi General, could you share a live delivery update for order ${tracking.trackingCode}?`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E6B42] text-white text-sm font-medium hover:bg-[#175534] transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Support ({STORE_PHONE_DISPLAY})
            </a>
          </div>
        </div>
      ) : hasSearched ? (
        <div className="bg-[#FAF8F3] border border-[#DDD6C8] rounded-2xl p-10 text-center">
          <p className="font-display text-lg font-medium text-[#1B241E] mb-2">
            No order found for &ldquo;{activeCode}&rdquo;
          </p>
          <p className="text-sm text-[#5A635B] mb-6 max-w-md mx-auto">
            Double-check your Order ID (starts with <span className="font-mono-num">AG-</span>)
            from your WhatsApp confirmation message, or reach our Birgunj desk directly.
          </p>
          <a
            href={buildWhatsAppSupportUrl('Order Lookup Help', activeCode)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E6B42] text-white text-sm font-medium hover:bg-[#175534]"
          >
            <MessageCircle className="w-4 h-4" />
            Ask on WhatsApp
          </a>
        </div>
      ) : (
        <div className="bg-[#FAF8F3] border border-[#DDD6C8] rounded-2xl p-10 text-center">
          <p className="font-display text-lg font-medium text-[#1B241E] mb-2">
            Ready to check your Birgunj delivery
          </p>
          <p className="text-sm text-[#5A635B] max-w-md mx-auto">
            Place an order from the Shop tab to receive an instant Tracking ID, or enter an
            existing <span className="font-mono-num">AG-</span> code above.
          </p>
        </div>
      )}
    </div>
  );
}
