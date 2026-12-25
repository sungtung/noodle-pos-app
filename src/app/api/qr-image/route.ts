import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { buildPromptPayPayload } from '@/lib/promptpay';

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id')?.trim();
  const amountParam = req.nextUrl.searchParams.get('amount');
  const amount = amountParam ? Number(amountParam) : undefined;

  if (!id) {
    return NextResponse.json({ error: 'Missing PromptPay ID' }, { status: 400 });
  }

  try {
    const payload = buildPromptPayPayload(id, amount);
    const pngBuffer = await QRCode.toBuffer(payload, {
      type: 'png',
      width: 512,
      margin: 2,
    });

    const amtLabel = amount && amount > 0 ? `-${amount}` : '';
    return new NextResponse(new Uint8Array(pngBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="promptpay-qr${amtLabel}.png"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
