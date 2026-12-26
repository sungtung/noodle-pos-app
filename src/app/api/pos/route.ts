import { NextRequest, NextResponse } from 'next/server';
import os from 'os';
import { readDb, writeDb } from '@/lib/db';

function getLanIp(): string {
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

export async function GET() {
  try {
    const db = await readDb();
    const tableTotals: Record<string, { total: number; pendingCount: number; servedCount: number; sessionId?: string }> = {};

    for (const order of db.activeOrders) {
      if (order.status === 'pending' || order.status === 'served') {
        const tid = String(order.table);
        if (!tableTotals[tid]) {
          tableTotals[tid] = { total: 0, pendingCount: 0, servedCount: 0, sessionId: order.session_id };
        }
        tableTotals[tid].total += order.total || 0;
        if (order.status === 'pending') tableTotals[tid].pendingCount += 1;
        if (order.status === 'served') tableTotals[tid].servedCount += 1;
      }
    }

    const tables = [];
    for (let i = 1; i <= db.shop.totalTables; i++) {
      const tid = String(i);
      const info = tableTotals[tid];
      tables.push({
        table: tid,
        status: info ? 'occupied' : 'available',
        total: info?.total || 0,
        pendingCount: info?.pendingCount || 0,
        servedCount: info?.servedCount || 0,
        isCustom: false,
      });
    }

    for (const [tid, info] of Object.entries(tableTotals)) {
      const num = Number(tid);
      if (!Number.isInteger(num) || num < 1 || num > db.shop.totalTables) {
        tables.push({
          table: tid,
          status: 'occupied',
          total: info.total,
          pendingCount: info.pendingCount,
          servedCount: info.servedCount,
          isCustom: true,
        });
      }
    }

    const nowMs = Date.now();
    const recentAlerts = (db.paymentAlerts || []).filter(
      (a) => nowMs - new Date(a.createdAt).getTime() < 60 * 1000
    );

    return NextResponse.json({
      shop: db.shop,
      categories: db.categories,
      items: db.items,
      activeOrders: db.activeOrders,
      tables,
      dailyQueueNumber: db.dailyQueueNumber,
      queueDate: db.queueDate,
      lanIp: getLanIp(),
      paymentAlerts: recentAlerts,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const db = await readDb();
    db.shop = {
      ...db.shop,
      ...(typeof body.name === 'string' ? { name: body.name.trim() } : {}),
      ...(typeof body.englishName === 'string' ? { englishName: body.englishName.trim() } : {}),
      ...(typeof body.promptPayId === 'string' ? { promptPayId: body.promptPayId.trim() } : {}),
      ...(typeof body.promptPayName === 'string' ? { promptPayName: body.promptPayName.trim() } : {}),
      ...(typeof body.totalTables === 'number' && body.totalTables >= 1 && body.totalTables <= 100
        ? { totalTables: body.totalTables }
        : {}),
    };
    await writeDb(db);
    return NextResponse.json({ success: true, shop: db.shop });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
