'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, ChefHat, Settings, BarChart3, UtensilsCrossed } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/pos', label: 'โต๊ะ / POS', icon: LayoutGrid },
  { href: '/kitchen', label: 'จอครัว', icon: ChefHat },
  { href: '/reports', label: 'ยอดขาย', icon: BarChart3 },
  { href: '/manage', label: 'จัดการร้าน', icon: Settings },
  { href: '/', label: 'หน้าลูกค้า', icon: UtensilsCrossed },
];

export default function MobileNav({
  staffName,
  onLogout,
}: {
  staffName?: string;
  onLogout?: () => void;
}) {
  const pathname = usePathname();

  return (
    <>
      {/* Top Desktop/Tablet Bar */}
      <header className="sticky top-0 z-30 bg-[#7C2D12] text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">🍜</span>
            <div>
              <h1 className="font-bold text-sm sm:text-base leading-tight">NoodlePOS</h1>
              <p className="text-[11px] text-orange-200 leading-tight">ก๋วยเตี๋ยวเรือบ้านโบราณ</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    active
                      ? 'bg-white text-[#7C2D12] shadow-sm'
                      : 'text-orange-100 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {staffName && (
            <div className="flex items-center gap-2">
              <span className="text-xs bg-white/15 px-2.5 py-1 rounded-full">
                👤 {staffName}
              </span>
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="text-xs bg-black/20 hover:bg-black/30 px-2.5 py-1 rounded-full transition cursor-pointer"
                >
                  ออก
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Bottom Mobile Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-stone-200 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
                  active ? 'text-[#EA580C]' : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : ''}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
