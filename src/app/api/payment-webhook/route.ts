import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb, writeDb } from '@/lib/db';
import { OrderItem, SaleRecord } from '@/lib/types';
import { sendPushToAll } from '@/lib/push';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const amountStr = String(body.amount || '');
    const match = amountStr.match(/(\d+(?:\.\d+)?)/);
    if (!match) {
      return NextResponse.json({ success: false, message: 'No amount found' }, { status: 400 });
    }

    const amount = parseFloat(match[1]);
    const db = await readDb();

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
        paidAt: new Date().toISOString(),
        staffName: 'LINE Auto-Match',
        queueNumbers,
      };
      db.salesHistory.push(sale);
      db.activeOrders = db.activeOrders.filter(
        (o) => !(String(o.table) === matchedTable && (o.status === 'pending' || o.status === 'served'))
      );
      await writeDb(db);

      sendPushToAll({
        title: `💰 รับเงินโอน ฿${amtDisplay} สำเร็จ`,
        body: `โต๊ะ ${matchedTable} ปิดบิลอัตโนมัติเรียบร้อยแล้ว`,
        url: '/pos',
      }).catch(() => {});

      return NextResponse.json({
        success: true,
        message: `Table ${matchedTable} paid and closed.`,
        table: matchedTable,
      });
    }

    if (matchedTables.length > 1) {
      sendPushToAll({
        title: `⚠️ ยอดโอน ฿${amtDisplay} ซ้ำกันหลายโต๊ะ`,
        body: `พบ ${matchedTables.length} โต๊ะที่ยอดตรงกัน (${matchedTables.join(', ')}) กรุณาเช็คบิลด้วยตัวเอง`,
        url: '/pos',
      }).catch(() => {});
      return NextResponse.json({
        success: false,
        message: `Collision: ${matchedTables.length} tables match the amount.`,
      });
    }

    sendPushToAll({
      title: `💸 ได้รับยอดโอน ฿${amtDisplay}`,
      body: 'ไม่พบโต๊ะที่ยอดตรงกัน กรุณาตรวจสอบ',
      url: '/pos',
    }).catch(() => {});
    return NextResponse.json({ success: false, message: 'Amount unmatched.' });
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}
