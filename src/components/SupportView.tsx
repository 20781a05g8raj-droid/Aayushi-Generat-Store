import { useState } from 'react';
import { Clock, MapPin, MessageCircle, Phone, Truck } from 'lucide-react';
import {
  BIRGUNJ_DELIVERY_AREAS,
  buildWhatsAppSupportUrl,
  DELIVERY_OPTIONS,
  formatNpr,
  STORE_ADDRESS,
  STORE_HOURS,
  STORE_NAME,
  STORE_PHONE_DISPLAY,
} from '../utils/storeLogic';

const SUPPORT_TOPICS = [
  'Product Availability & Recommendation',
  'Birgunj Local Delivery Timing',
  'Bulk School / Office Stationery Quote',
  'Order Status or Change Request',
  'Return or Replacement Assistance',
];

export function SupportView() {
  const [topic, setTopic] = useState(SUPPORT_TOPICS[0]);
  const [orderCode, setOrderCode] = useState('');
  const [message, setMessage] = useState('');

  const whatsappHref = buildWhatsAppSupportUrl(topic, orderCode, message);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-medium tracking-wide text-[#6F825C] mb-1.5">
          Direct WhatsApp Customer Care · Birgunj
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1B241E] tracking-tight mb-3">
          Customer Support &amp; Birgunj Delivery Desk
        </h1>
        <p className="text-sm text-[#545D55] leading-relaxed">
          Need help picking notebooks for school, bulk office supplies, or checking a live
          delivery? Chat directly with our store counter on WhatsApp at{' '}
          <span className="font-mono-num font-semibold text-[#1B241E]">
            {STORE_PHONE_DISPLAY}
          </span>
          .
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: WhatsApp Message Composer */}
        <div className="lg:col-span-7 bg-[#FAF8F3] border border-[#DDD6C8] rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-2xl font-semibold text-[#758964] mb-1.5">
            Message {STORE_NAME} on WhatsApp
          </h2>
          <p className="text-xs text-[#606961] mb-6">
            Pre-fill your inquiry below and launch a direct WhatsApp conversation with our Birgunj desk.
          </p>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="support-topic"
                className="block text-xs font-semibold text-[#232D25] mb-1.5"
              >
                How can we help?
              </label>
              <select
                id="support-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg text-[#1B241E] focus:outline-none focus:border-[#6F825C]"
              >
                {SUPPORT_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="support-order-id"
                className="block text-xs font-semibold text-[#232D25] mb-1.5"
              >
                Order ID (Optional)
              </label>
              <input
                id="support-order-id"
                type="text"
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                placeholder="e.g. AG-7K2M9P"
                className="w-full px-3.5 py-2.5 text-sm font-mono-num uppercase bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg text-[#1B241E] focus:outline-none focus:border-[#6F825C]"
              />
            </div>

            <div>
              <label
                htmlFor="support-message"
                className="block text-xs font-semibold text-[#232D25] mb-1.5"
              >
                Your Message
              </label>
              <textarea
                id="support-message"
                rows={4}
                maxLength={400}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us the stationery items, quantities, or Birgunj delivery question..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDF9] border border-[#D4CDBF] rounded-lg text-[#1B241E] focus:outline-none focus:border-[#6F825C]"
              />
            </div>

            <div className="pt-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#1E6B42] text-white text-sm font-semibold hover:bg-[#175534] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Open WhatsApp Chat ({STORE_PHONE_DISPLAY})
              </a>
            </div>
          </div>
        </div>

        {/* Right: Deep Forest Store Info & Warm Sand Delivery Schedule */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#203227] text-[#FAF8F3] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#FAF8F3]">
              Birgunj Flagship Store
            </h2>

            <div className="space-y-3 text-sm text-[#D4DBD0]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#A5B395] mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-[#FAF8F3]">Address</p>
                  <p className="text-xs text-[#C8D1C4] mt-0.5">{STORE_ADDRESS}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#E5BC82] mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-[#FAF8F3]">Phone &amp; WhatsApp Desk</p>
                  <a
                    href={`tel:${STORE_PHONE_DISPLAY.replace(/\s+/g, '')}`}
                    className="font-mono-num text-xs text-[#E5BC82] hover:underline"
                  >
                    {STORE_PHONE_DISPLAY}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#A5B395] mt-0.5 shrink-0" />
                <div>
                  <p className="font-medium text-[#FAF8F3]">Store Hours</p>
                  <p className="text-xs text-[#C8D1C4] mt-0.5">{STORE_HOURS}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#EFECE3] border border-[#DDD6C8] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#8C4A20]" />
              <h2 className="font-display text-xl font-semibold text-[#1B241E]">
                Local Birgunj Delivery Rates
              </h2>
            </div>

            <div className="divide-y divide-[#DFD8CA] text-xs">
              {Object.values(DELIVERY_OPTIONS).map((opt) => (
                <div key={opt.id} className="py-3 first:pt-0 last:pb-0 flex justify-between gap-4">
                  <div>
                    <p className="font-semibold text-[#1B241E]">{opt.label}</p>
                    <p className="text-[#5C655D] mt-0.5">{opt.eta}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-num font-semibold text-[#1B241E]">
                      {opt.feeNpr === 0 ? 'FREE' : formatNpr(opt.feeNpr)}
                    </p>
                    {opt.freeThresholdNpr ? (
                      <p className="text-[11px] text-[#285E3B]">
                        Free over {formatNpr(opt.freeThresholdNpr)}
                      </p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-xs text-[#545D55] pt-2 border-t border-[#DFD8CA] leading-relaxed">
              <span className="font-medium text-[#1B241E]">Covered areas:</span>{' '}
              {BIRGUNJ_DELIVERY_AREAS.slice(0, -1).join(' · ')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
