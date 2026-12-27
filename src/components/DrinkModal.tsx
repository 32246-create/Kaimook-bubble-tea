import { Check, Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  CATEGORY_LABELS,
  CartItem,
  CupSize,
  DrinkItem,
  IceLevel,
  SweetnessLevel,
  ToppingItem,
} from '../types';
import { formatBaht } from '../utils/promptpay';
import { DrinkVisual } from './DrinkVisual';

interface DrinkModalProps {
  drink: DrinkItem | null;
  toppings: ToppingItem[];
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

const SWEETNESS_OPTIONS: SweetnessLevel[] = [0, 25, 50, 75, 100];
const ICE_OPTIONS: IceLevel[] = ['ไม่ใส่น้ำแข็ง', 'น้ำแข็งน้อย', 'น้ำแข็งปกติ'];

export function DrinkModal({
  drink,
  toppings,
  onClose,
  onAddToCart,
}: DrinkModalProps) {
  const [size, setSize] = useState<CupSize>('M');
  const [sweetness, setSweetness] = useState<SweetnessLevel>(50);
  const [iceLevel, setIceLevel] = useState<IceLevel>('น้ำแข็งปกติ');
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (drink) {
      setSize('M');
      setSweetness(drink.recommendedSweetness);
      setIceLevel('น้ำแข็งปกติ');
      setSelectedToppings(
        drink.defaultToppingIds.filter((id) =>
          toppings.some((t) => t.id === id && t.isAvailable)
        )
      );
      setNote('');
      setQuantity(1);
    }
  }, [drink, toppings]);

  if (!drink) return null;

  const basePrice = size === 'M' ? drink.priceM : drink.priceL;
  const chosenToppings = toppings.filter(
    (t) => selectedToppings.includes(t.id) && t.isAvailable
  );
  const toppingPrice = chosenToppings.reduce((sum, t) => sum + t.price, 0);
  const unitPrice = basePrice + toppingPrice;
  const lineTotal = unitPrice * quantity;

  const toggleTopping = (id: string) => {
    setSelectedToppings((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    onAddToCart({
      cartItemId: `ci_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      drinkId: drink.id,
      name: drink.name,
      category: drink.category,
      imageUrl: drink.imageUrl,
      visualTheme: drink.visualTheme,
      size,
      sweetness,
      iceLevel,
      toppings: chosenToppings.map((t) => ({ id: t.id, name: t.name, price: t.price })),
      note: note.trim(),
      unitPrice,
      quantity,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={drink.name}
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#E3DFD8] bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative shrink-0">
          <DrinkVisual
            name={drink.name}
            imageUrl={drink.imageUrl}
            theme={drink.visualTheme}
            aspectClassName="aspect-[16/8]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#1F1C19] shadow-sm transition-colors hover:bg-[#EFECE7]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#665F57]">
            <span>{CATEGORY_LABELS[drink.category]}</span>
            <span aria-hidden="true">·</span>
            <span>{drink.originNote}</span>
          </div>
          <h2 className="mt-1.5 font-display text-2xl font-semibold text-[#1F1C19]">
            {drink.name}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#665F57]">
            {drink.description}
          </p>

          <div className="mt-6 space-y-6 border-t border-[#EAE6DF] pt-6">
            {/* Size */}
            <div>
              <div className="mb-2.5 flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-[#1F1C19]">เลือกขนาดแก้ว</h3>
                <span className="text-xs text-[#665F57]">เลือกได้ 1 ขนาด</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {(['M', 'L'] as CupSize[]).map((option) => {
                  const active = size === option;
                  const price = option === 'M' ? drink.priceM : drink.priceL;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setSize(option)}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                        active
                          ? 'border-[#3A2213] bg-[#3A2213]/5 font-semibold text-[#1F1C19]'
                          : 'border-[#E3DFD8] bg-white text-[#665F57] hover:border-[#BDB6AA]'
                      }`}
                    >
                      <span>{option === 'M' ? 'ขนาด M (16 oz)' : 'ขนาด L (22 oz)'}</span>
                      <span className="tabular-nums">{formatBaht(price)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sweetness */}
            <div>
              <div className="mb-2.5 flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-[#1F1C19]">ระดับความหวาน</h3>
                <span className="text-xs text-[#665F57]">
                  แนะนำ {drink.recommendedSweetness}%
                </span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {SWEETNESS_OPTIONS.map((lvl) => {
                  const active = sweetness === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSweetness(lvl)}
                      className={`rounded-lg border py-2.5 text-center text-sm tabular-nums transition-colors ${
                        active
                          ? 'border-[#3A2213] bg-[#3A2213] font-medium text-white'
                          : 'border-[#E3DFD8] bg-white text-[#1F1C19] hover:border-[#BDB6AA]'
                      }`}
                    >
                      {lvl}%
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ice level */}
            <div>
              <h3 className="mb-2.5 text-sm font-semibold text-[#1F1C19]">ปริมาณน้ำแข็ง</h3>
              <div className="grid grid-cols-3 gap-2">
                {ICE_OPTIONS.map((lvl) => {
                  const active = iceLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setIceLevel(lvl)}
                      className={`rounded-lg border px-2 py-2.5 text-center text-xs transition-colors sm:text-sm ${
                        active
                          ? 'border-[#3A2213] bg-[#3A2213] font-medium text-white'
                          : 'border-[#E3DFD8] bg-white text-[#1F1C19] hover:border-[#BDB6AA]'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Toppings */}
            <div>
              <div className="mb-2.5 flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-[#1F1C19]">เพิ่มท็อปปิ้ง</h3>
                <span className="text-xs text-[#665F57]">เลือกได้หลายรายการ</span>
              </div>
              <div className="divide-y divide-[#EAE6DF] rounded-xl border border-[#E3DFD8]">
                {toppings.map((topping) => {
                  const checked = selectedToppings.includes(topping.id);
                  return (
                    <button
                      key={topping.id}
                      type="button"
                      disabled={!topping.isAvailable}
                      onClick={() => toggleTopping(topping.id)}
                      className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm transition-colors ${
                        !topping.isAvailable
                          ? 'cursor-not-allowed opacity-45'
                          : 'hover:bg-[#F7F6F3]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded border transition-colors ${
                            checked
                              ? 'border-[#3A2213] bg-[#3A2213] text-white'
                              : 'border-[#C7C0B4] bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <span className="text-[#1F1C19]">
                          {topping.name}
                          {!topping.isAvailable && (
                            <span className="ml-2 text-xs text-[#665F57]">(หมดชั่วคราว)</span>
                          )}
                        </span>
                      </span>
                      <span className="tabular-nums text-[#665F57]">
                        +{formatBaht(topping.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Barista Note */}
            <div>
              <label
                htmlFor="barista-note"
                className="mb-2 block text-sm font-semibold text-[#1F1C19]"
              >
                หมายเหตุถึงบาริสต้า
              </label>
              <input
                id="barista-note"
                type="text"
                maxLength={120}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="เช่น แยกน้ำแข็ง, ขอหลอดใหญ่เพิ่ม 1 อัน"
                className="w-full rounded-lg border border-[#E3DFD8] bg-[#FAF9F7] px-3.5 py-2.5 text-sm text-[#1F1C19] placeholder:text-[#968E84] focus:border-[#3A2213] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Bottom action bar */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-t border-[#E3DFD8] bg-[#FAF9F7] px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="ลดจำนวน"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8D2C7] bg-white text-[#1F1C19] transition-colors hover:bg-[#EFECE7]"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-6 text-center text-base font-semibold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="เพิ่มจำนวน"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8D2C7] bg-white text-[#1F1C19] transition-colors hover:bg-[#EFECE7]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 rounded-xl bg-[#3A2213] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#2A180D] sm:flex-none sm:min-w-[230px]"
          >
            <span className="tabular-nums">
              เพิ่มลงตะกร้า · {formatBaht(lineTotal)}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
