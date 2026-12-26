'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import {
  ShoppingBag,
  Receipt,
  Trash2,
  CheckCircle2,
  Store,
  UserCheck,
  X,
  Plus,
  Download,
  Copy,
} from 'lucide-react';
import { Category, MenuItem, Order, OrderItem, ShopInfo } from '@/lib/types';
import { buildPromptPayPayload } from '@/lib/promptpay';
import NoodleCustomizeModal from '@/components/NoodleCustomizeModal';
import {
  useCustomerLang,
  UI_TEXT,
  getItemName,
  getCategoryName,
  translateOption,
  formatTableLabel,
} from '@/lib/i18n';

export default function HomePage() {
  const [lang, setLang] = useCustomerLang();
  const t = UI_TEXT[lang];
  const [tableParam, setTableParam] = useState<string>('');

  const [shop, setShop] = useState<ShopInfo | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const [tableId, setTableId] = useState<string>(tableParam || '');
  const [sessionId, setSessionId] = useState<string>('');
  const [cart, setCart] = useState<OrderItem[]>([]);

  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [showBill, setShowBill] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string>('');

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/pos', { cache: 'no-store' });
      const data = await res.json();
      setShop(data.shop);
      setCategories(data.categories || []);
      setItems(data.items || []);
      setActiveOrders(data.activeOrders || []);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const init = setTimeout(() => { void fetchData(); }, 0);
    const timer = setInterval(() => { void fetchData(); }, 8000);
    return () => {
      clearTimeout(init);
      clearInterval(timer);
    };
  }, [fetchData]);

  useEffect(() => {
    const t = setTimeout(() => {
      const p = new URLSearchParams(window.location.search).get('table') || '';
      if (p) {
        setTableParam(p);
        setTableId(p);
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      let sid = localStorage.getItem('noodle_pos_session');
      if (!sid) {
        sid = `cust-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem('noodle_pos_session', sid);
      }
      setSessionId(sid);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const tableOrders = activeOrders.filter(
    (o) =>
      (tableId && String(o.table) === String(tableId)) ||
      (!tableId && o.session_id === sessionId && (o.status === 'pending' || o.status === 'served'))
  );

  const billTotal = tableOrders.reduce((sum, o) => sum + (o.total || 0), 0);

  useEffect(() => {
    if (showBill && billTotal > 0 && shop?.promptPayId) {
      const payload = buildPromptPayPayload(shop.promptPayId, billTotal);
      QRCode.toDataURL(payload, { width: 260, margin: 2 })
        .then(setQrDataUrl)
        .catch(() => setQrDataUrl(''));
    }
  }, [showBill, billTotal, shop?.promptPayId]);

  const showToastMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleSaveQr = async () => {
    if (!shop?.promptPayId) return;
    const downloadUrl = `/api/qr-image?id=${encodeURIComponent(shop.promptPayId)}&amount=${billTotal}`;

    if (qrDataUrl && typeof navigator !== 'undefined' && navigator.canShare) {
      try {
        const res = await fetch(qrDataUrl);
        const blob = await res.blob();
        const file = new File([blob], `promptpay-bill-${billTotal}.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `PromptPay QR ฿${billTotal}`,
          });
          return;
        }
      } catch {
        // Fall through to direct server PNG download
      }
    }

    window.location.href = downloadUrl;
  };

  const handleAddToCart = (orderItem: OrderItem) => {
    setCart((prev) => [...prev, orderItem]);
    setCustomizingItem(null);
    showToastMsg(
      lang === 'en'
        ? `Added ${getItemName(orderItem, lang)} to cart`
        : `เพิ่ม ${orderItem.name_th} ลงตะกร้าแล้ว`
    );
  };

  const handleSendOrder = async () => {
    const targetTable = tableId || 'กลับบ้าน';
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const total = cart.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table: targetTable,
          source: 'customer',
          session_id: sessionId,
          items: cart,
          total,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCart([]);
        setShowCart(false);
        if (data.table) setTableId(data.table);
        await fetchData();
        showToastMsg(
          lang === 'en'
            ? `Order Queue #${data.queue_number} sent to kitchen!`
            : `ส่งออเดอร์คิว #${data.queue_number} เข้าครัวแล้ว!`
        );
      } else {
        showToastMsg(data.message || 'ส่งออเดอร์ไม่สำเร็จ');
      }
    } catch {
      showToastMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredItems = items.filter(
    (i) => i.isAvailable !== false && (selectedCategory === 'all' || i.category_id === selectedCategory)
  );
  const cartTotal = cart.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-28">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-[#7C2D12] text-white shadow-md">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-2xl">🍜</span>
            <div className="min-w-0">
              <h1 className="font-bold text-base truncate">
                {lang === 'en'
                  ? shop?.englishName || 'Vintage Boat Noodle'
                  : shop?.name || 'ร้านก๋วยเตี๋ยวเรือบ้านโบราณ'}
              </h1>
              <p className="text-xs text-orange-200">
                {tableId
                  ? tableId.startsWith('กลับบ้าน')
                    ? `🛍️ ${formatTableLabel(tableId, lang)}`
                    : `🍽️ ${formatTableLabel(tableId, lang)}`
                  : t.orderOrSelectTable}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setLang(lang === 'th' ? 'en' : 'th')}
              className="bg-white/15 hover:bg-white/25 px-2.5 py-1.5 rounded-full text-xs font-bold cursor-pointer"
              title="Switch Language"
            >
              {lang === 'th' ? '🇹🇭 TH' : '🇬🇧 EN'}
            </button>
            <button
              onClick={() => setShowBill(true)}
              className="flex items-center gap-1 bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>{t.bill} ({tableOrders.length})</span>
            </button>
            <Link
              href="/pos"
              className="flex items-center gap-1 bg-amber-500 hover:bg-amber-600 text-stone-950 px-3 py-1.5 rounded-full text-xs font-bold"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>POS</span>
            </Link>
          </div>
        </div>

        {/* Table Quick Selector if not locked by QR */}
        {!tableParam && (
          <div className="max-w-3xl mx-auto px-4 pb-2.5 flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] text-orange-200 shrink-0">{t.chooseTable}</span>
            <button
              onClick={() => setTableId('กลับบ้าน')}
              className={`px-2.5 py-1 rounded-full text-xs font-medium shrink-0 cursor-pointer ${
                tableId === 'กลับบ้าน' || tableId.startsWith('กลับบ้าน')
                  ? 'bg-white text-[#7C2D12] font-bold'
                  : 'bg-white/15 text-white'
              }`}
            >
              🛍️ {t.takeaway}
            </button>
            {Array.from({ length: shop?.totalTables || 15 }, (_, idx) => String(idx + 1)).map((tb) => (
              <button
                key={tb}
                onClick={() => setTableId(tb)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium shrink-0 cursor-pointer ${
                  tableId === tb ? 'bg-white text-[#7C2D12] font-bold' : 'bg-white/15 text-white'
                }`}
              >
                {formatTableLabel(tb, lang)}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-stone-900 text-white px-4 py-2.5 rounded-full shadow-xl text-sm font-medium flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Categories */}
      <div className="max-w-3xl mx-auto px-4 pt-4">
        <div className="flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded-2xl text-sm font-semibold shrink-0 transition cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#EA580C] text-white shadow-sm'
                : 'bg-white text-stone-700 border border-stone-200'
            }`}
          >
            {t.all}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-4 py-2 rounded-2xl text-sm font-semibold shrink-0 transition cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-[#EA580C] text-white shadow-sm'
                  : 'bg-white text-stone-700 border border-stone-200'
              }`}
            >
              {getCategoryName(cat, lang)}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Grid */}
      <main className="max-w-3xl mx-auto px-4 pt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
        {filteredItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCustomizingItem(item)}
            className="bg-white rounded-2xl overflow-hidden border border-stone-200/80 shadow-xs hover:shadow-md transition text-left flex flex-col cursor-pointer active:scale-[0.98]"
          >
            <div className="relative aspect-[4/3] w-full bg-stone-100 overflow-hidden">
              <img
                src={item.image_url}
                alt={item.name_th}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-2 right-2 bg-white/95 text-[#EA580C] font-bold text-xs px-2.5 py-1 rounded-full shadow-sm">
                ฿{item.price}
              </span>
            </div>
            <div className="p-3 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-sm text-stone-900 line-clamp-1">{getItemName(item, lang)}</h3>
                <p className="text-[11px] text-stone-500 line-clamp-1">{lang === 'en' ? item.name_th : item.name_en}</p>
              </div>
              <div className="mt-2 flex items-center justify-end text-xs font-semibold text-[#7C2D12]">
                <span className="inline-flex items-center gap-1 bg-orange-50 px-2.5 py-1 rounded-lg">
                  <Plus className="w-3.5 h-3.5" /> {t.orderBtn}
                </span>
              </div>
            </div>
          </button>
        ))}
      </main>

      {/* Floating Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40 max-w-3xl mx-auto">
          <button
            onClick={() => setShowCart(true)}
            className="w-full bg-[#EA580C] hover:bg-[#C2410C] text-white rounded-2xl p-4 shadow-xl flex items-center justify-between cursor-pointer transition"
          >
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-xl">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="font-bold text-sm">{t.viewCart} ({cartCount} {t.itemsUnit})</p>
                <p className="text-xs text-orange-100">
                  {tableId ? formatTableLabel(tableId, lang) : t.takeaway}
                </p>
              </div>
            </div>
            <span className="text-lg font-bold">฿{cartTotal}</span>
          </button>
        </div>
      )}

      {/* Customize Modal */}
      {customizingItem && (
        <NoodleCustomizeModal
          item={customizingItem}
          lang={lang}
          onClose={() => setCustomizingItem(null)}
          onConfirm={handleAddToCart}
        />
      )}

      {/* Cart Drawer */}
      {showCart && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-stone-100 flex items-center justify-between">
              <h3 className="font-bold text-lg">{t.cartTitle}</h3>
              <button
                onClick={() => setShowCart(false)}
                className="p-2 rounded-full bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 space-y-3">
              {cart.map((c, idx) => (
                <div
                  key={idx}
                  className="flex items-start justify-between gap-3 bg-stone-50 p-3 rounded-2xl border border-stone-100"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm">
                      {getItemName(c, lang)} <span className="text-[#EA580C]">x{c.qty}</span>
                    </p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {c.options.map((o) => translateOption(o, lang)).join(' • ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold text-sm">฿{c.unitPrice * c.qty}</span>
                    <button
                      onClick={() => setCart((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-stone-100 bg-stone-50 space-y-3">
              <div className="flex justify-between font-bold text-base">
                <span>{t.totalAmount}</span>
                <span className="text-[#EA580C]">฿{cartTotal}</span>
              </div>
              <button
                onClick={handleSendOrder}
                disabled={submitting}
                className="w-full bg-[#7C2D12] hover:bg-[#5C1F0C] text-white font-bold py-3.5 rounded-2xl shadow-md transition cursor-pointer disabled:opacity-60"
              >
                {submitting ? t.sending : t.confirmOrder}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* My Bill Modal */}
      {showBill && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-stone-100 flex items-center justify-between">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Store className="w-5 h-5 text-[#EA580C]" />
                {t.myBill} {tableId ? `(${formatTableLabel(tableId, lang)})` : ''}
              </h3>
              <button
                onClick={() => setShowBill(false)}
                className="p-2 rounded-full bg-stone-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 space-y-4">
              {tableOrders.length === 0 ? (
                <p className="text-center text-stone-400 py-8 text-sm">{t.noOrders}</p>
              ) : (
                <>
                  {tableOrders.map((order) => (
                    <div key={order.id} className="bg-stone-50 rounded-2xl p-3 border border-stone-100">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span className="font-bold text-[#7C2D12]">
                          {t.queue} #{order.queue_number}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-medium ${
                            order.status === 'served'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {order.status === 'served' ? t.served : t.cooking}
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {order.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between text-sm">
                            <div>
                              <span>
                                {getItemName(it, lang)} x{it.qty}
                              </span>
                              <p className="text-[11px] text-stone-500">
                                {it.options.map((o) => translateOption(o, lang)).join(' • ')}
                              </p>
                            </div>
                            <span className="font-semibold">฿{it.unitPrice * it.qty}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  {qrDataUrl && (
                    <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 text-center space-y-2.5">
                      <p className="text-xs font-bold text-[#7C2D12]">
                        {t.scanPromptPay}
                      </p>
                      <img
                        src={qrDataUrl}
                        alt="PromptPay QR"
                        className="w-48 h-48 mx-auto rounded-xl bg-white p-2 shadow-xs"
                      />
                      <div>
                        <p className="text-xs text-stone-600">{shop?.promptPayName}</p>
                        <p className="text-lg font-bold text-[#EA580C]">฿{billTotal}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleSaveQr}
                          className="bg-[#7C2D12] hover:bg-[#5C1F0C] text-white text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> {t.saveQr}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (shop?.promptPayId) {
                              navigator.clipboard?.writeText(shop.promptPayId).catch(() => {});
                              showToastMsg(`PromptPay: ${shop.promptPayId}`);
                            }
                          }}
                          className="bg-white border border-orange-200 hover:bg-orange-100 text-[#7C2D12] text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" /> {t.copyPromptPay}
                        </button>
                      </div>
                      <p className="text-[11px] text-stone-500">{t.saveQrHint}</p>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="p-4 border-t border-stone-100 bg-stone-50 flex items-center justify-between">
              <span className="font-bold text-stone-700">{t.grandTotal}</span>
              <span className="text-xl font-bold text-[#EA580C]">฿{billTotal}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
