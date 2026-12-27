export enum DrinkCategory {
  SIGNATURE = 'signature',
  FRUIT_TEA = 'fruit_tea',
  MATCHA_COCOA = 'matcha_cocoa',
  SPECIAL = 'special',
}

export const CATEGORY_LABELS: Record<DrinkCategory, string> = {
  [DrinkCategory.SIGNATURE]: 'ชานมซิกเนเจอร์',
  [DrinkCategory.FRUIT_TEA]: 'ชาใส & ชาผลไม้',
  [DrinkCategory.MATCHA_COCOA]: 'มัทฉะ & โกโก้',
  [DrinkCategory.SPECIAL]: 'เมนูพิเศษประจำฤดู',
};

export enum OrderStatus {
  PENDING_PAYMENT = 'pending_payment',
  PREPARING = 'preparing',
  READY = 'ready',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.PENDING_PAYMENT]: 'รอตรวจสอบชำระ',
  [OrderStatus.PREPARING]: 'กำลังชงเครื่องดื่ม',
  [OrderStatus.READY]: 'พร้อมรับ / กำลังส่ง',
  [OrderStatus.COMPLETED]: 'เสร็จสมบูรณ์',
  [OrderStatus.CANCELLED]: 'ยกเลิกออเดอร์',
};

export enum PaymentMethod {
  PROMPTPAY_QR = 'promptpay_qr',
  CARD = 'card',
  CASH = 'cash',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.PROMPTPAY_QR]: 'Thai QR PromptPay',
  [PaymentMethod.CARD]: 'บัตรเครดิต / เดบิต',
  [PaymentMethod.CASH]: 'เงินสดหน้าร้าน',
};

export type FulfillmentType = 'pickup' | 'delivery';
export type CupSize = 'M' | 'L';
export type SweetnessLevel = 0 | 25 | 50 | 75 | 100;
export type IceLevel = 'ไม่ใส่น้ำแข็ง' | 'น้ำแข็งน้อย' | 'น้ำแข็งปกติ';

export interface DrinkVisualTheme {
  topColor: string;
  bottomColor: string;
  foamColor?: string;
  pearlType: 'dark' | 'golden' | 'jelly' | 'taro' | 'none';
  accentColor: string;
}

export interface DrinkItem {
  id: string;
  name: string;
  englishName: string;
  category: DrinkCategory;
  priceM: number;
  priceL: number;
  description: string;
  originNote: string;
  imageUrl?: string;
  visualTheme: DrinkVisualTheme;
  isFeatured: boolean;
  isAvailable: boolean;
  recommendedSweetness: SweetnessLevel;
  defaultToppingIds: string[];
  soldCount: number;
}

export interface ToppingItem {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
}

export interface CartItem {
  cartItemId: string;
  drinkId: string;
  name: string;
  category: DrinkCategory;
  imageUrl?: string;
  visualTheme: DrinkVisualTheme;
  size: CupSize;
  sweetness: SweetnessLevel;
  iceLevel: IceLevel;
  toppings: { id: string; name: string; price: number }[];
  note: string;
  unitPrice: number;
  quantity: number;
}

export interface Order {
  id: string;
  createdAt: string;
  updatedAt: string;
  customerName: string;
  customerPhone: string;
  fulfillmentType: FulfillmentType;
  deliveryAddress: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  promoCodeUsed: string;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  isPaid: boolean;
  slipDataUrl?: string;
  slipFileName?: string;
  cardLast4?: string;
  qrPayload?: string;
  status: OrderStatus;
  staffNote?: string;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  branchAddress: string;
  phone: string;
  openHours: string;
  promptPayId: string;
  promptPayAccountName: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  promoCode: string;
  promoDiscountPercent: number;
  orderCounter: number;
}

export type AppView = 'storefront' | 'tracker' | 'admin';
export type AdminTab = 'overview' | 'orders' | 'menu' | 'toppings' | 'settings';
