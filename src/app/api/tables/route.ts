import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb, writeDb } from '@/lib/db';
import { OrderItem, PaymentMethod, SaleRecord } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as string;
    const db = await readDb();

    if (action === 'checkout') {
      const tableId = String(body.table || '');
      const paymentMethod: PaymentMethod = body.paymentMethod === 'promptpay' ? 'promptpay' : 'cash';
      const staffName: string | undefined = body.staffName;

      const tableOrders = db.activeOrders.filter(
        (o) => String(o.table) === tableId && (o.status === 'pending' || o.status === 'served')
      );

      if (tableOrders.length === 0) {
        return NextResponse.json({ success: false, message: 'ไม่พบออเดอร์ของโต๊ะนี้' }, { status: 404 });
      }

      const allItems: OrderItem[] = [];
      let grandTotal = 0;
      const queueNumbers: number[] = [];

      for (const o of tableOrders) {
        allItems.push(...o.items);
        grandTotal += o.total || 0;
        queueNumbers.push(o.queue_number);
        if (o.source === 'customer' && o.session_id && !db.clearedSessions.includes(o.session_id)) {
          db.clearedSessions.push(o.session_id);
        }
      }

      const sale: SaleRecord = {
        id: crypto.randomUUID(),
        table: tableId,
        items: allItems,
        total: grandTotal,
        paymentMethod,
        paidAt: new Date().toISOString(),
        staffName,
        queueNumbers,
      };

      db.salesHistory.push(sale);
      db.activeOrders = db.activeOrders.filter(
        (o) => !(String(o.table) === tableId && (o.status === 'pending' || o.status === 'served'))
      );

      await writeDb(db);
      return NextResponse.json({ success: true, sale });
    }

    if (action === 'move') {
      const fromTable = String(body.fromTable || '');
      const toTable = String(body.toTable || '');
      if (!fromTable || !toTable) {
        return NextResponse.json({ success: false, message: 'กรุณาระบุโต๊ะต้นทางและปลายทาง' }, { status: 400 });
      }

      let movedCount = 0;
      for (const o of db.activeOrders) {
        if (String(o.table) === fromTable && (o.status === 'pending' || o.status === 'served')) {
          o.table = toTable;
          movedCount += 1;
        }
      }
      if (movedCount > 0) {
        await writeDb(db);
      }
      return NextResponse.json({ success: true, movedCount });
    }

    if (action === 'add_table') {
      db.shop.totalTables += 1;
      await writeDb(db);
      return NextResponse.json({ success: true, totalTables: db.shop.totalTables });
    }

    if (action === 'remove_table') {
      if (db.shop.totalTables > 1) {
        db.shop.totalTables -= 1;
        await writeDb(db);
      }
      return NextResponse.json({ success: true, totalTables: db.shop.totalTables });
    }

    return NextResponse.json({ success: false, message: 'Unknown action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}
