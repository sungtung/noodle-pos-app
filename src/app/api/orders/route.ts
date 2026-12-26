import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb, writeDb, getTodayDateStr, getBangkokTimeStr } from '@/lib/db';
import { Order, OrderItem } from '@/lib/types';
import { sendPushToAll } from '@/lib/push';

export async function GET() {
  try {
    const db = await readDb();
    return NextResponse.json({ orders: db.activeOrders });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const db = await readDb();

    const sessionId: string | undefined = body.session_id;
    const source: 'customer' | 'staff' = body.source === 'customer' ? 'customer' : 'staff';
    let table = String(body.table || '').trim();
    const items: OrderItem[] = Array.isArray(body.items) ? body.items : [];
    const staffName: string | undefined = body.staffName;

    if (!table || items.length === 0) {
      return NextResponse.json(
        { success: false, message: 'กรุณาระบุโต๊ะและรายการอาหาร' },
        { status: 400 }
      );
    }

    if (source === 'customer' && sessionId) {
      if (db.clearedSessions.includes(sessionId)) {
        return NextResponse.json(
          {
            success: false,
            error_code: 'SESSION_CLEARED',
            message: 'เซสชันนี้ถูกเช็คบิลไปแล้ว กรุณาสแกน QR Code ใหม่อีกครั้ง',
          },
          { status: 403 }
        );
      }

      const nowMs = Date.now();
      if (!db.sessionStartTimes[sessionId]) {
        db.sessionStartTimes[sessionId] = new Date(nowMs).toISOString();
      } else {
        const startMs = new Date(db.sessionStartTimes[sessionId]).getTime();
        if (nowMs - startMs > 2 * 3600 * 1000) {
          return NextResponse.json(
            {
              success: false,
              error_code: 'SESSION_EXPIRED',
              message: 'เซสชันหมดอายุ (เกิน 2 ชั่วโมง) กรุณาสแกน QR Code ใหม่อีกครั้ง',
            },
            { status: 403 }
          );
        }
      }
    }

    const allTakeaway = items.every(
      (item) => Array.isArray(item.options) && item.options.includes('กลับบ้าน')
    );

    if (allTakeaway) {
      if (/^\d+$/.test(table)) {
        const tableHasOrders = db.activeOrders.some(
          (o) => String(o.table) === table && (o.status === 'pending' || o.status === 'served')
        );
        if (!tableHasOrders) {
          const existingTakeaway = db.activeOrders.find(
            (o) =>
              o.session_id === sessionId &&
              String(o.table).startsWith('กลับบ้าน') &&
              (o.status === 'pending' || o.status === 'served')
          );
          if (existingTakeaway) {
            table = String(existingTakeaway.table);
          } else {
            let qNum = 1;
            while (
              db.activeOrders.some(
                (o) =>
                  String(o.table) === `กลับบ้าน-${qNum}` &&
                  (o.status === 'pending' || o.status === 'served')
              )
            ) {
              qNum += 1;
            }
            table = `กลับบ้าน-${qNum}`;
          }
        }
      }
    } else if (/^\d+$/.test(table) && sessionId) {
      for (const o of db.activeOrders) {
        if (o.session_id === sessionId && String(o.table).startsWith('กลับบ้าน')) {
          o.table = table;
        }
      }
    }

    const today = getTodayDateStr();
    if (db.queueDate !== today) {
      db.queueDate = today;
      db.dailyQueueNumber = 1;
    }

    const currentQueue = db.dailyQueueNumber;
    db.dailyQueueNumber += 1;

    const computedTotal = items.reduce(
      (sum, it) => sum + (Number(it.unitPrice) || 0) * (Number(it.qty) || 1),
      0
    );

    const newOrder: Order = {
      id: crypto.randomUUID(),
      table,
      source,
      items,
      total: typeof body.total === 'number' && body.total > 0 ? body.total : computedTotal,
      session_id: sessionId,
      timestamp: getBangkokTimeStr(),
      createdAt: new Date().toISOString(),
      status: 'pending',
      queue_number: currentQueue,
      staffName,
    };

    db.activeOrders.push(newOrder);
    await writeDb(db);

    const pendingCount = db.activeOrders.filter((o) => o.status === 'pending').length;
    try {
      await sendPushToAll({
        title: `🍜 ออเดอร์ใหม่ คิว #${currentQueue} (${table.startsWith('กลับบ้าน') ? table : `โต๊ะ ${table}`})`,
        body: `${items.map((i) => `${i.name_th} x${i.qty}`).join(', ')} — ฿${newOrder.total}`,
        url: '/kitchen',
        badgeCount: pendingCount,
      });
    } catch {
      // ignore push errors
    }

    return NextResponse.json({
      success: true,
      order: newOrder,
      order_id: newOrder.id,
      table: newOrder.table,
      queue_number: currentQueue,
    });
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}
