'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import QRCode from 'qrcode';
import {
  Bell,
  Plus,
  Receipt,
  ArrowRightLeft,
  Banknote,
  QrCode,
  ShoppingBag,
  X,
  CheckCircle2,
  Trash2,
  Volume2,
} from 'lucide-react';
import PinGate from '@/components/PinGate';
import MobileNav from '@/components/MobileNav';
import NoodleCustomizeModal from '@/components/NoodleCustomizeModal';
import { Category, MenuItem, Order, OrderItem, ShopInfo, StaffMember } from '@/lib/types';
import { buildPromptPayPayload } from '@/lib/promptpay';
import { alertNewOrder, playOrderChime, speakThaiLoud, syncAppBadge, unlockAudio } from '@/lib/sound-alert';
import {
  useStaffLang,
  UI_TEXT,
  getItemName,
  getCategoryName,
  translateOption,
  formatTableLabel,
} from '@/lib/i18n';

interface TableStatus {
  table: string;
  status: 'available' | 'occupied';
  total: number;
  pendingCount: number;
  servedCount: number;
  isCustom: boolean;
}

function PosDashboard({ staff, onLogout }: { staff: StaffMember; onLogout: () => void }) {
  const [lang] = useStaffLang();
  const t = UI_TEXT[lang];
  const [shop, setShop] = useState<ShopInfo | null>(null);
  const [tables, setTables] = useState<TableStatus[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);

  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [orderingTable, setOrderingTable] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);

  const [moveTarget, setMoveTarget] = useState<string>('');
  const [showMove, setShowMove] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [pushEnabled, setPushEnabled] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);
  const prevPendingIds = useRef<Set<string>>(new Set());
  const seenPaymentAlerts = useRef<Set<string>>(new Set());
  const firstLoad = useRef(true);

  const fetchPos = useCallback(async () => {
    try {
      const res = await fetch('/api/pos', { cache: 'no-store' });
      const data = await res.json();
      setShop(data.shop);
      setTables(data.tables || []);
      setCategories(data.categories || []);
      setItems(data.items || []);
      const orders: Order[] = data.activeOrders || [];
      setActiveOrders(orders);

      const pending = orders.filter((o) => o.status === 'pending');
      syncAppBadge(pending.length);

      if (!firstLoad.current && soundEnabled) {
        const newOrders = pending.filter((o) => !prevPendingIds.current.has(o.id));
        if (newOrders.length > 0) {
          const latest = newOrders[newOrders.length - 1];
          const tableLabel = String(latest.table).startsWith('กลับบ้าน')
            ? String(latest.table)
            : `โต๊ะ ${latest.table}`;
          alertNewOrder(latest.queue_number, tableLabel);
        }
      }

      const alerts: { id: string; message: string }[] = data.paymentAlerts || [];
      for (const a of alerts) {
        if (!seenPaymentAlerts.current.has(a.id)) {
          seenPaymentAlerts.current.add(a.id);
          if (!firstLoad.current) {
            setToast(a.message);
            setTimeout(() => setToast(''), 5000);
            if (soundEnabled) {
              playOrderChime();
              setTimeout(() => speakThaiLoud(a.message), 550);
            }
          }
        }
      }

      prevPendingIds.current = new Set(pending.map((o) => o.id));
      firstLoad.current = false;
    } catch {
      // ignore
    }
  }, [soundEnabled]);

  useEffect(() => {
    const init = setTimeout(() => { void fetchPos(); }, 0);
    const timer = setInterval(() => { void fetchPos(); }, 2000);
    return () => {
      clearTimeout(init);
      clearInterval(timer);
    };
  }, [fetchPos]);

  useEffect(() => {
    const checkSub = async () => {
      try {
        if ('serviceWorker' in navigator && 'PushManager' in window && Notification.permission === 'granted') {
          const reg = await navigator.serviceWorker.ready;
          const sub = await reg.pushManager.getSubscription();
          if (sub) setPushEnabled(true);
        }
      } catch {
        // ignore
      }
    };
    const t = setTimeout(() => { void checkSub(); }, 0);
    return () => clearTimeout(t);
  }, []);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  const enablePush = async () => {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
        showToastMsg('กรุณาติดตั้งแอปลงหน้าจอโฮมก่อน (Add to Home Screen)');
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        showToastMsg('กรุณาอนุญาตการแจ้งเตือนในการตั้งค่าเบราว์เซอร์');
        return;
      }
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        const keyRes = await fetch('/api/push');
        const { publicKey } = await keyRes.json();
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }
      const saveRes = await fetch('/api/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sub),
      });
      if (!saveRes.ok) throw new Error('Save failed');
      setPushEnabled(true);
      showToastMsg('เปิดรับแจ้งเตือนออเดอร์บนมือถือแล้ว!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      showToastMsg(`เปิดแจ้งเตือนไม่สำเร็จ${msg ? `: ${msg}` : ''}`);
    }
  };

  const selectedTableOrders = selectedTable
    ? activeOrders.filter(
        (o) => String(o.table) === String(selectedTable) && (o.status === 'pending' || o.status === 'served')
      )
    : [];
  const selectedTableTotal = selectedTableOrders.reduce((s, o) => s + (o.total || 0), 0);

  useEffect(() => {
    if (selectedTable && selectedTableTotal > 0 && shop?.promptPayId) {
      const payload = buildPromptPayPayload(shop.promptPayId, selectedTableTotal);
      QRCode.toDataURL(payload, { width: 220, margin: 2 })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(''));
    }
  }, [selectedTable, selectedTableTotal, shop?.promptPayId]);

  const handleCheckout = async (paymentMethod: 'cash' | 'promptpay') => {
    if (!selectedTable || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'checkout',
          table: selectedTable,
          paymentMethod,
          staffName: staff.name,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToastMsg(`เช็คบิลโต๊ะ ${selectedTable} (฿${selectedTableTotal}) เรียบร้อย!`);
        setSelectedTable(null);
        await fetchPos();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleMoveTable = async () => {
    if (!selectedTable || !moveTarget || busy) return;
    setBusy(true);
    try {
      const res = await fetch('/api/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'move',
          fromTable: selectedTable,
          toTable: moveTarget,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToastMsg(`ย้ายโต๊ะ ${selectedTable} → โต๊ะ ${moveTarget} สำเร็จ`);
        setShowMove(false);
        setSelectedTable(null);
        setMoveTarget('');
        await fetchPos();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitStaffOrder = async () => {
    if (!orderingTable || cart.length === 0 || busy) return;
    setBusy(true);
    try {
      const total = cart.reduce((s, i) => s + i.unitPrice * i.qty, 0);
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: orderingTable,
          source: 'staff',
          staffName: staff.name,
          items: cart,
          total,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToastMsg(`ส่งออเดอร์คิว #${data.queue_number} เข้าครัวแล้ว!`);
        setCart([]);
        setOrderingTable(null);
        await fetchPos();
      }
    } finally {
      setBusy(false);
    }
  };

  const occupiedCount = tables.filter((t) => t.status === 'occupied').length;
  const totalRunningAmount = tables.reduce((s, t) => s + t.total, 0);

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-24">
      <MobileNav staffName={staff.name} onLogout={onLogout} />

      {toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-stone-900 text-white px-4 py-2.5 rounded-full shadow-xl text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <main className="max-w-6xl mx-auto p-4 space-y-4">
        {/* Top Summary & Quick Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-3.5 rounded-2xl border border-stone-200/80 shadow-xs">
            <p className="text-xs text-stone-500">{t.openTables}</p>
            <p className="text-xl font-bold text-[#7C2D12] mt-0.5">{occupiedCount} {t.tableUnit}</p>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-stone-200/80 shadow-xs">
            <p className="text-xs text-stone-500">{t.unpaidTotal}</p>
            <p className="text-xl font-bold text-[#EA580C] mt-0.5">฿{totalRunningAmount.toLocaleString()}</p>
          </div>
          <button
            onClick={() => {
              setCart([]);
              setOrderingTable('กลับบ้าน');
            }}
            className="bg-[#EA580C] hover:bg-[#C2410C] text-white p-3.5 rounded-2xl shadow-sm flex items-center justify-center gap-2 font-bold text-sm cursor-pointer transition"
          >
            <ShoppingBag className="w-5 h-5" />
            <span>{t.orderTakeaway}</span>
          </button>
          <button
            onClick={() => {
              unlockAudio();
              playOrderChime();
              speakThaiLoud('ทดสอบเสียงแจ้งเตือนออเดอร์');
              if (!pushEnabled) void enablePush();
              else setSoundEnabled((s) => !s);
            }}
            className={`p-3.5 rounded-2xl border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition ${
              pushEnabled
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-white border-stone-200 text-stone-700 hover:bg-orange-50'
            }`}
          >
            {pushEnabled ? <Volume2 className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
            <span>
              {pushEnabled
                ? soundEnabled
                  ? t.alertsAndSoundOn
                  : t.soundMuted
                : t.enableAlerts}
            </span>
          </button>
        </div>

        {/* Tables Grid */}
        <div>
          <h2 className="font-bold text-base text-stone-800 mb-3">{t.tableLayout}</h2>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {tables.map((tb) => {
              const occupied = tb.status === 'occupied';
              return (
                <button
                  key={tb.table}
                  onClick={() => setSelectedTable(tb.table)}
                  className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer active:scale-[0.97] ${
                    occupied
                      ? 'bg-orange-50 border-[#EA580C] shadow-sm'
                      : 'bg-white border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-stone-900">
                      {formatTableLabel(tb.table, lang)}
                    </span>
                    {tb.pendingCount > 0 && (
                      <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                        {tb.pendingCount}
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-xs mt-2 font-bold ${
                      occupied ? 'text-[#EA580C]' : 'text-emerald-600'
                    }`}
                  >
                    {occupied ? `฿${tb.total.toLocaleString()}` : t.available}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* Table Detail & Checkout Modal */}
      {selectedTable && !orderingTable && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-lg">
                  {formatTableLabel(selectedTable, lang)}
                </h3>
                <p className="text-xs text-stone-500">
                  {selectedTableOrders.length} {t.ordersCount} • {t.totalLabel} ฿{selectedTableTotal}
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedTable(null);
                  setShowMove(false);
                }}
                className="p-2 rounded-full bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setCart([]);
                    setOrderingTable(selectedTable);
                  }}
                  className="bg-[#EA580C] hover:bg-[#C2410C] text-white py-2.5 px-3 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> {t.addOrder}
                </button>
                {selectedTableOrders.length > 0 && (
                  <button
                    onClick={() => setShowMove(!showMove)}
                    className="bg-stone-100 hover:bg-stone-200 text-stone-800 py-2.5 px-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowRightLeft className="w-4 h-4" /> {t.moveTable}
                  </button>
                )}
              </div>

              {showMove && (
                <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200 flex items-center gap-2">
                  <select
                    value={moveTarget}
                    onChange={(e) => setMoveTarget(e.target.value)}
                    className="flex-1 bg-white border border-stone-300 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="">{t.selectTargetTable}</option>
                    {Array.from({ length: shop?.totalTables || 15 }, (_, i) => String(i + 1))
                      .filter((tb) => tb !== selectedTable)
                      .map((tb) => (
                        <option key={tb} value={tb}>
                          {formatTableLabel(tb, lang)}
                        </option>
                      ))}
                  </select>
                  <button
                    onClick={handleMoveTable}
                    disabled={!moveTarget || busy}
                    className="bg-[#7C2D12] text-white px-4 py-2 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-50"
                  >
                    {t.moveBtn}
                  </button>
                </div>
              )}

              {selectedTableOrders.length === 0 ? (
                <p className="text-center text-stone-400 py-6 text-sm">{t.noOrdersOnTable}</p>
              ) : (
                <>
                  {selectedTableOrders.map((o) => (
                    <div key={o.id} className="bg-stone-50 p-3 rounded-2xl border border-stone-100">
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="font-bold text-[#7C2D12]">
                          {t.queue} #{o.queue_number} ({o.timestamp})
                        </span>
                        <span
                          className={`font-medium ${
                            o.status === 'served' ? 'text-emerald-600' : 'text-amber-600'
                          }`}
                        >
                          {o.status === 'served' ? t.served : t.cooking}
                        </span>
                      </div>
                      {o.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between text-sm py-0.5">
                          <div>
                            <span>
                              {getItemName(it, lang)} x{it.qty}
                            </span>
                            <p className="text-[11px] text-stone-500">
                              {it.options.map((op) => translateOption(op, lang)).join(' • ')}
                            </p>
                          </div>
                          <span className="font-semibold">฿{it.unitPrice * it.qty}</span>
                        </div>
                      ))}
                    </div>
                  ))}

                  {qrDataUrl && selectedTableTotal > 0 && (
                    <div className="bg-orange-50 border border-orange-200 rounded-2xl p-3 text-center">
                      <p className="text-xs font-bold text-[#7C2D12] mb-1">QR PromptPay (฿{selectedTableTotal})</p>
                      <img src={qrDataUrl} alt="PromptPay" className="w-40 h-40 mx-auto rounded-xl bg-white p-1.5" />
                    </div>
                  )}
                </>
              )}
            </div>

            {selectedTableOrders.length > 0 && (
              <div className="p-4 border-t border-stone-100 bg-stone-50 grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => handleCheckout('cash')}
                  disabled={busy}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Banknote className="w-4 h-4" /> {t.payCash} (฿{selectedTableTotal})
                </button>
                <button
                  onClick={() => handleCheckout('promptpay')}
                  disabled={busy}
                  className="bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <QrCode className="w-4 h-4" /> {t.payPromptPay} (฿{selectedTableTotal})
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Staff Quick Order Modal */}
      {orderingTable && (
        <div className="fixed inset-0 z-50 bg-[#FAF8F5] flex flex-col">
          <header className="bg-[#7C2D12] text-white px-4 h-14 flex items-center justify-between shrink-0">
            <h3 className="font-bold">
              {t.orderingFor} {formatTableLabel(orderingTable, lang)}
            </h3>
            <button
              onClick={() => {
                setOrderingTable(null);
                setCart([]);
              }}
              className="p-2 rounded-full bg-white/15 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </header>

          <div className="p-3 flex gap-2 overflow-x-auto bg-white border-b border-stone-200 shrink-0">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                selectedCategory === 'all' ? 'bg-[#EA580C] text-white' : 'bg-stone-100 text-stone-700'
              }`}
            >
              {t.all}
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 cursor-pointer ${
                  selectedCategory === c.id ? 'bg-[#EA580C] text-white' : 'bg-stone-100 text-stone-700'
                }`}
              >
                {getCategoryName(c, lang)}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5 content-start">
            {items
              .filter((i) => i.isAvailable !== false && (selectedCategory === 'all' || i.category_id === selectedCategory))
              .map((item) => (
                <button
                  key={item.id}
                  onClick={() => setCustomizingItem(item)}
                  className="bg-white rounded-2xl overflow-hidden border border-stone-200 text-left flex flex-col cursor-pointer active:scale-[0.98]"
                >
                  <img src={item.image_url} alt={item.name_th} className="w-full aspect-[4/3] object-cover" />
                  <div className="p-2.5">
                    <p className="font-bold text-xs line-clamp-1">{getItemName(item, lang)}</p>
                    <p className="text-xs font-bold text-[#EA580C] mt-0.5">฿{item.price}</p>
                  </div>
                </button>
              ))}
          </div>

          {cart.length > 0 && (
            <div className="bg-white border-t border-stone-200 p-3 space-y-2 shrink-0">
              <div className="max-h-32 overflow-y-auto space-y-1">
                {cart.map((c, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs bg-stone-50 px-2.5 py-1.5 rounded-lg">
                    <span className="truncate flex-1">
                      <b>{getItemName(c, lang)}</b> x{c.qty} ({c.options.map((op) => translateOption(op, lang)).join(', ')})
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold">฿{c.unitPrice * c.qty}</span>
                      <button
                        onClick={() => setCart((p) => p.filter((_, i) => i !== idx))}
                        className="text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={handleSubmitStaffOrder}
                disabled={busy}
                className="w-full bg-[#7C2D12] text-white font-bold py-3 rounded-xl flex items-center justify-between px-4 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Receipt className="w-4 h-4" /> {t.sendOrder} ({cart.length})
                </span>
                <span>฿{cart.reduce((s, i) => s + i.unitPrice * i.qty, 0)}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {customizingItem && (
        <NoodleCustomizeModal
          item={customizingItem}
          lang={lang}
          onClose={() => setCustomizingItem(null)}
          onConfirm={(orderItem) => {
            setCart((prev) => [...prev, orderItem]);
            setCustomizingItem(null);
          }}
        />
      )}
    </div>
  );
}

export default function PosPage() {
  return (
    <PinGate>
      {(staff, logout) => <PosDashboard staff={staff} onLogout={logout} />}
    </PinGate>
  );
}
