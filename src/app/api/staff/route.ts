import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb, writeDb } from '@/lib/db';

export async function GET() {
  try {
    const db = await readDb();
    return NextResponse.json({ staff: db.staff });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as string;
    const db = await readDb();

    if (action === 'verify_pin') {
      const pin = String(body.pin || '').trim();
      const member = db.staff.find((s) => s.pin === pin && s.isActive);
      if (!member) {
        return NextResponse.json({ success: false, message: 'รหัส PIN ไม่ถูกต้อง' }, { status: 401 });
      }
      return NextResponse.json({ success: true, staff: member });
    }

    if (action === 'add_staff') {
      const pin = String(body.pin || '').trim();
      const name = String(body.name || '').trim();
      const role = body.role === 'manager' ? 'manager' : 'staff';
      if (!/^\d{4}$/.test(pin) || !name) {
        return NextResponse.json(
          { success: false, message: 'กรุณากรอกรหัส PIN 4 หลักและชื่อพนักงาน' },
          { status: 400 }
        );
      }
      if (db.staff.some((s) => s.pin === pin)) {
        return NextResponse.json(
          { success: false, message: 'รหัส PIN นี้มีอยู่แล้ว' },
          { status: 400 }
        );
      }
      db.staff.push({
        id: `staff-${crypto.randomUUID().slice(0, 6)}`,
        pin,
        name,
        role,
        isActive: true,
      });
      await writeDb(db);
      return NextResponse.json({ success: true, staff: db.staff });
    }

    if (action === 'delete_staff') {
      const id = String(body.id || '');
      if (db.staff.length <= 1) {
        return NextResponse.json({ success: false, message: 'ต้องมีพนักงานอย่างน้อย 1 คน' }, { status: 400 });
      }
      db.staff = db.staff.filter((s) => s.id !== id);
      await writeDb(db);
      return NextResponse.json({ success: true, staff: db.staff });
    }

    return NextResponse.json({ success: false, message: 'Unknown action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}
