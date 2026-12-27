/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ArrowRight, Plus, Search } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { CartDrawer, CheckoutDraft } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { DrinkModal } from './components/DrinkModal';
import { DrinkVisual } from './components/DrinkVisual';
import { Header } from './components/Header';
import { OrderTracker } from './components/OrderTracker';
import { HERO_IMAGE_URL } from './data/seed';
import { useStore } from './hooks/useStore';
import {
  AppView,
  CATEGORY_LABELS,
  CartItem,
  DrinkCategory,
  DrinkItem,
} from './types';
import { formatBaht } from './utils/promptpay';

export default function App() {
  const store = useStore();

  const [activeView, setActiveView] = useState<AppView>('storefront');
  const [selectedCategory, setSelectedCategory] = useState<DrinkCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDrink, setSelectedDrink] = useState<DrinkItem | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [checkoutDraft, setCheckoutDraft] = useState<CheckoutDraft | null>(null);
  const [trackerOrderId, setTrackerOrderId] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  const handleNavigate = useCallback((view: AppView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'storefront' && sectionId) {
      window.setTimeout(() => {
        const target = document.getElementById(sectionId);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const filteredDrinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return store.drinks.filter((drink) => {
      if (selectedCategory !== 'all' && drink.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        drink.name.toLowerCase().includes(q) ||
        drink.englishName.toLowerCase().includes(q) ||
        drink.description.toLowerCase().includes(q)
      );
    });
  }, [store.drinks, selectedCategory, searchQuery]);

  const handleAddToCart = useCallback(
    (item: CartItem) => {
      store.addToCart(item);
      showToast(`เพิ่ม "${item.name}" ลงตะกร้าแล้ว`);
    },
    [store, showToast]
  );

  const handleProceedCheckout = useCallback((draft: CheckoutDraft) => {
    setIsCartOpen(false);
    setCheckoutDraft(draft);
  }, []);

  const handleOrderCreated = useCallback(
    (order: { id: string }) => {
      store.clearCart();
      showToast(`สร้างออเดอร์ #${order.id} สำเร็จแล้ว`);
    },
    [store, showToast]
  );

  const handleTrackOrder = useCallback((orderId: string) => {
    setTrackerOrderId(orderId);
    setActiveView('tracker');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen bg-[#F7F6F3] text-[#1F1C19]">
      <Header
        shopName={store.settings.shopName}
        activeView={activeView}
        cartCount={store.cartCount}
        onNavigate={handleNavigate}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {/* Mobile compact view links (non-sticky so header stays well under 15% mobile cap) */}
      <div className="flex items-center justify-center gap-5 border-b border-[#E3DFD8] bg-white px-4 py-2.5 text-xs font-medium text-[#665F57] md:hidden">
        <button
          type="button"
          onClick={() => handleNavigate('storefront', 'menu')}
          className={activeView === 'storefront' ? 'text-[#1F1C19]' : ''}
        >
          เมนูเครื่องดื่ม
        </button>
        <button
          type="button"
          onClick={() => handleNavigate('tracker')}
          className={activeView === 'tracker' ? 'text-[#1F1C19]' : ''}
        >
          เช็กสถานะคิว
        </button>
        <button
          type="button"
          onClick={() => handleNavigate('admin')}
          className={activeView === 'admin' ? 'text-[#1F1C19]' : ''}
        >
          หลังบ้านร้าน
        </button>
      </div>

      {activeView === 'storefront' && (
        <main>
          {/* 1. HERO SECTION */}
          <section className="border-b border-[#E3DFD8] bg-[#F7F6F3]">
            <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
              <div className="grid items-stretch gap-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
                <div className="flex flex-col justify-center">
                  <p className="text-xs font-medium text-[#665F57]">
                    {store.settings.openHours}
                    <span className="mx-2" aria-hidden="true">·</span>
                    ซอยอารีย์สัมพันธ์ กรุงเทพฯ
                  </p>
                  <h1 className="mt-4 max-w-xl font-display text-[clamp(2.15rem,4vw,3.4rem)] font-bold leading-[1.15] tracking-tight text-[#1F1C19] text-balance">
                    ชานมไข่มุกคราฟต์ คัดใบชาและเคี่ยวสดใหม่ทุกเช้า
                  </h1>
                  <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-[#665F57]">
                    เบลนด์ใบชาอู่หลงคั่วกลางจากไต้หวัน ผสานไข่มุกเคี่ยวน้ำตาลทรายแดงอุ่นๆ
                    เลือกปรับระดับความหวานและท็อปปิ้งได้ตามใจ พร้อมชำระเงินผ่าน Thai QR PromptPay
                  </p>
                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleNavigate('storefront', 'menu')}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#3A2213] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#2A180D]"
                    >
                      <span>เลือกเมนูเครื่องดื่ม</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate('tracker')}
                      className="px-2 py-2 text-sm font-medium text-[#3A2213] underline-offset-4 hover:underline"
                    >
                      เช็กสถานะคิวสั่งซื้อ
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#E3DFD8] bg-[#EFECE7]">
                  <img
                    src={HERO_IMAGE_URL}
                    alt="นมสดบราวน์ชูการ์ไข่มุกน้ำตาลทรายแดง Kaimook"
                    referrerPolicy="no-referrer"
                    className="h-full min-h-[280px] w-full object-cover lg:min-h-[400px]"
                  />
                </div>
              </div>

              {/* Quiet horizontal proof strip below hero split */}
              <div className="mt-10 grid grid-cols-2 gap-6 border-t border-[#E3DFD8] pt-6 sm:grid-cols-4">
                <div>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#1F1C19]">
                    {store.drinks.filter((d) => d.isAvailable).length} เมนู
                  </p>
                  <p className="mt-0.5 text-xs text-[#665F57]">ชงสดแก้วต่อแก้วทุกวัน</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#1F1C19]">
                    0–100%
                  </p>
                  <p className="mt-0.5 text-xs text-[#665F57]">ปรับระดับความหวานได้ 5 ระดับ</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#1F1C19]">
                    ฟรีค่าส่ง
                  </p>
                  <p className="mt-0.5 text-xs text-[#665F57]">
                    เมื่อสั่งครบ {formatBaht(store.settings.freeDeliveryThreshold)}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold tabular-nums text-[#1F1C19]">
                    {store.settings.promoCode}
                  </p>
                  <p className="mt-0.5 text-xs text-[#665F57]">
                    โค้ดลดเพิ่ม {store.settings.promoDiscountPercent}% ทุกออเดอร์
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 2. MENU CATALOG SECTION */}
          <section id="menu" className="mx-auto max-w-[1200px] scroll-mt-20 px-4 py-14 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-6 border-b border-[#E3DFD8] pb-6 md:flex-row md:items-end md:justify-between">
              <div>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-[#1F1C19]">
                  เมนูเครื่องดื่มทั้งหมด
                </h2>
                <p className="mt-1.5 text-sm text-[#665F57]">
                  กดที่เมนูเพื่อเลือกขนาด ความหวาน ปริมาณน้ำแข็ง และท็อปปิ้ง
                </p>
              </div>

              <div className="relative w-full md:w-72">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#857C72]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาเมนู เช่น มัทฉะ, ชาไทย"
                  className="w-full rounded-xl border border-[#E3DFD8] bg-white py-2.5 pl-10 pr-4 text-sm text-[#1F1C19] placeholder:text-[#968E84] focus:border-[#3A2213] focus:outline-none"
                />
              </div>
            </div>

            {/* Interactive Category Filter Tabs */}
            <div className="mt-6 flex gap-1.5 overflow-x-auto pb-2">
              <div className="inline-flex rounded-lg bg-[#EFECE7] p-1">
                {(
                  [
                    { id: 'all', label: 'ทั้งหมด' },
                    { id: DrinkCategory.SIGNATURE, label: CATEGORY_LABELS[DrinkCategory.SIGNATURE] },
                    { id: DrinkCategory.FRUIT_TEA, label: CATEGORY_LABELS[DrinkCategory.FRUIT_TEA] },
                    { id: DrinkCategory.MATCHA_COCOA, label: CATEGORY_LABELS[DrinkCategory.MATCHA_COCOA] },
                    { id: DrinkCategory.SPECIAL, label: CATEGORY_LABELS[DrinkCategory.SPECIAL] },
                  ] as const
                ).map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`shrink-0 whitespace-nowrap rounded-md px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
                        active
                          ? 'bg-white text-[#1F1C19] shadow-sm'
                          : 'text-[#665F57] hover:text-[#1F1C19]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3-Column Product Grid */}
            {filteredDrinks.length === 0 ? (
              <div className="mt-10 rounded-2xl border border-[#E3DFD8] bg-white px-6 py-16 text-center">
                <p className="font-display text-lg font-semibold text-[#1F1C19]">
                  ไม่พบเมนูที่ค้นหา
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('all');
                    setSearchQuery('');
                  }}
                  className="mt-3 text-sm font-medium text-[#3A2213] underline-offset-4 hover:underline"
                >
                  แสดงเมนูทั้งหมด
                </button>
              </div>
            ) : (
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                {filteredDrinks.map((drink) => (
                  <article
                    key={drink.id}
                    className={`group flex flex-col overflow-hidden rounded-2xl border border-[#E3DFD8] bg-white transition-transform duration-200 ease-out ${
                      drink.isAvailable
                        ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md'
                        : 'opacity-70'
                    }`}
                    onClick={() => {
                      if (drink.isAvailable) {
                        setSelectedDrink(drink);
                      }
                    }}
                  >
                    <DrinkVisual
                      name={drink.name}
                      imageUrl={drink.imageUrl}
                      theme={drink.visualTheme}
                      aspectClassName="aspect-[4/3]"
                    />

                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs text-[#665F57]">
                        {CATEGORY_LABELS[drink.category]}
                        {drink.isFeatured && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>แนะนำ</span>
                          </>
                        )}
                      </p>
                      <h3 className="mt-1 font-display text-base font-semibold text-[#1F1C19]">
                        {drink.name}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#665F57]">
                        {drink.description}
                      </p>

                      <div className="mt-auto flex items-center justify-between pt-5">
                        <div>
                          <span className="font-mono text-base font-semibold tabular-nums text-[#1F1C19]">
                            {formatBaht(drink.priceM)}
                          </span>
                          <span className="ml-1.5 text-xs text-[#857C72] tabular-nums">
                            / L {formatBaht(drink.priceL)}
                          </span>
                        </div>

                        {drink.isAvailable ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDrink(drink);
                            }}
                            aria-label={`เลือก ${drink.name}`}
                            className="inline-flex h-9 items-center gap-1 rounded-lg bg-[#EFECE7] px-3 text-xs font-medium text-[#1F1C19] transition-colors group-hover:bg-[#3A2213] group-hover:text-white"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>เลือก</span>
                          </button>
                        ) : (
                          <span className="text-xs font-medium text-[#B91C1C]">
                            สินค้าหมด
                          </span>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* 3. CRAFT / STORY SECTION */}
          <section
            id="craft"
            className="scroll-mt-20 border-t border-[#E3DFD8] bg-white"
          >
            <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[#1F1C19] sm:text-3xl">
                  ความใส่ใจในทุกแก้วที่เราชง
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#665F57]">
                  เราเชื่อว่าชานมไข่มุกที่ดีควรดื่มได้ทุกวันโดยไม่หวานเลี่ยน และสัมผัสได้ถึงกลิ่นหอมแท้ของใบชา
                </p>
              </div>

              <div className="mt-10 grid gap-8 border-t border-[#EAE6DF] pt-8 md:grid-cols-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#1F1C19]">
                    01. ใบชาคั่วแท้สกัดสด
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#665F57]">
                    คัดเลือกใบชาอู่หลงจากหนานโถว ชาไทยเชียงราย และมัทฉะเกรดพิธีการจากอุจิ ชงใหม่ทุก 4 ชั่วโมง
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold text-[#1F1C19]">
                    02. ไข่มุกเคี่ยวน้ำตาลทรายแดง
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#665F57]">
                    ต้มไข่มุกสดเป็นรอบเล็กๆ และเคี่ยวกับน้ำตาลทรายแดงแท้จนได้เนื้อสัมผัสนุ่มหนึบหอมกลิ่นคาราเมลธรรมชาติ
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-base font-semibold text-[#1F1C19]">
                    03. สั่งไว จ่ายสะดวกด้วย QR
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#665F57]">
                    รองรับการชำระเงินผ่าน Thai QR PromptPay ที่ระบุยอดเงินตรงบิลอัตโนมัติ พร้อมตรวจสอบสถานะคิวได้ทันที
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 4. FOOTER */}
          <footer className="border-t border-[#E3DFD8] bg-[#F7F6F3]">
            <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-12 text-sm sm:px-6 md:grid-cols-3 lg:px-8">
              <div>
                <p className="font-display text-lg font-bold text-[#1F1C19]">
                  {store.settings.shopName}
                </p>
                <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#665F57]">
                  {store.settings.tagline}
                </p>
              </div>
              <div className="space-y-1.5 text-xs text-[#665F57]">
                <p className="font-semibold text-[#1F1C19]">ที่ตั้งสาขา & เวลาทำการ</p>
                <p>{store.settings.branchAddress}</p>
                <p>{store.settings.openHours}</p>
                <p className="tabular-nums">โทร {store.settings.phone}</p>
              </div>
              <div className="space-y-2 text-xs text-[#665F57]">
                <p className="font-semibold text-[#1F1C19]">ลิงก์ด่วน</p>
                <div className="flex flex-col items-start gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleNavigate('storefront', 'menu')}
                    className="hover:text-[#1F1C19]"
                  >
                    เมนูเครื่องดื่ม
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('tracker')}
                    className="hover:text-[#1F1C19]"
                  >
                    เช็กสถานะคิว
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('admin')}
                    className="hover:text-[#1F1C19]"
                  >
                    เข้าสู่ระบบหลังบ้าน
                  </button>
                </div>
              </div>
            </div>
            <div className="border-t border-[#E3DFD8] px-4 py-4 text-center text-xs text-[#857C72]">
              © {new Date().getFullYear()} {store.settings.shopName} · สงวนลิขสิทธิ์
            </div>
          </footer>
        </main>
      )}

      {activeView === 'tracker' && (
        <OrderTracker
          orders={store.orders}
          initialOrderId={trackerOrderId}
          onBackToStore={() => handleNavigate('storefront', 'menu')}
        />
      )}

      {activeView === 'admin' && (
        <AdminDashboard
          drinks={store.drinks}
          toppings={store.toppings}
          orders={store.orders}
          settings={store.settings}
          onExit={() => handleNavigate('storefront')}
          onUpdateOrderStatus={store.updateOrderStatus}
          onSaveDrink={store.saveDrink}
          onDeleteDrink={store.deleteDrink}
          onToggleDrinkAvailability={store.toggleDrinkAvailability}
          onSaveTopping={store.saveTopping}
          onDeleteTopping={store.deleteTopping}
          onToggleToppingAvailability={store.toggleToppingAvailability}
          onUpdateSettings={store.updateSettings}
          onResetDemoData={store.resetDemoData}
          onNotify={showToast}
        />
      )}

      {/* Modals & Drawers */}
      <DrinkModal
        drink={selectedDrink}
        toppings={store.toppings}
        onClose={() => setSelectedDrink(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        cart={store.cart}
        settings={store.settings}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={store.updateCartQty}
        onRemoveItem={store.removeCartItem}
        onProceedCheckout={handleProceedCheckout}
      />

      <CheckoutModal
        isOpen={Boolean(checkoutDraft)}
        draft={checkoutDraft}
        cart={store.cart}
        settings={store.settings}
        onClose={() => setCheckoutDraft(null)}
        onOrderCreated={handleOrderCreated}
        createOrder={store.createOrder}
        onTrackOrder={handleTrackOrder}
      />

      {/* Transient toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#1F1C19] px-5 py-2.5 text-sm font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
