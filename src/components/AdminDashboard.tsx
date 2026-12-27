import {
  ArrowLeft,
  ClipboardList,
  Coffee,
  LayoutDashboard,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import {
  AdminTab,
  CATEGORY_LABELS,
  DrinkCategory,
  DrinkItem,
  ORDER_STATUS_LABELS,
  Order,
  OrderStatus,
  PAYMENT_METHOD_LABELS,
  ShopSettings,
  ToppingItem,
} from '../types';
import {
  formatBaht,
  formatPromptPayDisplay,
  formatThaiDateTime,
  generatePromptPayPayload,
} from '../utils/promptpay';
import { DrinkVisual } from './DrinkVisual';

interface AdminDashboardProps {
  drinks: DrinkItem[];
  toppings: ToppingItem[];
  orders: Order[];
  settings: ShopSettings;
  onExit: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onSaveDrink: (drink: DrinkItem) => void;
  onDeleteDrink: (drinkId: string) => void;
  onToggleDrinkAvailability: (drinkId: string) => void;
  onSaveTopping: (topping: ToppingItem) => void;
  onDeleteTopping: (toppingId: string) => void;
  onToggleToppingAvailability: (toppingId: string) => void;
  onUpdateSettings: (patch: Partial<ShopSettings>) => void;
  onResetDemoData: () => void;
  onNotify: (message: string) => void;
}

const STATUS_TEXT_COLOR: Record<OrderStatus, string> = {
  [OrderStatus.PENDING_PAYMENT]: 'text-[#B45309]',
  [OrderStatus.PREPARING]: 'text-[#1D4ED8]',
  [OrderStatus.READY]: 'text-[#3A2213]',
  [OrderStatus.COMPLETED]: 'text-[#15803D]',
  [OrderStatus.CANCELLED]: 'text-[#B91C1C]',
};

const EMPTY_DRINK_FORM: DrinkItem = {
  id: '',
  name: '',
  englishName: '',
  category: DrinkCategory.SIGNATURE,
  priceM: 65,
  priceL: 80,
  description: '',
  originNote: 'สูตรชงสดประจำวัน',
  visualTheme: {
    topColor: '#C59A72',
    bottomColor: '#8B5A34',
    pearlType: 'dark',
    accentColor: '#3A2213',
  },
  isFeatured: false,
  isAvailable: true,
  recommendedSweetness: 50,
  defaultToppingIds: [],
  soldCount: 0,
};

export function AdminDashboard({
  drinks,
  toppings,
  orders,
  settings,
  onExit,
  onUpdateOrderStatus,
  onSaveDrink,
  onDeleteDrink,
  onToggleDrinkAvailability,
  onSaveTopping,
  onDeleteTopping,
  onToggleToppingAvailability,
  onUpdateSettings,
  onResetDemoData,
  onNotify,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orderFilter, setOrderFilter] = useState<OrderStatus | 'all'>('all');
  const [orderQuery, setOrderQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Drink editor modal state
  const [editingDrink, setEditingDrink] = useState<DrinkItem | null>(null);
  const [menuQuery, setMenuQuery] = useState('');

  // Topping creation state
  const [newToppingName, setNewToppingName] = useState('');
  const [newToppingPrice, setNewToppingPrice] = useState('15');

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<ShopSettings>(settings);
  const [previewQrUrl, setPreviewQrUrl] = useState('');

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  // Live PromptPay QR preview inside Settings tab
  useEffect(() => {
    if (activeTab !== 'settings') return;
    const payload = generatePromptPayPayload(settingsDraft.promptPayId, 100);
    QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'M',
      width: 240,
      margin: 2,
      color: { dark: '#1F1C19', light: '#FFFFFF' },
    })
      .then(setPreviewQrUrl)
      .catch(() => setPreviewQrUrl(''));
  }, [activeTab, settingsDraft.promptPayId]);

  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== OrderStatus.CANCELLED);
    const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
    const pendingCount = orders.filter(
      (o) =>
        o.status === OrderStatus.PENDING_PAYMENT ||
        o.status === OrderStatus.PREPARING
    ).length;
    const avgOrder = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;
    const cupsSold = validOrders.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
      0
    );

    const categoryTotals = Object.values(DrinkCategory).map((cat) => {
      const value = validOrders.reduce(
        (sum, o) =>
          sum +
          o.items
            .filter((i) => i.category === cat)
            .reduce((s, i) => s + i.unitPrice * i.quantity, 0),
        0
      );
      return { category: cat, label: CATEGORY_LABELS[cat], value };
    });
    const maxCatValue = Math.max(...categoryTotals.map((c) => c.value), 1);

    const topDrinks = [...drinks]
      .sort((a, b) => b.soldCount - a.soldCount)
      .slice(0, 5);

    return {
      totalRevenue,
      totalOrders: orders.length,
      pendingCount,
      avgOrder,
      cupsSold,
      categoryTotals,
      maxCatValue,
      topDrinks,
    };
  }, [orders, drinks]);

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
      );
    });
  }, [orders, orderFilter, orderQuery]);

  const filteredDrinks = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    if (!q) return drinks;
    return drinks.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.englishName.toLowerCase().includes(q)
    );
  }, [drinks, menuQuery]);

  const handleDrinkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDrink || !editingDrink.name.trim()) return;
    const saved: DrinkItem = {
      ...editingDrink,
      id: editingDrink.id || `drk_${Date.now()}`,
      name: editingDrink.name.trim(),
      englishName: editingDrink.englishName.trim(),
      priceM: Math.max(10, Number(editingDrink.priceM) || 60),
      priceL: Math.max(10, Number(editingDrink.priceL) || 75),
    };
    onSaveDrink(saved);
    setEditingDrink(null);
    onNotify(`บันทึกเมนู "${saved.name}" เรียบร้อยแล้ว`);
  };

  const handleAddTopping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newToppingName.trim()) return;
    onSaveTopping({
      id: `tp_${Date.now()}`,
      name: newToppingName.trim(),
      price: Math.max(0, Number(newToppingPrice) || 10),
      isAvailable: true,
    });
    setNewToppingName('');
    setNewToppingPrice('15');
    onNotify('เพิ่มท็อปปิ้งใหม่แล้ว');
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...settingsDraft,
      deliveryFee: Math.max(0, Number(settingsDraft.deliveryFee) || 0),
      freeDeliveryThreshold: Math.max(0, Number(settingsDraft.freeDeliveryThreshold) || 0),
      promoDiscountPercent: Math.min(90, Math.max(0, Number(settingsDraft.promoDiscountPercent) || 0)),
      promoCode: settingsDraft.promoCode.trim().toUpperCase(),
    });
    onNotify('บันทึกการตั้งค่าร้านและ QR Code แล้ว');
  };

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'ภาพรวมยอดขาย', icon: LayoutDashboard },
    { id: 'orders', label: 'จัดการออเดอร์', icon: ClipboardList },
    { id: 'menu', label: 'จัดการเมนู', icon: Coffee },
    { id: 'toppings', label: 'ท็อปปิ้ง & ตัวเลือก', icon: Sparkles },
    { id: 'settings', label: 'ตั้งค่า QR & ร้านค้า', icon: Settings },
  ];

  const getNextStatusAction = (status: OrderStatus): { label: string; next: OrderStatus } | null => {
    if (status === OrderStatus.PENDING_PAYMENT) {
      return { label: 'ยืนยันสลิป & เริ่มชง', next: OrderStatus.PREPARING };
    }
    if (status === OrderStatus.PREPARING) {
      return { label: 'ชงเสร็จแล้ว', next: OrderStatus.READY };
    }
    if (status === OrderStatus.READY) {
      return { label: 'ส่งมอบเรียบร้อย', next: OrderStatus.COMPLETED };
    }
    return null;
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F7F6F3]">
      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="w-full shrink-0 border-b border-[#E3DFD8] bg-white px-4 py-4 lg:min-h-[calc(100vh-4rem)] lg:w-64 lg:border-b-0 lg:border-r lg:py-6">
          <div className="mb-4 flex items-center justify-between px-2 lg:mb-6">
            <div>
              <p className="font-display text-sm font-semibold text-[#1F1C19]">
                ระบบหลังบ้าน
              </p>
              <p className="text-xs text-[#665F57]">{settings.shopName}</p>
            </div>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#3A2213] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>หน้าร้าน</span>
            </button>
          </div>

          <nav className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm transition-colors ${
                    active
                      ? 'bg-[#3A2213] font-medium text-white'
                      : 'text-[#665F57] hover:bg-[#EFECE7] hover:text-[#1F1C19]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.id === 'orders' && metrics.pendingCount > 0 && (
                    <span
                      className={`ml-auto text-xs tabular-nums ${
                        active ? 'text-white/85' : 'text-[#B45309]'
                      }`}
                    >
                      {metrics.pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 hidden border-t border-[#EAE6DF] pt-4 lg:block">
            <button
              type="button"
              onClick={() => {
                onResetDemoData();
                onNotify('รีเซ็ตข้อมูลตัวอย่างกลับสู่ค่าเริ่มต้นแล้ว');
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#665F57] transition-colors hover:bg-[#EFECE7] hover:text-[#1F1C19]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>รีเซ็ตข้อมูลตัวอย่าง</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E3DFD8] pb-4">
                <h1 className="font-display text-2xl font-semibold text-[#1F1C19]">
                  ภาพรวมยอดขาย
                </h1>
                <p className="text-xs text-[#665F57]">
                  คำนวณจากออเดอร์จริงที่บันทึกในระบบ
                </p>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <div className="rounded-xl border border-[#E3DFD8] bg-white p-5">
                  <p className="text-xs text-[#665F57]">ยอดขายรวม</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#1F1C19]">
                    {formatBaht(metrics.totalRevenue)}
                  </p>
                  <p className="mt-1 text-xs text-[#665F57]">
                    {metrics.cupsSold} แก้วที่ขายแล้ว
                  </p>
                </div>
                <div className="rounded-xl border border-[#E3DFD8] bg-white p-5">
                  <p className="text-xs text-[#665F57]">ออเดอร์ทั้งหมด</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#1F1C19]">
                    {metrics.totalOrders}
                  </p>
                  <p className="mt-1 text-xs text-[#665F57]">รายการสะสม</p>
                </div>
                <div className="rounded-xl border border-[#E3DFD8] bg-white p-5">
                  <p className="text-xs text-[#665F57]">คิวที่ต้องจัดการ</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#B45309]">
                    {metrics.pendingCount}
                  </p>
                  <p className="mt-1 text-xs text-[#665F57]">รอตรวจสอบ / กำลังชง</p>
                </div>
                <div className="rounded-xl border border-[#E3DFD8] bg-white p-5">
                  <p className="text-xs text-[#665F57]">ยอดเฉลี่ยต่อบิล</p>
                  <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#1F1C19]">
                    {formatBaht(metrics.avgOrder)}
                  </p>
                  <p className="mt-1 text-xs text-[#665F57]">ไม่รวมออเดอร์ที่ยกเลิก</p>
                </div>
              </div>

              <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
                {/* Revenue by Category Chart */}
                <div className="rounded-xl border border-[#E3DFD8] bg-white p-6">
                  <h2 className="font-display text-base font-semibold text-[#1F1C19]">
                    ยอดขายแยกตามหมวดหมู่
                  </h2>
                  <div className="mt-6 space-y-5">
                    {metrics.categoryTotals.map((row) => {
                      const pct = Math.round((row.value / metrics.maxCatValue) * 100);
                      return (
                        <div key={row.category}>
                          <div className="mb-1.5 flex items-baseline justify-between text-sm">
                            <span className="text-[#1F1C19]">{row.label}</span>
                            <span className="font-mono tabular-nums text-[#665F57]">
                              {formatBaht(row.value)}
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE7]">
                            <div
                              className="h-full rounded-full bg-[#3A2213] transition-all duration-300"
                              style={{ width: `${row.value === 0 ? 0 : Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Top Selling Drinks */}
                <div className="rounded-xl border border-[#E3DFD8] bg-white p-6">
                  <h2 className="font-display text-base font-semibold text-[#1F1C19]">
                    เมนูขายดีที่สุด
                  </h2>
                  <div className="mt-4 divide-y divide-[#EAE6DF]">
                    {metrics.topDrinks.map((drink, index) => (
                      <div
                        key={drink.id}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="w-5 shrink-0 font-mono text-xs tabular-nums text-[#857C72]">
                            0{index + 1}
                          </span>
                          <span className="truncate font-medium text-[#1F1C19]">
                            {drink.name}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-[#665F57]">
                          {drink.soldCount} แก้ว
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Orders Table */}
              <div className="rounded-xl border border-[#E3DFD8] bg-white">
                <div className="flex items-center justify-between border-b border-[#EAE6DF] px-6 py-4">
                  <h2 className="font-display text-base font-semibold text-[#1F1C19]">
                    ออเดอร์ล่าสุด
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-medium text-[#3A2213] hover:underline"
                  >
                    ดูทั้งหมด
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#EAE6DF] bg-[#FAF9F7] text-xs text-[#665F57]">
                      <tr>
                        <th className="px-6 py-3 font-medium">รหัสคิว</th>
                        <th className="px-6 py-3 font-medium">ลูกค้า</th>
                        <th className="px-6 py-3 font-medium">การชำระเงิน</th>
                        <th className="px-6 py-3 font-medium">สถานะ</th>
                        <th className="px-6 py-3 text-right font-medium">ยอดรวม</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE6DF]">
                      {orders.slice(0, 5).map((order) => (
                        <tr
                          key={order.id}
                          onClick={() => setSelectedOrder(order)}
                          className="cursor-pointer transition-colors hover:bg-[#FAF9F7]"
                        >
                          <td className="whitespace-nowrap px-6 py-3.5 font-mono font-medium tabular-nums text-[#1F1C19]">
                            #{order.id}
                          </td>
                          <td className="px-6 py-3.5 text-[#1F1C19]">
                            {order.customerName}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 text-xs text-[#665F57]">
                            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                          </td>
                          <td
                            className={`whitespace-nowrap px-6 py-3.5 text-xs font-medium ${STATUS_TEXT_COLOR[order.status]}`}
                          >
                            {ORDER_STATUS_LABELS[order.status]}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 text-right font-mono tabular-nums text-[#1F1C19]">
                            {formatBaht(order.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3DFD8] pb-4">
                <h1 className="font-display text-2xl font-semibold text-[#1F1C19]">
                  จัดการออเดอร์ & ตรวจสอบสลิป
                </h1>
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#857C72]" />
                  <input
                    type="text"
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                    placeholder="ค้นหารหัสคิว ชื่อ หรือเบอร์โทร"
                    className="w-full rounded-lg border border-[#E3DFD8] bg-white py-2 pl-9 pr-3 text-sm focus:border-[#3A2213] focus:outline-none"
                  />
                </div>
              </div>

              {/* Segmented Filter */}
              <div className="flex flex-wrap gap-1 rounded-lg bg-[#EFECE7] p-1 w-fit">
                {(
                  [
                    { id: 'all', label: 'ทั้งหมด' },
                    { id: OrderStatus.PENDING_PAYMENT, label: 'รอตรวจสอบ' },
                    { id: OrderStatus.PREPARING, label: 'กำลังชง' },
                    { id: OrderStatus.READY, label: 'พร้อมรับ/ส่ง' },
                    { id: OrderStatus.COMPLETED, label: 'เสร็จสมบูรณ์' },
                    { id: OrderStatus.CANCELLED, label: 'ยกเลิก' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOrderFilter(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      orderFilter === tab.id
                        ? 'bg-white text-[#1F1C19] shadow-sm'
                        : 'text-[#665F57] hover:text-[#1F1C19]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="overflow-hidden rounded-xl border border-[#E3DFD8] bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#EAE6DF] bg-[#FAF9F7] text-xs text-[#665F57]">
                      <tr>
                        <th className="px-5 py-3 font-medium">รหัสคิว</th>
                        <th className="px-5 py-3 font-medium">เวลา</th>
                        <th className="px-5 py-3 font-medium">ลูกค้า</th>
                        <th className="px-5 py-3 font-medium">รายการ</th>
                        <th className="px-5 py-3 font-medium">การชำระเงิน</th>
                        <th className="px-5 py-3 font-medium">สถานะ</th>
                        <th className="px-5 py-3 text-right font-medium">ยอดรวม</th>
                        <th className="px-5 py-3 text-right font-medium">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE6DF]">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="px-6 py-12 text-center text-sm text-[#665F57]"
                          >
                            ไม่พบออเดอร์ที่ตรงกับเงื่อนไข
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((order) => {
                          const nextAction = getNextStatusAction(order.status);
                          return (
                            <tr key={order.id} className="hover:bg-[#FAF9F7]">
                              <td className="whitespace-nowrap px-5 py-3.5 font-mono font-semibold tabular-nums text-[#1F1C19]">
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrder(order)}
                                  className="hover:underline"
                                >
                                  #{order.id}
                                </button>
                              </td>
                              <td className="whitespace-nowrap px-5 py-3.5 text-xs tabular-nums text-[#665F57]">
                                {formatThaiDateTime(order.createdAt)}
                              </td>
                              <td className="px-5 py-3.5">
                                <p className="font-medium text-[#1F1C19]">
                                  {order.customerName}
                                </p>
                                <p className="text-xs text-[#665F57]">
                                  {order.fulfillmentType === 'pickup' ? 'รับที่ร้าน' : 'จัดส่ง'}
                                </p>
                              </td>
                              <td className="px-5 py-3.5 text-xs text-[#665F57] tabular-nums">
                                {order.items.reduce((s, i) => s + i.quantity, 0)} แก้ว
                              </td>
                              <td className="whitespace-nowrap px-5 py-3.5 text-xs text-[#665F57]">
                                <span>{PAYMENT_METHOD_LABELS[order.paymentMethod]}</span>
                                {order.slipFileName && (
                                  <span className="block text-[#15803D]">แนบสลิปแล้ว</span>
                                )}
                              </td>
                              <td
                                className={`whitespace-nowrap px-5 py-3.5 text-xs font-medium ${STATUS_TEXT_COLOR[order.status]}`}
                              >
                                {ORDER_STATUS_LABELS[order.status]}
                              </td>
                              <td className="whitespace-nowrap px-5 py-3.5 text-right font-mono tabular-nums text-[#1F1C19]">
                                {formatBaht(order.total)}
                              </td>
                              <td className="whitespace-nowrap px-5 py-3.5 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  {nextAction && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onUpdateOrderStatus(order.id, nextAction.next);
                                        onNotify(`อัปเดต #${order.id} เป็น "${ORDER_STATUS_LABELS[nextAction.next]}"`);
                                      }}
                                      className="rounded-lg bg-[#3A2213] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#2A180D]"
                                    >
                                      {nextAction.label}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedOrder(order)}
                                    className="rounded-lg border border-[#D8D2C7] bg-white px-2.5 py-1.5 text-xs text-[#1F1C19] hover:bg-[#EFECE7]"
                                  >
                                    ดู
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: MENU CRUD */}
          {activeTab === 'menu' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3DFD8] pb-4">
                <h1 className="font-display text-2xl font-semibold text-[#1F1C19]">
                  จัดการเมนูเครื่องดื่ม ({drinks.length})
                </h1>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative w-56">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#857C72]" />
                    <input
                      type="text"
                      value={menuQuery}
                      onChange={(e) => setMenuQuery(e.target.value)}
                      placeholder="ค้นหาชื่อเมนู"
                      className="w-full rounded-lg border border-[#E3DFD8] bg-white py-2 pl-9 pr-3 text-sm focus:border-[#3A2213] focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditingDrink({ ...EMPTY_DRINK_FORM })}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#3A2213] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2A180D]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>เพิ่มเมนูใหม่</span>
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#E3DFD8] bg-white">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#EAE6DF] bg-[#FAF9F7] text-xs text-[#665F57]">
                      <tr>
                        <th className="px-5 py-3 font-medium">เมนู</th>
                        <th className="px-5 py-3 font-medium">หมวดหมู่</th>
                        <th className="px-5 py-3 text-right font-medium">ราคา M / L</th>
                        <th className="px-5 py-3 text-right font-medium">ขายแล้ว</th>
                        <th className="px-5 py-3 font-medium">สถานะขาย</th>
                        <th className="px-5 py-3 text-right font-medium">จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE6DF]">
                      {filteredDrinks.map((drink) => (
                        <tr key={drink.id} className="hover:bg-[#FAF9F7]">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <DrinkVisual
                                name={drink.name}
                                imageUrl={drink.imageUrl}
                                theme={drink.visualTheme}
                                aspectClassName="aspect-square"
                                className="h-11 w-11 shrink-0 rounded-lg"
                              />
                              <div className="min-w-0">
                                <p className="font-medium text-[#1F1C19]">{drink.name}</p>
                                <p className="text-xs text-[#665F57]">{drink.englishName}</p>
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-xs text-[#665F57]">
                            {CATEGORY_LABELS[drink.category]}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-right font-mono tabular-nums text-[#1F1C19]">
                            {formatBaht(drink.priceM)} / {formatBaht(drink.priceL)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-right font-mono tabular-nums text-[#665F57]">
                            {drink.soldCount}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3">
                            <button
                              type="button"
                              onClick={() => onToggleDrinkAvailability(drink.id)}
                              className={`text-xs font-medium underline-offset-4 hover:underline ${
                                drink.isAvailable ? 'text-[#15803D]' : 'text-[#B91C1C]'
                              }`}
                            >
                              {drink.isAvailable ? 'เปิดขายอยู่' : 'สินค้าหมด'}
                            </button>
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingDrink({ ...drink })}
                                aria-label={`แก้ไข ${drink.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E3DFD8] text-[#1F1C19] hover:bg-[#EFECE7]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteDrink(drink.id);
                                  onNotify(`ลบเมนู "${drink.name}" แล้ว`);
                                }}
                                aria-label={`ลบ ${drink.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E3DFD8] text-[#665F57] hover:border-[#FCA5A5] hover:text-[#B91C1C]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB: TOPPINGS */}
          {activeTab === 'toppings' && (
            <div className="max-w-3xl space-y-6">
              <div className="border-b border-[#E3DFD8] pb-4">
                <h1 className="font-display text-2xl font-semibold text-[#1F1C19]">
                  จัดการท็อปปิ้ง
                </h1>
              </div>

              <form
                onSubmit={handleAddTopping}
                className="flex flex-wrap gap-3 rounded-xl border border-[#E3DFD8] bg-white p-5"
              >
                <input
                  type="text"
                  required
                  value={newToppingName}
                  onChange={(e) => setNewToppingName(e.target.value)}
                  placeholder="ชื่อท็อปปิ้งใหม่ เช่น ไข่มุกบุกบราวน์ชูการ์"
                  className="flex-1 min-w-[200px] rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2 text-sm focus:border-[#3A2213] focus:bg-white focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  max={200}
                  required
                  value={newToppingPrice}
                  onChange={(e) => setNewToppingPrice(e.target.value)}
                  placeholder="ราคา"
                  className="w-24 rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3 py-2 text-sm tabular-nums focus:border-[#3A2213] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#3A2213] px-4 py-2 text-sm font-medium text-white hover:bg-[#2A180D]"
                >
                  <Plus className="h-4 w-4" />
                  <span>เพิ่ม</span>
                </button>
              </form>

              <div className="divide-y divide-[#EAE6DF] rounded-xl border border-[#E3DFD8] bg-white">
                {toppings.map((tp) => (
                  <div
                    key={tp.id}
                    className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#1F1C19]">{tp.name}</p>
                      <p className="font-mono text-xs tabular-nums text-[#665F57]">
                        +{formatBaht(tp.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => onToggleToppingAvailability(tp.id)}
                        className={`text-xs font-medium underline-offset-4 hover:underline ${
                          tp.isAvailable ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {tp.isAvailable ? 'พร้อมเสิร์ฟ' : 'หมดชั่วคราว'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTopping(tp.id)}
                        aria-label={`ลบ ${tp.name}`}
                        className="text-[#857C72] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: SETTINGS & QR */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="border-b border-[#E3DFD8] pb-4">
                <h1 className="font-display text-2xl font-semibold text-[#1F1C19]">
                  ตั้งค่าร้านค้า & PromptPay QR Code
                </h1>
              </div>

              <div className="grid gap-8 lg:grid-cols-[1.3fr_300px] lg:items-start">
                <form
                  onSubmit={handleSaveSettings}
                  className="space-y-5 rounded-xl border border-[#E3DFD8] bg-white p-6"
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                        ชื่อร้าน
                      </label>
                      <input
                        type="text"
                        required
                        value={settingsDraft.shopName}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, shopName: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm focus:border-[#3A2213] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                        เบอร์โทรติดต่อร้าน
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.phone}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({ ...s, phone: e.target.value }))
                        }
                        className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm tabular-nums focus:border-[#3A2213] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                      ที่อยู่สาขา
                    </label>
                    <input
                      type="text"
                      value={settingsDraft.branchAddress}
                      onChange={(e) =>
                        setSettingsDraft((s) => ({ ...s, branchAddress: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm focus:border-[#3A2213] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="border-t border-[#EAE6DF] pt-5">
                    <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#1F1C19]">
                      <QrCode className="h-4 w-4" />
                      <span>ตั้งค่าบัญชีรับเงิน Thai QR PromptPay</span>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                          หมายเลขพร้อมเพย์ (เบอร์มือถือ 10 หลัก หรือเลขนิติบุคคล 13 หลัก)
                        </label>
                        <input
                          type="text"
                          required
                          value={settingsDraft.promptPayId}
                          onChange={(e) =>
                            setSettingsDraft((s) => ({
                              ...s,
                              promptPayId: e.target.value.replace(/[^0-9-]/g, ''),
                            }))
                          }
                          className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 font-mono text-sm tabular-nums focus:border-[#3A2213] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                          ชื่อบัญชีรับเงิน
                        </label>
                        <input
                          type="text"
                          required
                          value={settingsDraft.promptPayAccountName}
                          onChange={(e) =>
                            setSettingsDraft((s) => ({
                              ...s,
                              promptPayAccountName: e.target.value,
                            }))
                          }
                          className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm focus:border-[#3A2213] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-4 border-t border-[#EAE6DF] pt-5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                        ค่าจัดส่งปกติ (บาท)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={settingsDraft.deliveryFee}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({
                            ...s,
                            deliveryFee: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm tabular-nums focus:border-[#3A2213] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                        ยอดขั้นต่ำส่งฟรี (บาท)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={settingsDraft.freeDeliveryThreshold}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({
                            ...s,
                            freeDeliveryThreshold: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm tabular-nums focus:border-[#3A2213] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                        โค้ดส่วนลด
                      </label>
                      <input
                        type="text"
                        value={settingsDraft.promoCode}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({
                            ...s,
                            promoCode: e.target.value.toUpperCase(),
                          }))
                        }
                        className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 font-mono text-sm uppercase focus:border-[#3A2213] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#665F57]">
                        ส่วนลด (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={90}
                        value={settingsDraft.promoDiscountPercent}
                        onChange={(e) =>
                          setSettingsDraft((s) => ({
                            ...s,
                            promoDiscountPercent: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm tabular-nums focus:border-[#3A2213] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="rounded-xl bg-[#3A2213] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2A180D]"
                    >
                      บันทึกการตั้งค่า
                    </button>
                  </div>
                </form>

                {/* Live PromptPay QR Preview */}
                <div className="rounded-xl border border-[#D8D2C7] bg-white overflow-hidden">
                  <div className="bg-[#113566] px-4 py-2.5 text-center text-white">
                    <p className="text-xs font-semibold">ตัวอย่าง Thai QR Payment (฿100)</p>
                  </div>
                  <div className="flex flex-col items-center p-5 text-center">
                    {previewQrUrl ? (
                      <img src={previewQrUrl} alt="ตัวอย่าง PromptPay QR" className="h-48 w-48" />
                    ) : (
                      <div className="h-48 w-48 rounded bg-[#EFECE7]" />
                    )}
                    <p className="mt-2 text-sm font-semibold text-[#1F1C19]">
                      {settingsDraft.promptPayAccountName || 'ชื่อบัญชี'}
                    </p>
                    <p className="mt-0.5 font-mono text-xs tabular-nums text-[#665F57]">
                      {formatPromptPayDisplay(settingsDraft.promptPayId)}
                    </p>
                    <p className="mt-3 text-[11px] leading-relaxed text-[#857C72]">
                      QR Code นี้สร้างตามมาตรฐาน EMVCo พร้อม Checksum CRC-16 สามารถสแกนทดสอบยอด 100 บาทด้วยแอปธนาคารได้จริง
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ORDER DETAIL MODAL */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E3DFD8] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#EAE6DF] pb-4">
              <div>
                <p className="text-xs text-[#665F57]">รายละเอียดออเดอร์</p>
                <h2 className="font-mono text-2xl font-semibold tabular-nums text-[#1F1C19]">
                  #{selectedOrder.id}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#665F57] hover:bg-[#EFECE7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <p>
                <span className="text-[#665F57]">ลูกค้า:</span>{' '}
                <span className="font-medium text-[#1F1C19]">
                  {selectedOrder.customerName} ({selectedOrder.customerPhone})
                </span>
              </p>
              <p>
                <span className="text-[#665F57]">ช่องทาง:</span>{' '}
                {selectedOrder.fulfillmentType === 'pickup'
                  ? 'รับเองที่ร้าน'
                  : `จัดส่ง: ${selectedOrder.deliveryAddress}`}
              </p>
              <p>
                <span className="text-[#665F57]">การชำระเงิน:</span>{' '}
                {PAYMENT_METHOD_LABELS[selectedOrder.paymentMethod]}
                {selectedOrder.cardLast4 && ` (•••• ${selectedOrder.cardLast4})`}
              </p>
              {selectedOrder.slipDataUrl && (
                <div className="pt-2">
                  <p className="mb-1.5 text-xs text-[#665F57]">หลักฐานสลิปโอนเงิน:</p>
                  <img
                    src={selectedOrder.slipDataUrl}
                    alt="สลิปโอนเงิน"
                    className="max-h-64 rounded-lg border border-[#E3DFD8]"
                  />
                </div>
              )}
              {!selectedOrder.slipDataUrl && selectedOrder.slipFileName && (
                <p className="text-xs text-[#15803D]">
                  แนบไฟล์สลิป: {selectedOrder.slipFileName}
                </p>
              )}
            </div>

            <div className="mt-5 divide-y divide-[#EAE6DF] border-y border-[#EAE6DF]">
              {selectedOrder.items.map((item) => (
                <div key={item.cartItemId} className="flex justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-medium text-[#1F1C19]">
                      {item.quantity}x {item.name}
                    </p>
                    <p className="text-xs text-[#665F57]">
                      ขนาด {item.size} · หวาน {item.sweetness}% · {item.iceLevel}
                      {item.toppings.length > 0 && ` · ${item.toppings.map((t) => t.name).join(', ')}`}
                    </p>
                    {item.note && (
                      <p className="text-xs text-[#857C72]">หมายเหตุ: {item.note}</p>
                    )}
                  </div>
                  <span className="shrink-0 font-mono tabular-nums">
                    {formatBaht(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between text-base font-semibold">
              <span>ยอดสุทธิ</span>
              <span className="font-mono tabular-nums">{formatBaht(selectedOrder.total)}</span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {Object.values(OrderStatus).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    onUpdateOrderStatus(selectedOrder.id, st);
                    setSelectedOrder({ ...selectedOrder, status: st });
                    onNotify(`เปลี่ยนสถานะ #${selectedOrder.id} เป็น "${ORDER_STATUS_LABELS[st]}"`);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedOrder.status === st
                      ? 'border-[#3A2213] bg-[#3A2213] text-white'
                      : 'border-[#D8D2C7] bg-white text-[#1F1C19] hover:bg-[#EFECE7]'
                  }`}
                >
                  {ORDER_STATUS_LABELS[st]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT DRINK MODAL */}
      {editingDrink && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setEditingDrink(null)}
        >
          <form
            onSubmit={handleDrinkSubmit}
            className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-[#E3DFD8] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#EAE6DF] pb-3">
              <h2 className="font-display text-lg font-semibold text-[#1F1C19]">
                {editingDrink.id ? 'แก้ไขเมนูเครื่องดื่ม' : 'เพิ่มเมนูใหม่'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingDrink(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#665F57] hover:bg-[#EFECE7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#665F57]">
                  ชื่อเมนูภาษาไทย
                </label>
                <input
                  type="text"
                  required
                  value={editingDrink.name}
                  onChange={(e) =>
                    setEditingDrink({ ...editingDrink, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3 py-2 text-sm focus:border-[#3A2213] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#665F57]">
                  ชื่อภาษาอังกฤษ
                </label>
                <input
                  type="text"
                  value={editingDrink.englishName}
                  onChange={(e) =>
                    setEditingDrink({ ...editingDrink, englishName: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3 py-2 text-sm focus:border-[#3A2213] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#665F57]">
                  หมวดหมู่
                </label>
                <select
                  value={editingDrink.category}
                  onChange={(e) =>
                    setEditingDrink({
                      ...editingDrink,
                      category: e.target.value as DrinkCategory,
                    })
                  }
                  className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3 py-2 text-sm focus:border-[#3A2213] focus:bg-white focus:outline-none"
                >
                  {Object.values(DrinkCategory).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#665F57]">
                  หมายเหตุแหล่งชา
                </label>
                <input
                  type="text"
                  value={editingDrink.originNote}
                  onChange={(e) =>
                    setEditingDrink({ ...editingDrink, originNote: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3 py-2 text-sm focus:border-[#3A2213] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#665F57]">
                  ราคาขนาด M (บาท)
                </label>
                <input
                  type="number"
                  min={10}
                  required
                  value={editingDrink.priceM}
                  onChange={(e) =>
                    setEditingDrink({ ...editingDrink, priceM: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3 py-2 text-sm tabular-nums focus:border-[#3A2213] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#665F57]">
                  ราคาขนาด L (บาท)
                </label>
                <input
                  type="number"
                  min={10}
                  required
                  value={editingDrink.priceL}
                  onChange={(e) =>
                    setEditingDrink({ ...editingDrink, priceL: Number(e.target.value) })
                  }
                  className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3 py-2 text-sm tabular-nums focus:border-[#3A2213] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#665F57]">
                  คำอธิบายรสชาติ
                </label>
                <textarea
                  rows={2}
                  value={editingDrink.description}
                  onChange={(e) =>
                    setEditingDrink({ ...editingDrink, description: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3 py-2 text-sm focus:border-[#3A2213] focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-6 sm:col-span-2">
                <label className="flex items-center gap-2 text-sm text-[#1F1C19]">
                  <input
                    type="checkbox"
                    checked={editingDrink.isAvailable}
                    onChange={(e) =>
                      setEditingDrink({ ...editingDrink, isAvailable: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#3A2213]"
                  />
                  <span>เปิดขายอยู่</span>
                </label>
                <label className="flex items-center gap-2 text-sm text-[#1F1C19]">
                  <input
                    type="checkbox"
                    checked={editingDrink.isFeatured}
                    onChange={(e) =>
                      setEditingDrink({ ...editingDrink, isFeatured: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#3A2213]"
                  />
                  <span>เมนูแนะนำ</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-[#EAE6DF] pt-4">
              <button
                type="button"
                onClick={() => setEditingDrink(null)}
                className="rounded-lg border border-[#D8D2C7] px-4 py-2 text-sm text-[#1F1C19] hover:bg-[#EFECE7]"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#3A2213] px-5 py-2 text-sm font-semibold text-white hover:bg-[#2A180D]"
              >
                บันทึกเมนู
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
