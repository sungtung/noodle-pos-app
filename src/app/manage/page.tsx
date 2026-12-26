'use client';

import { useState, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  Utensils,
  Users,
  QrCode,
  Store,
  Plus,
  Trash2,
  CheckCircle2,
  Download,
  Printer,
} from 'lucide-react';
import PinGate from '@/components/PinGate';
import MobileNav from '@/components/MobileNav';
import { Category, MenuItem, ShopInfo, StaffMember } from '@/lib/types';
import { useStaffLang, UI_TEXT, getItemName, getCategoryName, formatTableLabel } from '@/lib/i18n';

function ManageDashboard({ staff, onLogout }: { staff: StaffMember; onLogout: () => void }) {
  const [lang] = useStaffLang();
  const t = UI_TEXT[lang];
  const [tab, setTab] = useState<'menu' | 'staff' | 'qr' | 'shop'>('menu');
  const [shop, setShop] = useState<ShopInfo>({
    name: '',
    englishName: '',
    promptPayId: '',
    promptPayName: '',
    totalTables: 15,
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [qrBaseUrl, setQrBaseUrl] = useState<string>('');
  const [toast, setToast] = useState('');

  // New item form
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('45');
  const [newItemCat, setNewItemCat] = useState('c1');
  const [newItemIsNoodle, setNewItemIsNoodle] = useState(true);

  // New staff form
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffPin, setNewStaffPin] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<'staff' | 'manager'>('staff');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadAll = useCallback(async () => {
    const [posRes, staffRes] = await Promise.all([
      fetch('/api/pos', { cache: 'no-store' }),
      fetch('/api/staff', { cache: 'no-store' }),
    ]);
    const posData = await posRes.json();
    const staffData = await staffRes.json();
    if (posData.shop) setShop(posData.shop);
    setCategories(posData.categories || []);
    setItems(posData.items || []);
    setStaffList(staffData.staff || []);
    if (typeof window !== 'undefined') {
      const { protocol, hostname, port, origin } = window.location;
      if ((hostname === 'localhost' || hostname === '127.0.0.1') && posData.lanIp && posData.lanIp !== '127.0.0.1') {
        setQrBaseUrl(`${protocol}//${posData.lanIp}${port ? `:${port}` : ''}`);
      } else {
        setQrBaseUrl(origin);
      }
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { void loadAll(); }, 0);
    return () => clearTimeout(t);
  }, [loadAll]);

  useEffect(() => {
    if (tab !== 'qr' || !qrBaseUrl) return;
    const base = qrBaseUrl.replace(/\/+$/, '');
    const generateQrs = async () => {
      const next: Record<string, string> = {};
      for (let i = 1; i <= (shop.totalTables || 15); i++) {
        next[String(i)] = await QRCode.toDataURL(`${base}/?table=${i}`, {
          width: 220,
          margin: 2,
        });
      }
      next['takeaway'] = await QRCode.toDataURL(`${base}/?table=กลับบ้าน`, {
        width: 220,
        margin: 2,
      });
      setQrMap(next);
    };
    generateQrs();
  }, [tab, shop.totalTables, qrBaseUrl]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const res = await fetch('/api/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'upsert_item',
        item: {
          name_th: newItemName.trim(),
          price: Number(newItemPrice) || 45,
          category_id: newItemCat,
          isNoodle: newItemIsNoodle,
          image_url: newItemIsNoodle ? '/img/namtok_noodle.png' : '/img/soft_drink.jpg',
        },
      }),
    });
    const data = await res.json();
    if (data.success) {
      setItems(data.items);
      setNewItemName('');
      showToast('เพิ่มเมนูใหม่เรียบร้อย');
    }
  };

  const toggleItem = async (id: string) => {
    const res = await fetch('/api/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'toggle_item', id }),
    });
    const data = await res.json();
    if (data.success) setItems(data.items);
  };

  const deleteItem = async (id: string) => {
    if (!confirm('ลบเมนูนี้ออกจากรายการ?')) return;
    const res = await fetch('/api/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_item', id }),
    });
    const data = await res.json();
    if (data.success) {
      setItems(data.items);
      showToast('ลบเมนูแล้ว');
    }
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_staff',
        name: newStaffName,
        pin: newStaffPin,
        role: newStaffRole,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setStaffList(data.staff);
      setNewStaffName('');
      setNewStaffPin('');
      showToast('เพิ่มพนักงานเรียบร้อย');
    } else {
      showToast(data.message || 'ไม่สามารถเพิ่มพนักงานได้');
    }
  };

  const deleteStaff = async (id: string) => {
    const res = await fetch('/api/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_staff', id }),
    });
    const data = await res.json();
    if (data.success) {
      setStaffList(data.staff);
      showToast('ลบพนักงานแล้ว');
    } else {
      showToast(data.message || 'ไม่สามารถลบได้');
    }
  };

  const saveShopSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/pos', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(shop),
    });
    const data = await res.json();
    if (data.success) {
      setShop(data.shop);
      showToast('บันทึกข้อมูลร้านเรียบร้อย');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-24">
      <MobileNav staffName={staff.name} onLogout={onLogout} />

      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-stone-900 text-white px-4 py-2.5 rounded-full shadow-xl text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <main className="max-w-5xl mx-auto p-4 space-y-4">
        {/* Sub Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 print:hidden">
          {[
            { id: 'menu', label: t.tabMenu, icon: Utensils },
            { id: 'staff', label: t.tabStaff, icon: Users },
            { id: 'qr', label: t.tabQr, icon: QrCode },
            { id: 'shop', label: t.tabShop, icon: Store },
          ].map((tb) => {
            const Icon = tb.icon;
            return (
              <button
                key={tb.id}
                onClick={() => setTab(tb.id as typeof tab)}
                className={`px-4 py-2 rounded-2xl text-sm font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  tab === tb.id
                    ? 'bg-[#7C2D12] text-white'
                    : 'bg-white text-stone-700 border border-stone-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tb.label}</span>
              </button>
            );
          })}
        </div>

        {/* MENU TAB */}
        {tab === 'menu' && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddItem}
              className="bg-white p-4 rounded-2xl border border-stone-200 space-y-3"
            >
              <h3 className="font-bold text-sm text-stone-800">{t.addNewMenu}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  placeholder={t.menuNamePlaceholder}
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  required
                />
                <input
                  type="number"
                  placeholder={t.pricePlaceholder}
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  required
                />
                <select
                  value={newItemCat}
                  onChange={(e) => setNewItemCat(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getCategoryName(c, lang)}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="bg-[#EA580C] text-white font-bold py-2 px-4 rounded-xl text-sm flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> {t.addMenuBtn}
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs text-stone-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newItemIsNoodle}
                  onChange={(e) => setNewItemIsNoodle(e.target.checked)}
                />
                <span>{t.isNoodleCheck}</span>
              </label>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-white p-3 rounded-2xl border border-stone-200 flex items-center gap-3"
                >
                  <img
                    src={item.image_url}
                    alt={item.name_th}
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm truncate">{getItemName(item, lang)}</p>
                    <p className="text-xs text-[#EA580C] font-bold">฿{item.price}</p>
                  </div>
                  <button
                    onClick={() => toggleItem(item.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                      item.isAvailable !== false
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-stone-200 text-stone-500'
                    }`}
                  >
                    {item.isAvailable !== false ? t.statusAvailable : t.statusSoldOut}
                  </button>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STAFF TAB */}
        {tab === 'staff' && (
          <div className="space-y-4">
            <form
              onSubmit={handleAddStaff}
              className="bg-white p-4 rounded-2xl border border-stone-200 space-y-3"
            >
              <h3 className="font-bold text-sm text-stone-800">{t.addNewStaff}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  placeholder={t.staffNamePlaceholder}
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  required
                />
                <input
                  type="text"
                  maxLength={4}
                  placeholder={t.pinPlaceholder}
                  value={newStaffPin}
                  onChange={(e) => setNewStaffPin(e.target.value.replace(/\D/g, ''))}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  required
                />
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as 'staff' | 'manager')}
                  className="px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
                >
                  <option value="staff">{t.roleStaff}</option>
                  <option value="manager">{t.roleManager}</option>
                </select>
                <button
                  type="submit"
                  className="bg-[#EA580C] text-white font-bold py-2 px-4 rounded-xl text-sm flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> {t.addStaffBtn}
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {staffList.map((s) => (
                <div
                  key={s.id}
                  className="bg-white p-3.5 rounded-2xl border border-stone-200 flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold text-sm">{s.name}</p>
                    <p className="text-xs text-stone-500">
                      PIN: <span className="font-mono font-bold">{s.pin}</span> •{' '}
                      {s.role === 'manager' ? t.roleManager : t.roleStaff}
                    </p>
                  </div>
                  <button
                    onClick={() => deleteStaff(s.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-xl cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* QR CODES TAB */}
        {tab === 'qr' && (
          <div className="space-y-3">
            <div className="bg-white p-3.5 rounded-2xl border border-stone-200 flex flex-col sm:flex-row sm:items-center gap-2 print:hidden">
              <label className="text-xs font-bold text-stone-700 shrink-0">
                {t.qrBaseLabel}
              </label>
              <input
                type="text"
                value={qrBaseUrl}
                onChange={(e) => setQrBaseUrl(e.target.value)}
                placeholder="http://192.168.1.42:3000"
                className="flex-1 px-3 py-1.5 rounded-xl border border-stone-200 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => window.print()}
                className="bg-[#7C2D12] hover:bg-[#5C1F0C] text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Printer className="w-4 h-4" /> {t.printAllQr}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:grid-cols-3 print:gap-4">
              {Object.entries(qrMap).map(([key, url]) => (
                <div
                  key={key}
                  className="bg-white p-3 rounded-2xl border border-stone-200 text-center space-y-2 break-inside-avoid"
                >
                  <p className="text-[11px] text-stone-500 font-medium truncate">
                    {shop.name || t.shopSubtitle}
                  </p>
                  <p className="font-bold text-base text-[#7C2D12]">
                    {key === 'takeaway' ? `🛍️ ${t.takeaway}` : formatTableLabel(key, lang)}
                  </p>
                  <img src={url} alt={`QR ${key}`} className="w-36 h-36 mx-auto" />
                  <p className="text-[11px] text-stone-500">{t.scanToOrder}</p>
                  <a
                    href={url}
                    download={`table-${key}-qr.png`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#EA580C] hover:underline print:hidden"
                  >
                    <Download className="w-3.5 h-3.5" /> {t.saveImage}
                  </a>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SHOP SETTINGS TAB */}
        {tab === 'shop' && (
          <div className="space-y-4 max-w-lg">
            <form
              onSubmit={saveShopSettings}
              className="bg-white p-4 rounded-2xl border border-stone-200 space-y-3"
            >
              <h3 className="font-bold text-base text-stone-800">{t.shopSettingsTitle}</h3>
              <div>
                <label className="text-xs font-semibold text-stone-600">{t.shopNameLabel}</label>
                <input
                  type="text"
                  value={shop.name}
                  onChange={(e) => setShop({ ...shop, name: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-600">{t.promptPayIdLabel}</label>
                <input
                  type="text"
                  value={shop.promptPayId}
                  onChange={(e) => setShop({ ...shop, promptPayId: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-600">{t.promptPayNameLabel}</label>
                <input
                  type="text"
                  value={shop.promptPayName}
                  onChange={(e) => setShop({ ...shop, promptPayName: e.target.value })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-stone-600">{t.totalTablesLabel}</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={shop.totalTables}
                  onChange={(e) => setShop({ ...shop, totalTables: Number(e.target.value) || 15 })}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#7C2D12] text-white font-bold py-3 rounded-xl text-sm cursor-pointer"
              >
                {t.saveSettings}
              </button>
            </form>

            {/* MacroDroid Auto-Pay Setup Card */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 space-y-3">
              <h3 className="font-bold text-base text-stone-800">
                ⚡ รับแจ้งเตือนเงินเข้าอัตโนมัติ (MacroDroid Android)
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                ไม่ต้องเปิดคอมทิ้งไว้! ใช้มือถือ Android ที่รับแจ้งเตือนเงินเข้าจาก LINE / แอปธนาคาร ส่งยอดเข้ามาปิดบิลและพูดแจ้งเตือนอัตโนมัติ:
              </p>
              <ol className="text-xs text-stone-700 space-y-1 list-decimal list-inside bg-orange-50 p-3 rounded-xl border border-orange-100">
                <li>ติดตั้งแอป <b>MacroDroid</b> จาก Google Play Store (ฟรี)</li>
                <li>กดปุ่ม <b>ดาวน์โหลดไฟล์ตั้งค่า (.macro)</b> ด้านล่าง แล้วเปิดไฟล์ด้วย MacroDroid</li>
                <li>กดอนุญาตสิทธิ์ <b>Notification Access</b> และตั้งแบตเตอรี่เป็น <b>ไม่จำกัด</b></li>
              </ol>
              <div className="bg-stone-50 p-2.5 rounded-xl border border-stone-200">
                <p className="text-[11px] text-stone-500 mb-1">Webhook URL (สำหรับตั้งค่าเอง):</p>
                <code className="text-[11px] font-mono text-[#7C2D12] break-all">
                  {typeof window !== 'undefined'
                    ? `${window.location.origin}/api/payment-webhook`
                    : '/api/payment-webhook'}
                </code>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href="/api/macrodroid"
                  download="NoodlePOS_AutoPay.macro"
                  className="bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" /> ดาวน์โหลดไฟล์ .macro
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    const amt = prompt('ใส่ยอดเงินทดสอบ (บาท):', '45');
                    if (!amt) return;
                    const res = await fetch('/api/payment-webhook', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ title: 'LINE', text: `เงินเข้า ${amt} บาท` }),
                    });
                    const data = await res.json();
                    showToast(data.message || 'ส่งทดสอบแล้ว');
                  }}
                  className="bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold py-2.5 px-3 rounded-xl text-xs cursor-pointer"
                >
                  🔔 ทดสอบยิงยอดโอนเข้า
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function ManagePage() {
  return (
    <PinGate>
      {(staff, logout) => <ManageDashboard staff={staff} onLogout={logout} />}
    </PinGate>
  );
}
