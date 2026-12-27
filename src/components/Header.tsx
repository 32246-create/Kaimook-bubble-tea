import { ShoppingBag } from 'lucide-react';
import { AppView } from '../types';

interface HeaderProps {
  shopName: string;
  activeView: AppView;
  cartCount: number;
  onNavigate: (view: AppView, sectionId?: string) => void;
  onOpenCart: () => void;
}

export function Header({
  shopName,
  activeView,
  cartCount,
  onNavigate,
  onOpenCart,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[#E3DFD8] bg-[#F7F6F3]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('storefront')}
          className="font-display shrink-0 whitespace-nowrap text-xl font-bold tracking-tight text-[#1F1C19] transition-colors hover:text-[#3A2213]"
        >
          {shopName}
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden items-center gap-7 text-sm font-medium text-[#665F57] md:flex">
          <button
            type="button"
            onClick={() => onNavigate('storefront', 'menu')}
            className={`shrink-0 whitespace-nowrap transition-colors hover:text-[#1F1C19] ${
              activeView === 'storefront' ? 'text-[#1F1C19]' : ''
            }`}
          >
            เมนูเครื่องดื่ม
          </button>
          <button
            type="button"
            onClick={() => onNavigate('tracker')}
            className={`shrink-0 whitespace-nowrap transition-colors hover:text-[#1F1C19] ${
              activeView === 'tracker'
                ? 'border-b border-[#3A2213] pb-0.5 text-[#1F1C19]'
                : ''
            }`}
          >
            เช็กสถานะคิว
          </button>
          <button
            type="button"
            onClick={() => onNavigate('storefront', 'craft')}
            className="shrink-0 whitespace-nowrap transition-colors hover:text-[#1F1C19]"
          >
            เรื่องราวชา
          </button>
          <button
            type="button"
            onClick={() => onNavigate('admin')}
            className={`shrink-0 whitespace-nowrap transition-colors hover:text-[#1F1C19] ${
              activeView === 'admin'
                ? 'border-b border-[#3A2213] pb-0.5 text-[#1F1C19]'
                : ''
            }`}
          >
            หลังบ้านร้าน
          </button>
        </nav>

        {/* Zone 3: Single primary action button */}
        <button
          type="button"
          onClick={onOpenCart}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#3A2213] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2A180D] focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span className="tabular-nums">ตะกร้า ({cartCount})</span>
        </button>
      </div>
    </header>
  );
}
