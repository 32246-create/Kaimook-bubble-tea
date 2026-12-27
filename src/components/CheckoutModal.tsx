import {
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  QrCode,
  Upload,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CartItem,
  ORDER_STATUS_LABELS,
  Order,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  ShopSettings,
} from '../types';
import {
  formatBaht,
  formatPromptPayDisplay,
  generatePromptPayPayload,
} from '../utils/promptpay';
import { CheckoutDraft } from './CartDrawer';

interface CheckoutModalProps {
  isOpen: boolean;
  draft: CheckoutDraft | null;
  cart: CartItem[];
  settings: ShopSettings;
  onClose: () => void;
  onOrderCreated: (order: Order) => void;
  createOrder: (payload: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>) => Order;
  onTrackOrder: (orderId: string) => void;
}

export function CheckoutModal({
  isOpen,
  draft,
  cart,
  settings,
  onClose,
  onOrderCreated,
  createOrder,
  onTrackOrder,
}: CheckoutModalProps) {
  const [method, setMethod] = useState<PaymentMethod>(PaymentMethod.PROMPTPAY_QR);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrError, setQrError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [copied, setCopied] = useState(false);

  // Slip upload state
  const [slipDataUrl, setSlipDataUrl] = useState<string>('');
  const [slipFileName, setSlipFileName] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Card payment fields
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [formError, setFormError] = useState('');

  // Confirmed order receipt
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  const qrPayload = useMemo(() => {
    if (!draft) return '';
    return generatePromptPayPayload(settings.promptPayId, draft.total);
  }, [draft, settings.promptPayId]);

  useEffect(() => {
    if (!isOpen || !draft) return;
    setConfirmedOrder(null);
    setMethod(PaymentMethod.PROMPTPAY_QR);
    setSecondsLeft(15 * 60);
    setSlipDataUrl('');
    setSlipFileName('');
    setFormError('');
    setCopied(false);
    setCardNumber('');
    setCardHolder('');
    setCardExpiry('');
    setCardCvv('');
  }, [isOpen, draft]);

  // Generate genuine scannable Thai QR PromptPay image
  useEffect(() => {
    if (!isOpen || !qrPayload) return;
    let active = true;
    QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: 'M',
      width: 320,
      margin: 2,
      color: {
        dark: '#1F1C19',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) {
          setQrDataUrl(url);
          setQrError('');
        }
      })
      .catch(() => {
        if (active) {
          setQrError('ไม่สามารถสร้างภาพ QR Code ได้');
        }
      });
    return () => {
      active = false;
    };
  }, [isOpen, qrPayload]);

  // 15-minute payment countdown timer
  useEffect(() => {
    if (!isOpen || confirmedOrder || method !== PaymentMethod.PROMPTPAY_QR) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, confirmedOrder, method]);

  if (!isOpen || !draft) return null;

  const minutes = Math.floor(secondsLeft / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (secondsLeft % 60).toString().padStart(2, '0');

  const handleCopyPromptPay = async () => {
    try {
      await navigator.clipboard.writeText(settings.promptPayId.replace(/[^0-9]/g, ''));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `kaimook-promptpay-${draft.total}thb.png`;
    link.click();
  };

  const handleSlipSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('กรุณาอัปโหลดไฟล์รูปภาพสลิป (.jpg, .png)');
      return;
    }
    setFormError('');
    setSlipFileName(file.name);
    // Keep preview compact so localStorage stays lightweight
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result.length > 350_000) {
        // Store only filename if image is large
        setSlipDataUrl('');
      } else {
        setSlipDataUrl(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const formatCardNumberInput = (val: string) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const handleConfirmPayment = () => {
    setFormError('');

    if (method === PaymentMethod.CARD) {
      const cleanCard = cardNumber.replace(/\D/g, '');
      if (cleanCard.length < 12 || !cardHolder.trim() || !cardExpiry.trim() || cardCvv.length < 3) {
        setFormError('กรุณากรอกข้อมูลบัตรเครดิต/เดบิตให้ครบถ้วน');
        return;
      }
      const order = createOrder({
        customerName: draft.customerName,
        customerPhone: draft.customerPhone,
        fulfillmentType: draft.fulfillmentType,
        deliveryAddress: draft.deliveryAddress,
        items: cart,
        subtotal: draft.subtotal,
        discount: draft.discount,
        promoCodeUsed: draft.promoCodeUsed,
        deliveryFee: draft.deliveryFee,
        total: draft.total,
        paymentMethod: PaymentMethod.CARD,
        isPaid: true,
        cardLast4: cleanCard.slice(-4),
        status: OrderStatus.PREPARING,
      });
      setConfirmedOrder(order);
      onOrderCreated(order);
      return;
    }

    if (method === PaymentMethod.CASH) {
      const order = createOrder({
        customerName: draft.customerName,
        customerPhone: draft.customerPhone,
        fulfillmentType: draft.fulfillmentType,
        deliveryAddress: draft.deliveryAddress,
        items: cart,
        subtotal: draft.subtotal,
        discount: draft.discount,
        promoCodeUsed: draft.promoCodeUsed,
        deliveryFee: draft.deliveryFee,
        total: draft.total,
        paymentMethod: PaymentMethod.CASH,
        isPaid: false,
        status: OrderStatus.PREPARING,
      });
      setConfirmedOrder(order);
      onOrderCreated(order);
      return;
    }

    // PromptPay QR
    const order = createOrder({
      customerName: draft.customerName,
      customerPhone: draft.customerPhone,
      fulfillmentType: draft.fulfillmentType,
      deliveryAddress: draft.deliveryAddress,
      items: cart,
      subtotal: draft.subtotal,
      discount: draft.discount,
      promoCodeUsed: draft.promoCodeUsed,
      deliveryFee: draft.deliveryFee,
      total: draft.total,
      paymentMethod: PaymentMethod.PROMPTPAY_QR,
      isPaid: Boolean(slipFileName),
      slipDataUrl: slipDataUrl || undefined,
      slipFileName: slipFileName || undefined,
      qrPayload,
      status: OrderStatus.PENDING_PAYMENT,
    });
    setConfirmedOrder(order);
    onOrderCreated(order);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="ชำระเงินออนไลน์"
      onClick={confirmedOrder ? onClose : undefined}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E3DFD8] bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E3DFD8] px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-[#1F1C19]">
            {confirmedOrder ? 'ยืนยันคำสั่งซื้อสำเร็จ' : 'ชำระเงินออนไลน์'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างชำระเงิน"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#665F57] hover:bg-[#EFECE7] hover:text-[#1F1C19]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="flex-1 overflow-y-auto px-6 py-8">
            <div className="mx-auto max-w-md text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#15803D]/10 text-[#15803D]">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <p className="mt-4 text-xs text-[#665F57]">
                หมายเลขคิวของคุณ
              </p>
              <p className="mt-1 font-mono text-3xl font-semibold tabular-nums tracking-tight text-[#1F1C19]">
                #{confirmedOrder.id}
              </p>
              <p className="mt-2 text-sm text-[#665F57]">
                สถานะปัจจุบัน: {ORDER_STATUS_LABELS[confirmedOrder.status]}
              </p>
            </div>

            <div className="mx-auto mt-6 max-w-md divide-y divide-[#EAE6DF] rounded-xl border border-[#E3DFD8] bg-[#FAF9F7] p-5 text-sm">
              <div className="flex justify-between pb-3">
                <span className="text-[#665F57]">ผู้สั่ง</span>
                <span className="font-medium text-[#1F1C19]">
                  {confirmedOrder.customerName} ({confirmedOrder.customerPhone})
                </span>
              </div>
              <div className="flex justify-between py-3">
                <span className="text-[#665F57]">ช่องทางรับสินค้า</span>
                <span className="font-medium text-[#1F1C19]">
                  {confirmedOrder.fulfillmentType === 'pickup' ? 'รับเองที่ร้าน' : 'จัดส่งถึงที่'}
                </span>
              </div>
              <div className="flex justify-between py-3">
                <span className="text-[#665F57]">วิธีชำระเงิน</span>
                <span className="font-medium text-[#1F1C19]">
                  {PAYMENT_METHOD_LABELS[confirmedOrder.paymentMethod]}
                </span>
              </div>
              <div className="space-y-1.5 py-3">
                {confirmedOrder.items.map((item) => (
                  <div key={item.cartItemId} className="flex justify-between gap-4">
                    <span className="text-[#1F1C19]">
                      {item.quantity}x {item.name} ({item.size}, หวาน {item.sweetness}%)
                    </span>
                    <span className="shrink-0 tabular-nums text-[#1F1C19]">
                      {formatBaht(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between pt-3 text-base font-semibold text-[#1F1C19]">
                <span>ยอดรวมทั้งสิ้น</span>
                <span className="tabular-nums">{formatBaht(confirmedOrder.total)}</span>
              </div>
            </div>

            <div className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  const id = confirmedOrder.id;
                  onClose();
                  onTrackOrder(id);
                }}
                className="flex-1 rounded-xl bg-[#3A2213] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2A180D]"
              >
                ติดตามสถานะคิว
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#D8D2C7] bg-white px-5 py-3 text-sm font-medium text-[#1F1C19] transition-colors hover:bg-[#EFECE7]"
              >
                กลับหน้าร้าน
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-5">
            {/* Total summary bar */}
            <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 rounded-xl bg-[#FAF9F7] px-5 py-3.5 border border-[#EAE6DF]">
              <div className="text-sm text-[#665F57]">
                <span>ยอดที่ต้องชำระ</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>{cart.reduce((s, i) => s + i.quantity, 0)} แก้ว</span>
              </div>
              <span className="font-mono text-2xl font-semibold tabular-nums text-[#3A2213]">
                {formatBaht(draft.total)}
              </span>
            </div>

            {/* Payment method tabs */}
            <div className="mb-6 grid grid-cols-3 gap-2">
              {[
                { id: PaymentMethod.PROMPTPAY_QR, label: 'QR พร้อมเพย์', icon: QrCode },
                { id: PaymentMethod.CARD, label: 'บัตรเครดิต/เดบิต', icon: CreditCard },
                { id: PaymentMethod.CASH, label: 'เงินสดหน้าร้าน', icon: Banknote },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = method === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setMethod(opt.id);
                      setFormError('');
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-xs font-medium transition-colors sm:text-sm ${
                      active
                        ? 'border-[#3A2213] bg-[#3A2213]/5 text-[#3A2213]'
                        : 'border-[#E3DFD8] bg-white text-[#665F57] hover:border-[#BDB6AA]'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                    <span className="whitespace-nowrap">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* PromptPay QR Panel */}
            {method === PaymentMethod.PROMPTPAY_QR && (
              <div className="grid gap-6 md:grid-cols-[240px_1fr] md:items-start">
                <div className="mx-auto w-full max-w-[240px] overflow-hidden rounded-xl border border-[#D8D2C7] bg-white">
                  <div className="bg-[#113566] px-4 py-2 text-center text-white">
                    <p className="text-xs font-semibold tracking-wide">
                      Thai QR Payment
                    </p>
                  </div>
                  <div className="flex flex-col items-center p-3">
                    {qrError ? (
                      <div className="flex h-48 w-48 items-center justify-center bg-[#F7F6F3] p-4 text-center text-xs text-[#665F57]">
                        {qrError}
                      </div>
                    ) : qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt={`PromptPay QR Code ยอด ${draft.total} บาท`}
                        className="h-48 w-48"
                      />
                    ) : (
                      <div className="h-48 w-48 animate-pulse rounded bg-[#EFECE7]" />
                    )}
                    <p className="mt-1 text-[11px] font-medium text-[#113566]">
                      PromptPay · พร้อมเพย์
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-[#1F1C19]">
                      {settings.promptPayAccountName}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-xs text-[#665F57]">
                      สแกนด้วยแอปธนาคารทุกแห่งในประเทศไทย
                    </p>
                    <p className="mt-1 text-sm font-medium text-[#1F1C19]">
                      ยอดเงิน <span className="tabular-nums">{formatBaht(draft.total)}</span> ถูกฝังไว้ใน QR Code อัตโนมัติ
                    </p>
                    <p className="mt-1 text-xs tabular-nums text-[#665F57]">
                      หมดเวลาชำระภายใน {minutes}:{seconds} นาที
                    </p>
                  </div>

                  <div className="rounded-lg border border-[#EAE6DF] bg-[#FAF9F7] px-3.5 py-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[#665F57]">หมายเลขพร้อมเพย์</p>
                        <p className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#1F1C19]">
                          {formatPromptPayDisplay(settings.promptPayId)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyPromptPay}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#D8D2C7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F1C19] hover:bg-[#EFECE7]"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadQr}
                      disabled={!qrDataUrl}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D2C7] bg-white px-3.5 py-2 text-xs font-medium text-[#1F1C19] transition-colors hover:bg-[#EFECE7] disabled:opacity-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>บันทึก QR Code</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D2C7] bg-white px-3.5 py-2 text-xs font-medium text-[#1F1C19] transition-colors hover:bg-[#EFECE7]"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{slipFileName ? 'เปลี่ยนรูปสลิป' : 'แนบสลิปโอนเงิน'}</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleSlipSelect}
                      className="hidden"
                    />
                  </div>

                  {slipFileName && (
                    <div className="flex items-center gap-3 rounded-lg border border-[#15803D]/30 bg-[#15803D]/5 px-3 py-2 text-xs text-[#15803D]">
                      {slipDataUrl && (
                        <img
                          src={slipDataUrl}
                          alt="สลิปโอนเงิน"
                          className="h-10 w-10 rounded object-cover"
                        />
                      )}
                      <span className="truncate">แนบสลิปแล้ว: {slipFileName}</span>
                    </div>
                  )}

                  <p className="text-[11px] leading-relaxed text-[#857C72]">
                    เมื่อกดปุ่มยืนยัน ระบบจะส่งคำสั่งซื้อไปยังหน้าหลังบ้านร้านทันทีเพื่อให้พนักงานตรวจสอบสลิปและเริ่มชงเครื่องดื่ม
                  </p>
                </div>
              </div>
            )}

            {/* Credit/Debit Card Panel */}
            {method === PaymentMethod.CARD && (
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                    หมายเลขบัตร
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                    placeholder="4532 1900 2841 4821"
                    className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#1F1C19] focus:border-[#3A2213] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                    ชื่อบนบัตร
                  </label>
                  <input
                    type="text"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                    placeholder="SOMCHAI JAIDEE"
                    className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#1F1C19] focus:border-[#3A2213] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                      วันหมดอายุ (MM/YY)
                    </label>
                    <input
                      type="text"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="09/28"
                      className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#1F1C19] focus:border-[#3A2213] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                      รหัส CVV
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                      placeholder="123"
                      className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[#1F1C19] focus:border-[#3A2213] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-[#857C72]">
                  หมายเหตุ: หน้าชำระเงินด้วยบัตรเป็นการจำลองขั้นตอนสั่งซื้อสำหรับทดสอบระบบภายในเบราว์เซอร์ (ไม่หักเงินจริง)
                </p>
              </div>
            )}

            {/* Cash on Pickup / Delivery Panel */}
            {method === PaymentMethod.CASH && (
              <div className="rounded-xl border border-[#EAE6DF] bg-[#FAF9F7] p-5 text-sm text-[#1F1C19]">
                <p className="font-semibold">
                  {draft.fulfillmentType === 'pickup'
                    ? 'ชำระเงินสดหรือสแกน QR เมื่อรับเครื่องดื่มหน้าร้าน'
                    : 'ชำระเงินสดปลายทางเมื่อพนักงานจัดส่งถึงมือคุณ'}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#665F57]">
                  ยอดที่ต้องเตรียม {formatBaht(draft.total)} · กรุณามาถึงร้านภายใน 20 นาทีหลังรับหมายเลขคิวเพื่อให้เครื่องดื่มคงรสชาติที่ดีที่สุด
                </p>
              </div>
            )}

            {formError && (
              <p className="mt-4 text-xs text-[#B91C1C]">{formError}</p>
            )}

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#EAE6DF] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#D8D2C7] bg-white px-5 py-3 text-sm font-medium text-[#1F1C19] hover:bg-[#EFECE7]"
              >
                ย้อนกลับ
              </button>
              <button
                type="button"
                onClick={handleConfirmPayment}
                className="rounded-xl bg-[#3A2213] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2A180D]"
              >
                {method === PaymentMethod.PROMPTPAY_QR
                  ? 'ยืนยันการโอนเงิน & สั่งซื้อ'
                  : 'ยืนยันคำสั่งซื้อ'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
