import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb, writeDb } from '@/lib/db';
import { OrderItem, SaleRecord } from '@/lib/types';
import { sendPushToAll } from '@/lib/push';

const TRANSFER_KEYWORDS = [
  'เงินเข้า',
  'รับโอน',
  'รับเงิน',
  'ยอดเงินเข้า',
  'โอนเงินสำเร็จ',
  'ชำระเงิน',
  'received',
  'deposit',
];

function extractAmount(body: { amount?: unknown; title?: unknown; text?: unknown }): number | null {
  if (body.amount !== undefined && body.amount !== null && String(body.amount).trim() !== '') {
    const cleaned = String(body.amount).replace(/,/g, '');
    const m = cleaned.match(/(\d+(?:\.\d+)?)/);
    if (m) return parseFloat(m[1]);
  }

  const combined = `${String(body.title || '')} ${String(body.text || '')}`.trim();
  if (!combined) return null;

  const lower = combined.toLowerCase();
  const hasKeyword = TRANSFER_KEYWORDS.some((kw) => lower.includes(kw));
  if (!hasKeyword) return null;

  const m = combined.match(/(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/);
  if (!m) return null;
  const val = parseFloat(m[1].replace(/,/g, ''));
  return Number.isFinite(val) && val > 0 ? val : null;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { amount?: unknown; title?: unknown; text?: unknown };
    const amount = extractAmount(body);
    if (amount === null) {
      return NextResponse.json(
        { success: false, message: 'No valid transfer amount found' },
        { status: 400 }
      );
    }

    const db = await readDb();
    const nowMs = Date.now();

    // Prevent duplicate webhook processing for the same amount within 45 seconds
    const recentDup = db.salesHistory.find(
      (s) =>
        s.staffName === 'Auto-Match' &&
        Math.abs(s.total - amount) < 0.01 &&
        nowMs - new Date(s.paidAt).getTime() < 45 * 1000
    );
    if (recentDup) {
      return NextResponse.json({
        success: true,
        duplicate: true,
        message: 'Duplicate webhook ignored within 45s',
      });
    }

    const tableTotals: Record<string, number> = {};
    for (const o of db.activeOrders) {
      if (o.status === 'pending' || o.status === 'served') {
        const tid = String(o.table);
        tableTotals[tid] = (tableTotals[tid] || 0) + (o.total || 0);
      }
    }

    const matchedTables = Object.entries(tableTotals)
      .filter(([, total]) => Math.abs(total - amount) < 0.01)
      .map(([tid]) => tid);

    const amtDisplay = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
    const pendingCount = db.activeOrders.filter((o) => o.status === 'pending').length;

    const pushAlert = (msg: string) => {
      const list = db.paymentAlerts || [];
      list.push({ id: crypto.randomUUID(), message: msg, createdAt: new Date(nowMs).toISOString() });
      // Keep only alerts from the last 2 minutes
      db.paymentAlerts = list.filter((a) => nowMs - new Date(a.createdAt).getTime() < 120 * 1000);
    };

    if (matchedTables.length === 1) {
      const matchedTable = matchedTables[0];
      const tableOrders = db.activeOrders.filter(
        (o) => String(o.table) === matchedTable && (o.status === 'pending' || o.status === 'served')
      );
      const allItems: OrderItem[] = [];
      const queueNumbers: number[] = [];
      for (const o of tableOrders) {
        allItems.push(...o.items);
        queueNumbers.push(o.queue_number);
        if (o.source === 'customer' && o.session_id && !db.clearedSessions.includes(o.session_id)) {
          db.clearedSessions.push(o.session_id);
        }
      }

      const sale: SaleRecord = {
        id: crypto.randomUUID(),
        table: matchedTable,
        items: allItems,
        total: amount,
        paymentMethod: 'promptpay',
        paidAt: new Date(nowMs).toISOString(),
        staffName: 'Auto-Match',
        queueNumbers,
      };
      db.salesHistory.push(sale);
      db.activeOrders = db.activeOrders.filter(
        (o) => !(String(o.table) === matchedTable && (o.status === 'pending' || o.status === 'served'))
      );

      const tableLabel = matchedTable.startsWith('กลับบ้าน') ? matchedTable : `โต๊ะ ${matchedTable}`;
      const voiceMsg = `ได้รับยอดเงินโอน ${amtDisplay} บาท ${tableLabel} ชำระเงินเรียบร้อยแล้วค่ะ`;
      pushAlert(voiceMsg);
      await writeDb(db);

      const remainingPending = db.activeOrders.filter((o) => o.status === 'pending').length;
      try {
        await sendPushToAll({
          title: `💰 รับเงินโอน ฿${amtDisplay} สำเร็จ`,
          body: `${tableLabel} ปิดบิลอัตโนมัติเรียบร้อยแล้ว`,
          url: '/pos',
          badgeCount: remainingPending,
        });
      } catch {
        // ignore
      }

      return NextResponse.json({
        success: true,
        message: `Table ${matchedTable} paid and closed.`,
        table: matchedTable,
      });
    }

    if (matchedTables.length > 1) {
      const voiceMsg = `ได้รับยอดเงินโอน ${amtDisplay} บาท แต่มียอดซ้ำกันหลายโต๊ะ กรุณาตรวจสอบค่ะ`;
      pushAlert(voiceMsg);
      await writeDb(db);

      try {
        await sendPushToAll({
          title: `⚠️ ยอดโอน ฿${amtDisplay} ซ้ำกันหลายโต๊ะ`,
          body: `พบ ${matchedTables.length} โต๊ะที่ยอดตรงกัน (${matchedTables.join(', ')}) กรุณาเช็คบิลด้วยตัวเอง`,
          url: '/pos',
          badgeCount: pendingCount,
        });
      } catch {
        // ignore
      }

      return NextResponse.json({
        success: false,
        message: `Collision: ${matchedTables.length} tables match the amount.`,
      });
    }

    const voiceMsg = `ได้รับยอดเงินโอน ${amtDisplay} บาท แต่ไม่พบโต๊ะที่ยอดตรงกันค่ะ`;
    pushAlert(voiceMsg);
    await writeDb(db);

    try {
      await sendPushToAll({
        title: `💸 ได้รับยอดโอน ฿${amtDisplay}`,
        body: 'ไม่พบโต๊ะที่ยอดตรงกัน กรุณาตรวจสอบ',
        url: '/pos',
        badgeCount: pendingCount,
      });
    } catch {
      // ignore
    }

    return NextResponse.json({ success: false, message: 'Amount unmatched.' });
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}
