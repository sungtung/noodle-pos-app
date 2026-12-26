import { NextRequest, NextResponse } from 'next/server';
import { readDb, writeDb } from '@/lib/db';
import { sendPushToAll } from '@/lib/push';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const db = await readDb();

    const order = db.activeOrders.find((o) => o.id === id);
    if (!order) {
      return NextResponse.json({ success: false, message: 'Order not found' }, { status: 404 });
    }

    if (body.status === 'served' || body.status === 'pending' || body.status === 'cancelled') {
      order.status = body.status;
    }

    await writeDb(db);

    if (body.status === 'served') {
      const tableLabel = String(order.table).startsWith('กลับบ้าน')
        ? String(order.table)
        : `โต๊ะ ${order.table}`;
      const pendingCount = db.activeOrders.filter((o) => o.status === 'pending').length;
      try {
        await sendPushToAll({
          title: `✅ อาหารเสร็จแล้ว คิว #${order.queue_number} (${tableLabel})`,
          body: order.items.map((i) => `${i.name_th} x${i.qty}`).join(', '),
          url: '/pos',
          badgeCount: pendingCount,
        });
      } catch {
        // ignore push errors
      }
    }

    return NextResponse.json({ success: true, order });
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const db = await readDb();
    const before = db.activeOrders.length;
    db.activeOrders = db.activeOrders.filter((o) => o.id !== id);
    if (db.activeOrders.length !== before) {
      await writeDb(db);
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}
