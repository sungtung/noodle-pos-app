import { NextRequest, NextResponse } from 'next/server';
import { readDb, getTodayDateStr } from '@/lib/db';

function toBangkokDate(iso: string): string {
  const d = new Date(iso);
  const bangkok = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  return bangkok.toISOString().slice(0, 10);
}

export async function GET(req: NextRequest) {
  try {
    const db = await readDb();
    const { searchParams } = new URL(req.url);
    const selectedDate = searchParams.get('date') || getTodayDateStr();
    const selectedMonth = selectedDate.slice(0, 7);

    let todayRevenue = 0;
    let todayBills = 0;
    let todayCash = 0;
    let todayPromptPay = 0;

    let monthRevenue = 0;
    let monthBills = 0;

    const itemCounts: Record<string, { name_th: string; qty: number; revenue: number }> = {};
    const dailyTotals: Record<string, number> = {};
    const recentBills = [];

    for (const sale of db.salesHistory) {
      const bkkDate = toBangkokDate(sale.paidAt);
      const bkkMonth = bkkDate.slice(0, 7);

      if (bkkMonth === selectedMonth) {
        monthRevenue += sale.total;
        monthBills += 1;
        dailyTotals[bkkDate] = (dailyTotals[bkkDate] || 0) + sale.total;
      }

      if (bkkDate === selectedDate) {
        todayRevenue += sale.total;
        todayBills += 1;
        if (sale.paymentMethod === 'promptpay') {
          todayPromptPay += sale.total;
        } else {
          todayCash += sale.total;
        }
        recentBills.push(sale);

        for (const item of sale.items) {
          if (!itemCounts[item.name_th]) {
            itemCounts[item.name_th] = { name_th: item.name_th, qty: 0, revenue: 0 };
          }
          itemCounts[item.name_th].qty += item.qty;
          itemCounts[item.name_th].revenue += item.unitPrice * item.qty;
        }
      }
    }

    const topItems = Object.values(itemCounts)
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10);

    const dailyChart = Object.entries(dailyTotals)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, total]) => ({ date, total }));

    recentBills.sort((a, b) => b.paidAt.localeCompare(a.paidAt));

    return NextResponse.json({
      selectedDate,
      selectedMonth,
      today: {
        revenue: todayRevenue,
        bills: todayBills,
        cash: todayCash,
        promptPay: todayPromptPay,
      },
      month: {
        revenue: monthRevenue,
        bills: monthBills,
      },
      topItems,
      dailyChart,
      recentBills: recentBills.slice(0, 50),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
