import { Check, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  ORDER_STATUS_LABELS,
  Order,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
} from '../types';
import { formatBaht, formatThaiDateTime } from '../utils/promptpay';

interface OrderTrackerProps {
  orders: Order[];
  initialOrderId?: string;
  onBackToStore: () => void;
}

const TIMELINE_STEPS: { status: OrderStatus; title: string; subtitle: string }[] = [
  {
    status: OrderStatus.PENDING_PAYMENT,
    title: 'รับออเดอร์และตรวจสอบยอดชำระ',
    subtitle: 'ระบบได้รับคำสั่งซื้อแล้ว กำลังตรวจสอบการโอนเงิน',
  },
  {
    status: OrderStatus.PREPARING,
    title: 'กำลังชงเครื่องดื่มสด',
    subtitle: 'บาริสต้ากำลังชงชาและตักไข่มุกอุ่นลงแก้ว',
  },
  {
    status: OrderStatus.READY,
    title: 'พร้อมรับ / กำลังจัดส่ง',
    subtitle: 'เครื่องดื่มเสร็จเรียบร้อย พร้อมเสิร์ฟหรือส่งถึงมือคุณ',
  },
  {
    status: OrderStatus.COMPLETED,
    title: 'เสร็จสมบูรณ์',
    subtitle: 'ขอบคุณที่อุดหนุน Kaimook',
  },
];

function getStepIndex(status: OrderStatus): number {
  if (status === OrderStatus.CANCELLED) return -1;
  return TIMELINE_STEPS.findIndex((s) => s.status === status);
}

export function OrderTracker({
  orders,
  initialOrderId = '',
  onBackToStore,
}: OrderTrackerProps) {
  const [query, setQuery] = useState(initialOrderId);
  const [selectedOrderId, setSelectedOrderId] = useState(
    initialOrderId || orders[0]?.id || ''
  );

  useEffect(() => {
    if (initialOrderId) {
      setQuery(initialOrderId);
      setSelectedOrderId(initialOrderId);
    }
  }, [initialOrderId]);

  const normalized = query.trim().replace(/^#/, '').toLowerCase();
  const matchedOrder =
    orders.find((o) => o.id.toLowerCase() === selectedOrderId.toLowerCase()) ||
    orders.find(
      (o) =>
        o.id.toLowerCase().includes(normalized) ||
        o.customerPhone.replace(/\D/g, '').includes(normalized.replace(/\D/g, '') || '___')
    ) ||
    null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!normalized) return;
    const found = orders.find(
      (o) =>
        o.id.toLowerCase() === normalized ||
        o.id.toLowerCase().includes(normalized) ||
        (normalized.replace(/\D/g, '').length >= 4 &&
          o.customerPhone.replace(/\D/g, '').includes(normalized.replace(/\D/g, '')))
    );
    if (found) {
      setSelectedOrderId(found.id);
    } else {
      setSelectedOrderId('__NOT_FOUND__');
    }
  };

  const activeIndex = matchedOrder ? getStepIndex(matchedOrder.status) : -1;

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E3DFD8] pb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#1F1C19]">
            เช็กสถานะคิวเครื่องดื่ม
          </h1>
          <p className="mt-1.5 text-sm text-[#665F57]">
            กรอกหมายเลขคิว (เช่น KM-1044) หรือเบอร์โทรศัพท์ที่ใช้สั่งซื้อ
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToStore}
          className="text-sm font-medium text-[#3A2213] underline-offset-4 hover:underline"
        >
          กลับไปหน้าเมนู
        </button>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="mt-6 flex gap-3">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#857C72]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาด้วยหมายเลขคิว เช่น KM-1043 หรือเบอร์โทรศัพท์"
            className="w-full rounded-xl border border-[#E3DFD8] bg-white py-3 pl-10 pr-4 text-sm text-[#1F1C19] placeholder:text-[#968E84] focus:border-[#3A2213] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="shrink-0 rounded-xl bg-[#3A2213] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2A180D]"
        >
          ค้นหา
        </button>
      </form>

      {/* Recent orders quick switcher */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#665F57]">
        <span>คิวล่าสุด:</span>
        {orders.slice(0, 5).map((order) => (
          <button
            key={order.id}
            type="button"
            onClick={() => {
              setQuery(order.id);
              setSelectedOrderId(order.id);
            }}
            className={`font-mono tabular-nums transition-colors hover:text-[#1F1C19] ${
              selectedOrderId === order.id
                ? 'font-semibold text-[#3A2213] underline underline-offset-4'
                : ''
            }`}
          >
            #{order.id}
          </button>
        ))}
      </div>

      {selectedOrderId === '__NOT_FOUND__' || !matchedOrder ? (
        <div className="mt-10 rounded-2xl border border-[#E3DFD8] bg-white p-10 text-center">
          <p className="font-display text-lg font-semibold text-[#1F1C19]">
            ไม่พบหมายเลขคิวที่ค้นหา
          </p>
          <p className="mt-1.5 text-sm text-[#665F57]">
            ตรวจสอบหมายเลขคิวอีกครั้ง หรือเลือกจากรายการคิวล่าสุดด้านบน
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
          {/* Timeline */}
          <div className="rounded-2xl border border-[#E3DFD8] bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#EAE6DF] pb-4">
              <div>
                <p className="text-xs text-[#665F57]">หมายเลขคิว</p>
                <p className="font-mono text-2xl font-semibold tabular-nums text-[#1F1C19]">
                  #{matchedOrder.id}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#665F57]">สถานะปัจจุบัน</p>
                <p
                  className={`text-sm font-semibold ${
                    matchedOrder.status === OrderStatus.CANCELLED
                      ? 'text-[#B91C1C]'
                      : matchedOrder.status === OrderStatus.COMPLETED
                        ? 'text-[#15803D]'
                        : 'text-[#3A2213]'
                  }`}
                >
                  {ORDER_STATUS_LABELS[matchedOrder.status]}
                </p>
              </div>
            </div>

            {matchedOrder.status === OrderStatus.CANCELLED ? (
              <div className="py-10 text-center text-sm text-[#B91C1C]">
                ออเดอร์นี้ถูกยกเลิกแล้ว หากมีข้อสงสัยกรุณาติดต่อพนักงานหน้าร้าน
              </div>
            ) : (
              <ol className="mt-6 space-y-6">
                {TIMELINE_STEPS.map((step, idx) => {
                  const done = idx < activeIndex || matchedOrder.status === OrderStatus.COMPLETED;
                  const current = idx === activeIndex && matchedOrder.status !== OrderStatus.COMPLETED;
                  return (
                    <li key={step.status} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                            done
                              ? 'border-[#3A2213] bg-[#3A2213] text-white'
                              : current
                                ? 'border-[#3A2213] bg-white text-[#3A2213]'
                                : 'border-[#D8D2C7] bg-[#FAF9F7] text-[#968E84]'
                          }`}
                        >
                          {done ? <Check className="h-4 w-4" /> : idx + 1}
                        </span>
                        {idx < TIMELINE_STEPS.length - 1 && (
                          <span
                            className={`mt-1.5 h-8 w-px ${
                              done ? 'bg-[#3A2213]' : 'bg-[#E3DFD8]'
                            }`}
                          />
                        )}
                      </div>
                      <div className="pt-0.5">
                        <p
                          className={`text-sm font-semibold ${
                            done || current ? 'text-[#1F1C19]' : 'text-[#857C72]'
                          }`}
                        >
                          {step.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#665F57]">{step.subtitle}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            <p className="mt-6 border-t border-[#EAE6DF] pt-4 text-xs text-[#665F57]">
              อัปเดตล่าสุด {formatThaiDateTime(matchedOrder.updatedAt)}
            </p>
          </div>

          {/* Order Summary */}
          <div className="rounded-2xl border border-[#E3DFD8] bg-white p-6">
            <h2 className="font-display text-base font-semibold text-[#1F1C19]">
              รายละเอียดคำสั่งซื้อ
            </h2>
            <div className="mt-3 space-y-1 text-xs text-[#665F57]">
              <p>ผู้สั่ง: {matchedOrder.customerName} · {matchedOrder.customerPhone}</p>
              <p>
                วิธีรับ:{' '}
                {matchedOrder.fulfillmentType === 'pickup'
                  ? 'รับเองที่ร้าน'
                  : `จัดส่ง (${matchedOrder.deliveryAddress})`}
              </p>
              <p>การชำระเงิน: {PAYMENT_METHOD_LABELS[matchedOrder.paymentMethod]}</p>
              <p>สั่งเมื่อ: {formatThaiDateTime(matchedOrder.createdAt)}</p>
            </div>

            <div className="mt-5 divide-y divide-[#EAE6DF] border-t border-[#EAE6DF]">
              {matchedOrder.items.map((item) => (
                <div key={item.cartItemId} className="flex justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-[#1F1C19]">
                      {item.quantity}x {item.name}
                    </p>
                    <p className="text-xs text-[#665F57]">
                      ขนาด {item.size} · หวาน {item.sweetness}% · {item.iceLevel}
                    </p>
                  </div>
                  <span className="shrink-0 tabular-nums text-[#1F1C19]">
                    {formatBaht(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-1.5 border-t border-[#EAE6DF] pt-3 text-sm">
              <div className="flex justify-between text-[#665F57]">
                <span>รวมค่าเครื่องดื่ม</span>
                <span className="tabular-nums">{formatBaht(matchedOrder.subtotal)}</span>
              </div>
              {matchedOrder.discount > 0 && (
                <div className="flex justify-between text-[#15803D]">
                  <span>ส่วนลด ({matchedOrder.promoCodeUsed})</span>
                  <span className="tabular-nums">-{formatBaht(matchedOrder.discount)}</span>
                </div>
              )}
              {matchedOrder.deliveryFee > 0 && (
                <div className="flex justify-between text-[#665F57]">
                  <span>ค่าจัดส่ง</span>
                  <span className="tabular-nums">{formatBaht(matchedOrder.deliveryFee)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 text-base font-semibold text-[#1F1C19]">
                <span>ยอดรวมสุทธิ</span>
                <span className="tabular-nums">{formatBaht(matchedOrder.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
