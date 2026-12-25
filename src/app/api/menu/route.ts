import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { readDb, writeDb } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body.action as string;
    const db = await readDb();

    if (action === 'upsert_item') {
      const itemData = body.item;
      if (!itemData?.name_th || typeof itemData.price !== 'number') {
        return NextResponse.json({ success: false, message: 'ข้อมูลเมนูไม่ครบถ้วน' }, { status: 400 });
      }
      if (itemData.id) {
        const idx = db.items.findIndex((i) => i.id === itemData.id);
        if (idx >= 0) {
          db.items[idx] = { ...db.items[idx], ...itemData };
        }
      } else {
        db.items.push({
          id: `i-${crypto.randomUUID().slice(0, 8)}`,
          category_id: itemData.category_id || db.categories[0]?.id || 'c1',
          name_th: itemData.name_th.trim(),
          name_en: (itemData.name_en || itemData.name_th).trim(),
          price: Number(itemData.price),
          image_url: itemData.image_url || '/img/namtok_noodle.png',
          isAvailable: itemData.isAvailable !== false,
          isNoodle: Boolean(itemData.isNoodle),
        });
      }
      await writeDb(db);
      return NextResponse.json({ success: true, items: db.items });
    }

    if (action === 'delete_item') {
      db.items = db.items.filter((i) => i.id !== body.id);
      await writeDb(db);
      return NextResponse.json({ success: true, items: db.items });
    }

    if (action === 'toggle_item') {
      const item = db.items.find((i) => i.id === body.id);
      if (item) {
        item.isAvailable = !item.isAvailable;
        await writeDb(db);
      }
      return NextResponse.json({ success: true, items: db.items });
    }

    if (action === 'upsert_category') {
      const cat = body.category;
      if (!cat?.name_th) {
        return NextResponse.json({ success: false, message: 'กรุณาระบุชื่อหมวดหมู่' }, { status: 400 });
      }
      if (cat.id) {
        const idx = db.categories.findIndex((c) => c.id === cat.id);
        if (idx >= 0) {
          db.categories[idx] = { ...db.categories[idx], ...cat };
        }
      } else {
        db.categories.push({
          id: `c-${crypto.randomUUID().slice(0, 6)}`,
          name_th: cat.name_th.trim(),
          name_en: (cat.name_en || cat.name_th).trim(),
          color: cat.color || '#EA580C',
        });
      }
      await writeDb(db);
      return NextResponse.json({ success: true, categories: db.categories });
    }

    if (action === 'delete_category') {
      db.categories = db.categories.filter((c) => c.id !== body.id);
      await writeDb(db);
      return NextResponse.json({ success: true, categories: db.categories });
    }

    return NextResponse.json({ success: false, message: 'Unknown action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}
