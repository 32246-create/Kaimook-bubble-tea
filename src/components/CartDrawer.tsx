import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { CartItem, FulfillmentType, ShopSettings } from '../types';
import { formatBaht } from '../utils/promptpay';
import { DrinkVisual } from './DrinkVisual';

export interface CheckoutDraft {
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  promoCodeUsed: string;
  discount: number;
  deliveryFee: number;
  subtotal: number;
  total: number;
}

interface CartDrawerProps {
  isOpen: boolean;
  cart: CartItem[];
  settings: ShopSettings;
  onClose: () => void;
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onProceedCheckout: (draft: CheckoutDraft) => void;
}

export function CartDrawer({
  isOpen,
  cart,
  settings,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onProceedCheckout,
}: CartDrawerProps) {
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('pickup');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoError, setPromoError] = useState('');
  const [formError, setFormError] = useState('');

  if (!isOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discount =
    appliedPromo && settings.promoDiscountPercent > 0
      ? Math.round((subtotal * settings.promoDiscountPercent) / 100)
      : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const qualifiesFreeDelivery = afterDiscount >= settings.freeDeliveryThreshold;
  const deliveryFee =
    fulfillmentType === 'delivery' && cart.length > 0 && !qualifiesFreeDelivery
      ? settings.deliveryFee
      : 0;
  const total = afterDiscount + deliveryFee;

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo('');
      setPromoError('');
      return;
    }
    if (settings.promoCode && code === settings.promoCode.toUpperCase()) {
      setAppliedPromo(code);
      setPromoError('');
    } else {
      setAppliedPromo('');
      setPromoError('รหัสส่วนลดไม่ถูกต้องหรือหมดอายุ');
    }
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!customerName.trim() || !customerPhone.trim()) {
      setFormError('กรุณากรอกชื่อและเบอร์โทรศัพท์สำหรับติดต่อรับเครื่องดื่ม');
      return;
    }
    if (fulfillmentType === 'delivery' && !deliveryAddress.trim()) {
      setFormError('กรุณากรอกที่อยู่สำหรับจัดส่ง');
      return;
    }
    setFormError('');
    onProceedCheckout({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      fulfillmentType,
      deliveryAddress: deliveryAddress.trim(),
      promoCodeUsed: appliedPromo,
      discount,
      deliveryFee,
      subtotal,
      total,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="ตะกร้าสินค้า"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#E3DFD8] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E3DFD8] px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#1F1C19]">
            ตะกร้าสินค้า
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดตะกร้า"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#665F57] transition-colors hover:bg-[#EFECE7] hover:text-[#1F1C19]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {cart.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#EFECE7] text-[#665F57]">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <p className="font-display text-base font-semibold text-[#1F1C19]">
              ยังไม่มีรายการในตะกร้า
            </p>
            <p className="mt-1.5 text-sm text-[#665F57]">
              เลือกชานมไข่มุกและปรับระดับความหวานที่ชอบได้จากเมนูหน้าร้าน
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-lg bg-[#3A2213] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2A180D]"
            >
              เลือกเมนูเครื่องดื่ม
            </button>
          </div>
        ) : (
          <form onSubmit={handleCheckout} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {/* Fulfillment switcher */}
              <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-[#EFECE7] p-1">
                <button
                  type="button"
                  onClick={() => setFulfillmentType('pickup')}
                  className={`rounded-md py-2 text-xs font-medium transition-colors sm:text-sm ${
                    fulfillmentType === 'pickup'
                      ? 'bg-white text-[#1F1C19] shadow-sm'
                      : 'text-[#665F57] hover:text-[#1F1C19]'
                  }`}
                >
                  รับเองที่ร้าน
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillmentType('delivery')}
                  className={`rounded-md py-2 text-xs font-medium transition-colors sm:text-sm ${
                    fulfillmentType === 'delivery'
                      ? 'bg-white text-[#1F1C19] shadow-sm'
                      : 'text-[#665F57] hover:text-[#1F1C19]'
                  }`}
                >
                  จัดส่งถึงที่
                </button>
              </div>

              {fulfillmentType === 'delivery' && !qualifiesFreeDelivery && (
                <p className="mb-4 text-xs text-[#665F57]">
                  สั่งเพิ่มอีก{' '}
                  <span className="font-semibold tabular-nums text-[#3A2213]">
                    {formatBaht(Math.max(0, settings.freeDeliveryThreshold - afterDiscount))}
                  </span>{' '}
                  เพื่อรับสิทธิ์จัดส่งฟรี (ปกติ {formatBaht(settings.deliveryFee)})
                </p>
              )}

              {/* Cart items */}
              <div className="divide-y divide-[#EAE6DF]">
                {cart.map((item) => (
                  <div key={item.cartItemId} className="flex gap-3.5 py-4 first:pt-0">
                    <DrinkVisual
                      name={item.name}
                      imageUrl={item.imageUrl}
                      theme={item.visualTheme}
                      aspectClassName="aspect-square"
                      className="h-16 w-16 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#1F1C19]">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.cartItemId)}
                          aria-label={`ลบ ${item.name}`}
                          className="shrink-0 text-[#968E84] transition-colors hover:text-[#B91C1C]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#665F57]">
                        ขนาด {item.size} · หวาน {item.sweetness}% · {item.iceLevel}
                        {item.toppings.length > 0 &&
                          ` · ${item.toppings.map((t) => t.name).join(', ')}`}
                      </p>
                      {item.note && (
                        <p className="mt-0.5 text-xs text-[#857C72]">
                          หมายเหตุ: {item.note}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.cartItemId, -1)}
                            aria-label="ลดจำนวน"
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E3DFD8] text-[#1F1C19] hover:bg-[#EFECE7]"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-5 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.cartItemId, 1)}
                            aria-label="เพิ่มจำนวน"
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E3DFD8] text-[#1F1C19] hover:bg-[#EFECE7]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-semibold tabular-nums text-[#1F1C19]">
                          {formatBaht(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <div className="mt-5 border-t border-[#EAE6DF] pt-5">
                <label
                  htmlFor="promo-input"
                  className="mb-1.5 block text-xs font-medium text-[#665F57]"
                >
                  โค้ดส่วนลด (ลองใช้ {settings.promoCode})
                </label>
                <div className="flex gap-2">
                  <input
                    id="promo-input"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="กรอกโค้ดส่วนลด"
                    className="flex-1 rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3 py-2 text-sm uppercase text-[#1F1C19] placeholder:normal-case placeholder:text-[#968E84] focus:border-[#3A2213] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-[#3A2213] px-4 py-2 text-xs font-medium text-[#3A2213] transition-colors hover:bg-[#3A2213] hover:text-white"
                  >
                    ใช้โค้ด
                  </button>
                </div>
                {promoError && (
                  <p className="mt-1.5 text-xs text-[#B91C1C]">{promoError}</p>
                )}
                {appliedPromo && (
                  <p className="mt-1.5 text-xs text-[#15803D]">
                    ใช้โค้ด {appliedPromo} ลด {settings.promoDiscountPercent}% แล้ว
                  </p>
                )}
              </div>

              {/* Customer Details */}
              <div className="mt-5 space-y-3 border-t border-[#EAE6DF] pt-5">
                <h3 className="text-sm font-semibold text-[#1F1C19]">ข้อมูลผู้สั่ง</h3>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="ชื่อ-นามสกุล หรือชื่อเล่น"
                  className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#1F1C19] placeholder:text-[#968E84] focus:border-[#3A2213] focus:bg-white focus:outline-none"
                />
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="เบอร์โทรศัพท์ (เช่น 081-234-5678)"
                  className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm tabular-nums text-[#1F1C19] placeholder:text-[#968E84] focus:border-[#3A2213] focus:bg-white focus:outline-none"
                />
                {fulfillmentType === 'delivery' && (
                  <textarea
                    rows={2}
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="ที่อยู่จัดส่ง อาคาร ชั้น หรือจุดสังเกต"
                    className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#1F1C19] placeholder:text-[#968E84] focus:border-[#3A2213] focus:bg-white focus:outline-none"
                  />
                )}
                {formError && <p className="text-xs text-[#B91C1C]">{formError}</p>}
              </div>
            </div>

            {/* Totals & Checkout CTA */}
            <div className="border-t border-[#E3DFD8] bg-[#FAF9F7] px-6 py-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#665F57]">
                  <span>ยอดรวมเครื่องดื่ม</span>
                  <span className="tabular-nums">{formatBaht(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#15803D]">
                    <span>ส่วนลด ({appliedPromo})</span>
                    <span className="tabular-nums">-{formatBaht(discount)}</span>
                  </div>
                )}
                {fulfillmentType === 'delivery' && (
                  <div className="flex justify-between text-[#665F57]">
                    <span>ค่าจัดส่ง</span>
                    <span className="tabular-nums">
                      {deliveryFee === 0 ? 'ฟรี' : formatBaht(deliveryFee)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#E3DFD8] pt-2 text-base font-semibold text-[#1F1C19]">
                  <span>ยอดชำระสุทธิ</span>
                  <span className="tabular-nums">{formatBaht(total)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="mt-4 w-full rounded-xl bg-[#3A2213] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2A180D]"
              >
                ไปหน้าชำระเงินออนไลน์ (QR Code)
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
