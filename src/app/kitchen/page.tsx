'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Check, Volume2, VolumeX, Clock, CheckCircle2, Trash2 } from 'lucide-react';
import PinGate from '@/components/PinGate';
import MobileNav from '@/components/MobileNav';
import { Order, StaffMember } from '@/lib/types';
import { alertNewOrder, speakThaiLoud, syncAppBadge, unlockAudio } from '@/lib/sound-alert';
import {
  useStaffLang,
  UI_TEXT,
  getItemName,
  translateOption,
  formatTableLabel,
} from '@/lib/i18n';

function KitchenBoard({ staff, onLogout }: { staff: StaffMember; onLogout: () => void }) {
  const [lang] = useStaffLang();
  const t = UI_TEXT[lang];
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<'pending' | 'served'>('pending');
  const [soundOn, setSoundOn] = useState(true);
  const prevPendingIds = useRef<Set<string>>(new Set());
  const firstLoad = useRef(true);

  const speakThai = useCallback(
    (text: string) => {
      if (!soundOn) return;
      speakThaiLoud(text);
    },
    [soundOn]
  );

  const fetchOrders = useCallback(async () => {
    try {
      const res = await fetch('/api/orders', { cache: 'no-store' });
      const data = await res.json();
      const list: Order[] = data.orders || [];
      setOrders(list);

      const currentPending = list.filter((o) => o.status === 'pending');
      syncAppBadge(currentPending.length);
      if (!firstLoad.current && soundOn) {
        const newOrders = currentPending.filter((o) => !prevPendingIds.current.has(o.id));
        if (newOrders.length > 0) {
          const latest = newOrders[newOrders.length - 1];
          const tableLabel = String(latest.table).startsWith('กลับบ้าน')
            ? latest.table
            : `โต๊ะ ${latest.table}`;
          alertNewOrder(latest.queue_number, tableLabel);
        }
      }
      prevPendingIds.current = new Set(currentPending.map((o) => o.id));
      firstLoad.current = false;
    } catch {
      // ignore
    }
  }, [soundOn]);

  useEffect(() => {
    const init = setTimeout(() => { void fetchOrders(); }, 0);
    const timer = setInterval(() => { void fetchOrders(); }, 2000);
    return () => {
      clearTimeout(init);
      clearInterval(timer);
    };
  }, [fetchOrders]);

  const markStatus = async (order: Order, status: 'served' | 'pending') => {
    await fetch(`/api/orders/${order.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (status === 'served') {
      const tableLabel = String(order.table).startsWith('กลับบ้าน')
        ? order.table
        : `โต๊ะ ${order.table}`;
      speakThai(`คิวที่ ${order.queue_number} ${tableLabel} เสร็จแล้วค่ะ`);
    }
    fetchOrders();
  };

  const deleteOrder = async (id: string) => {
    if (!confirm(t.confirmDeleteOrder)) return;
    await fetch(`/api/orders/${id}`, { method: 'DELETE' });
    fetchOrders();
  };

  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const servedOrders = orders.filter((o) => o.status === 'served').reverse();
  const displayList = tab === 'pending' ? pendingOrders : servedOrders;

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-24">
      <MobileNav staffName={staff.name} onLogout={onLogout} />

      <main className="max-w-5xl mx-auto p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-2">
            <button
              onClick={() => setTab('pending')}
              className={`px-4 py-2 rounded-2xl text-sm font-bold flex items-center gap-1.5 cursor-pointer transition ${
                tab === 'pending'
                  ? 'bg-[#EA580C] text-white shadow-sm'
                  : 'bg-white text-stone-700 border border-stone-200'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{t.pendingTab} ({pendingOrders.length})</span>
            </button>
            <button
              onClick={() => setTab('served')}
              className={`px-4 py-2 rounded-2xl text-sm font-bold flex items-center gap-1.5 cursor-pointer transition ${
                tab === 'served'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-stone-700 border border-stone-200'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.servedTab} ({servedOrders.length})</span>
            </button>
          </div>

          <button
            onClick={() => {
              unlockAudio();
              setSoundOn((s) => !s);
            }}
            className={`px-3 py-2 rounded-2xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
              soundOn
                ? 'bg-orange-50 border-orange-200 text-[#7C2D12]'
                : 'bg-stone-100 border-stone-200 text-stone-500'
            }`}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{soundOn ? t.voiceOn : t.voiceOff}</span>
          </button>
        </div>

        {displayList.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 text-stone-400">
            {tab === 'pending' ? t.noPendingOrders : t.noServedOrders}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {displayList.map((order) => {
              const voiceTableLabel = String(order.table).startsWith('กลับบ้าน')
                ? order.table
                : `โต๊ะ ${order.table}`;
              const displayTableLabel = formatTableLabel(String(order.table), lang);
              return (
                <div
                  key={order.id}
                  className={`bg-white rounded-2xl border-2 p-4 shadow-xs flex flex-col justify-between ${
                    order.status === 'pending' ? 'border-[#EA580C]' : 'border-emerald-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-stone-100">
                      <div className="flex items-center gap-2">
                        <span className="bg-[#7C2D12] text-white text-sm font-bold px-2.5 py-1 rounded-xl">
                          {t.queue} #{order.queue_number}
                        </span>
                        <span className="font-bold text-base text-stone-900">{displayTableLabel}</span>
                      </div>
                      <span className="text-xs text-stone-400">{order.timestamp}</span>
                    </div>

                    <div className="space-y-2.5">
                      {order.items.map((it, idx) => (
                        <div key={idx} className="bg-stone-50 p-2.5 rounded-xl">
                          <div className="flex justify-between font-bold text-sm text-stone-900">
                            <span>{getItemName(it, lang)}</span>
                            <span className="text-[#EA580C]">x{it.qty}</span>
                          </div>
                          {it.options.length > 0 && (
                            <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                              {it.options.map((op) => translateOption(op, lang)).join(' • ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-stone-100 flex items-center gap-2">
                    {order.status === 'pending' ? (
                      <>
                        <button
                          onClick={() => markStatus(order, 'served')}
                          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-4 h-4" /> {t.markServed}
                        </button>
                        <button
                          onClick={() => deleteOrder(order.id)}
                          className="p-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() =>
                            speakThai(`คิวที่ ${order.queue_number} ${voiceTableLabel} เสร็จแล้วค่ะ`)
                          }
                          className="flex-1 bg-orange-50 hover:bg-orange-100 text-[#7C2D12] font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" /> {t.recallQueue}
                        </button>
                        <button
                          onClick={() => markStatus(order, 'pending')}
                          className="px-3 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-xl text-xs font-medium cursor-pointer"
                        >
                          {t.undo}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export default function KitchenPage() {
  return (
    <PinGate>
      {(staff, logout) => <KitchenBoard staff={staff} onLogout={logout} />}
    </PinGate>
  );
}
