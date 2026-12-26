'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, ChefHat, Settings, BarChart3, UtensilsCrossed, Download, X } from 'lucide-react';
import { StaffLang, UI_TEXT, useStaffLang } from '@/lib/i18n';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const LANG_OPTIONS: { code: StaffLang; label: string }[] = [
  { code: 'th', label: 'TH' },
  { code: 'en', label: 'EN' },
  { code: 'my', label: 'MY' },
];

export default function MobileNav({
  staffName,
  onLogout,
}: {
  staffName?: string;
  onLogout?: () => void;
}) {
  const pathname = usePathname();
  const [lang, setLang] = useStaffLang();
  const t = UI_TEXT[lang];
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(true);
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  const navItems = [
    { href: '/pos', label: t.navPos, icon: LayoutGrid },
    { href: '/kitchen', label: t.navKitchen, icon: ChefHat },
    { href: '/reports', label: t.navReports, icon: BarChart3 },
    { href: '/manage', label: t.navManage, icon: Settings },
    { href: '/', label: t.navCustomer, icon: UtensilsCrossed },
  ];

  useEffect(() => {
    const t = setTimeout(() => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        Boolean((window.navigator as { standalone?: boolean }).standalone);
      setIsStandalone(standalone);
    }, 0);

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsStandalone(false);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => {
      clearTimeout(t);
      window.removeEventListener('beforeinstallprompt', handler);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
        setIsStandalone(true);
      }
    } else {
      setShowInstallHelp(true);
    }
  };

  return (
    <>
      {/* Top Desktop/Tablet Bar */}
      <header className="sticky top-0 z-30 bg-[#7C2D12] text-white shadow-md">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">🍜</span>
            <div>
              <h1 className="font-bold text-sm sm:text-base leading-tight">NoodlePOS</h1>
              <p className="text-[11px] text-orange-200 leading-tight">{t.shopSubtitle}</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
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

          <div className="flex items-center gap-1.5">
            <div className="flex items-center bg-black/20 rounded-full p-0.5">
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  onClick={() => setLang(opt.code)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer transition ${
                    lang === opt.code ? 'bg-white text-[#7C2D12]' : 'text-orange-100 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {!isStandalone && (
              <button
                onClick={handleInstallClick}
                className="flex items-center gap-1 text-xs bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-2.5 py-1 rounded-full cursor-pointer transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.installApp}</span>
              </button>
            )}
            {staffName && (
              <>
                <span className="text-xs bg-white/15 px-2.5 py-1 rounded-full hidden sm:inline">
                  👤 {staffName}
                </span>
                {onLogout && (
                  <button
                    onClick={onLogout}
                    className="text-xs bg-black/20 hover:bg-black/30 px-2.5 py-1 rounded-full transition cursor-pointer"
                  >
                    {t.logout}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      {/* Bottom Mobile Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-stone-200 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-16">
          {navItems.map((item) => {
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

      {/* Install App Guide Modal */}
      {showInstallHelp && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-stone-900">📲 วิธีติดตั้งแอป NoodlePOS</h3>
              <button
                onClick={() => setShowInstallHelp(false)}
                className="p-1.5 rounded-full bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-sm text-stone-700">
              <div className="bg-orange-50 p-3 rounded-2xl border border-orange-100">
                <p className="font-bold text-[#7C2D12]">Android (Samsung Internet / Chrome)</p>
                <p className="text-xs mt-1">
                  1. กดปุ่ม <b>ขีด 3 ขีด (≡)</b> มุมขวาล่าง หรือ <b>จุด 3 จุด (⋮)</b> มุมขวาบน
                  <br />
                  2. เลือก <b>&quot;เพิ่มหน้าไปยัง&quot; (Add page to) → หน้าจอหลัก (Home screen)</b> หรือ <b>ติดตั้งแอป (Install app)</b>
                </p>
              </div>
              <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200">
                <p className="font-bold text-stone-900">iPhone / iPad (Safari)</p>
                <p className="text-xs mt-1">
                  1. กดปุ่ม <b>แชร์ (สี่เหลี่ยมมีลูกศรชี้ขึ้น)</b> ด้านล่าง
                  <br />
                  2. เลือก <b>&quot;เพิ่มไปยังหน้าจอโฮม&quot; (Add to Home Screen)</b> → กด <b>เพิ่ม (Add)</b>
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowInstallHelp(false)}
              className="w-full bg-[#7C2D12] text-white font-bold py-3 rounded-xl text-sm cursor-pointer"
            >
              เข้าใจแล้ว
            </button>
          </div>
        </div>
      )}
    </>
  );
}
