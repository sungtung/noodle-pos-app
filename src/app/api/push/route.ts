import { NextRequest, NextResponse } from 'next/server';
import * as webpush from 'web-push';
import { getVapidKeysAsync, saveSubscriptionAsync } from '@/lib/push';

export async function GET() {
  try {
    const keys = await getVapidKeysAsync();
    return NextResponse.json({ publicKey: keys.publicKey });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const sub = (await req.json()) as webpush.PushSubscription;
    if (!sub?.endpoint) {
      return NextResponse.json({ success: false, message: 'Invalid subscription' }, { status: 400 });
    }
    await saveSubscriptionAsync(sub);
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
