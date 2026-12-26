'use client';

import { useState, useEffect, useCallback } from 'react';
import { Banknote, QrCode, TrendingUp, Receipt, Calendar } from 'lucide-react';
import PinGate from '@/components/PinGate';
import MobileNav from '@/components/MobileNav';
import { SaleRecord, StaffMember } from '@/lib/types';
import { useStaffLang, UI_TEXT, getItemName, formatTableLabel } from '@/lib/i18n';

interface ReportData {
  selectedDate: string;
  selectedMonth: string;
  today: { revenue: number; bills: number; cash: number; promptPay: number };
  month: { revenue: number; bills: number };
  topItems: { name_th: string; qty: number; revenue: number }[];
  dailyChart: { date: string; total: number }[];
  recentBills: SaleRecord[];
}

function ReportsBoard({ staff, onLogout }: { staff: StaffMember; onLogout: () => void }) {
  const [lang] = useStaffLang();
  const t = UI_TEXT[lang];
  const [date, setDate] = useState(() => {
    const now = new Date();
    const bkk = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    return bkk.toISOString().slice(0, 10);
  });
  const [report, setReport] = useState<ReportData | null>(null);

  const fetchReport = useCallback(async () => {
    try {
      const res = await fetch(`/api/reports?date=${date}`, { cache: 'no-store' });
      const data = await res.json();
      setReport(data);
    } catch {
      // ignore
    }
  }, [date]);

  useEffect(() => {
    const t = setTimeout(() => { void fetchReport(); }, 0);
    return () => clearTimeout(t);
  }, [fetchReport]);

  const maxDaily = Math.max(...(report?.dailyChart.map((d) => d.total) || [1]), 1);

  return (
    <div className="min-h-screen bg-[#FAF8F5] pb-24">
      <MobileNav staffName={staff.name} onLogout={onLogout} />

      <main className="max-w-5xl mx-auto p-4 space-y-4">
        <div className="flex items-center justify-between gap-2 bg-white p-3.5 rounded-2xl border border-stone-200">
          <div className="flex items-center gap-2 text-sm font-bold text-stone-800">
            <Calendar className="w-4 h-4 text-[#EA580C]" />
            <span>{t.salesSummary}</span>
          </div>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-stone-200 text-sm"
          />
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-stone-200">
            <p className="text-xs text-stone-500">{t.selectedDateRevenue}</p>
            <p className="text-2xl font-bold text-[#EA580C] mt-1">
              ฿{(report?.today.revenue || 0).toLocaleString()}
            </p>
            <p className="text-[11px] text-stone-400 mt-0.5">{report?.today.bills || 0} {t.billsUnit}</p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-stone-200">
            <p className="text-xs text-stone-500 flex items-center gap-1">
              <Banknote className="w-3.5 h-3.5 text-emerald-600" /> {t.cashLabel}
            </p>
            <p className="text-xl font-bold text-emerald-700 mt-1">
              ฿{(report?.today.cash || 0).toLocaleString()}
            </p>
          </div>
          <div className="bg-white p-4 rounded-2xl border border-stone-200">
            <p className="text-xs text-stone-500 flex items-center gap-1">
              <QrCode className="w-3.5 h-3.5 text-blue-600" /> PromptPay
            </p>
            <p className="text-xl font-bold text-blue-700 mt-1">
              ฿{(report?.today.promptPay || 0).toLocaleString()}
            </p>
          </div>
          <div className="bg-[#7C2D12] text-white p-4 rounded-2xl">
            <p className="text-xs text-orange-200 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> {t.monthRevenue}
            </p>
            <p className="text-xl font-bold mt-1">
              ฿{(report?.month.revenue || 0).toLocaleString()}
            </p>
            <p className="text-[11px] text-orange-200 mt-0.5">{report?.month.bills || 0} {t.billsUnit}</p>
          </div>
        </div>

        {/* Daily Chart */}
        {report && report.dailyChart.length > 0 && (
          <div className="bg-white p-4 rounded-2xl border border-stone-200">
            <h3 className="font-bold text-sm text-stone-800 mb-3">
              {t.dailySalesChart} ({report.selectedMonth})
            </h3>
            <div className="flex items-end gap-2 h-36 overflow-x-auto pb-1">
              {report.dailyChart.map((d) => {
                const pct = Math.max(8, Math.round((d.total / maxDaily) * 100));
                return (
                  <div key={d.date} className="flex flex-col items-center gap-1 min-w-[36px] flex-1">
                    <span className="text-[10px] font-bold text-stone-600">฿{d.total}</span>
                    <div
                      style={{ height: `${pct}%` }}
                      className="w-full max-w-[28px] bg-[#EA580C] rounded-t-lg transition-all"
                    />
                    <span className="text-[10px] text-stone-400">{d.date.slice(8)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Top Items */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200">
            <h3 className="font-bold text-sm text-stone-800 mb-3">{t.topSellingItems}</h3>
            {!report?.topItems.length ? (
              <p className="text-sm text-stone-400 py-6 text-center">{t.noSalesData}</p>
            ) : (
              <div className="space-y-2">
                {report.topItems.map((it, idx) => (
                  <div
                    key={it.name_th}
                    className="flex items-center justify-between text-sm bg-stone-50 px-3 py-2 rounded-xl"
                  >
                    <span>
                      <b className="text-[#EA580C] mr-1.5">#{idx + 1}</b>
                      {getItemName(it, lang)}
                    </span>
                    <span className="font-bold text-stone-700">
                      {it.qty} {t.bowlUnit} (฿{it.revenue.toLocaleString()})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Bills */}
          <div className="bg-white p-4 rounded-2xl border border-stone-200">
            <h3 className="font-bold text-sm text-stone-800 mb-3 flex items-center gap-1.5">
              <Receipt className="w-4 h-4 text-[#7C2D12]" /> {t.recentPaidBills}
            </h3>
            {!report?.recentBills.length ? (
              <p className="text-sm text-stone-400 py-6 text-center">{t.noBillsToday}</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {report.recentBills.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between text-xs bg-stone-50 px-3 py-2.5 rounded-xl"
                  >
                    <div>
                      <p className="font-bold text-sm text-stone-800">
                        {formatTableLabel(b.table, lang)}
                      </p>
                      <p className="text-stone-500">
                        {new Date(b.paidAt).toLocaleTimeString('th-TH', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        • {b.paymentMethod === 'promptpay' ? 'PromptPay' : t.cashLabel}
                        {b.staffName ? ` • ${b.staffName}` : ''}
                      </p>
                    </div>
                    <span className="font-bold text-sm text-emerald-700">฿{b.total}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <PinGate>
      {(staff, logout) => <ReportsBoard staff={staff} onLogout={logout} />}
    </PinGate>
  );
}
