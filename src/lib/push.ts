import fs from 'fs';
import path from 'path';
import * as webpush from 'web-push';
import { hasCloudDb, cloudGet, cloudSet } from './cloud-store';

const DATA_DIR = path.join(process.cwd(), 'data');
const VAPID_FILE = path.join(DATA_DIR, 'vapid-keys.json');
const SUBS_FILE = path.join(DATA_DIR, 'push-subscriptions.json');

interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export async function getVapidKeysAsync(): Promise<VapidKeys> {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return {
      publicKey: process.env.VAPID_PUBLIC_KEY,
      privateKey: process.env.VAPID_PRIVATE_KEY,
    };
  }
  if (hasCloudDb()) {
    const existing = await cloudGet<VapidKeys>('push_vapid');
    if (existing?.publicKey && existing?.privateKey) return existing;
    const keys = webpush.generateVAPIDKeys();
    await cloudSet('push_vapid', keys);
    return keys;
  }
  ensureDir();
  if (fs.existsSync(VAPID_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(VAPID_FILE, 'utf-8')) as VapidKeys;
    } catch {
      // regenerate
    }
  }
  const keys = webpush.generateVAPIDKeys();
  fs.writeFileSync(VAPID_FILE, JSON.stringify(keys, null, 2), 'utf-8');
  return keys;
}

export async function getSubscriptionsAsync(): Promise<webpush.PushSubscription[]> {
  if (hasCloudDb()) {
    return (await cloudGet<webpush.PushSubscription[]>('push_subs')) || [];
  }
  ensureDir();
  if (!fs.existsSync(SUBS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(SUBS_FILE, 'utf-8')) as webpush.PushSubscription[];
  } catch {
    return [];
  }
}

export async function saveSubscriptionAsync(sub: webpush.PushSubscription): Promise<void> {
  const subs = await getSubscriptionsAsync();
  if (!subs.some((s) => s.endpoint === sub.endpoint)) {
    subs.push(sub);
    if (hasCloudDb()) {
      await cloudSet('push_subs', subs);
    } else {
      ensureDir();
      fs.writeFileSync(SUBS_FILE, JSON.stringify(subs, null, 2), 'utf-8');
    }
  }
}

export async function sendPushToAll(payload: {
  title: string;
  body: string;
  url?: string;
  badgeCount?: number;
}) {
  const subs = await getSubscriptionsAsync();
  if (subs.length === 0) return { sent: 0 };

  const keys = await getVapidKeysAsync();
  webpush.setVapidDetails('mailto:noodlepos@example.com', keys.publicKey, keys.privateKey);

  const message = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || '/pos',
    badgeCount: typeof payload.badgeCount === 'number' ? payload.badgeCount : undefined,
  });

  const activeSubs: webpush.PushSubscription[] = [];
  let sent = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(sub, message);
        activeSubs.push(sub);
        sent++;
      } catch (err: unknown) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode !== 410 && statusCode !== 404) {
          activeSubs.push(sub);
        }
      }
    })
  );

  if (activeSubs.length !== subs.length) {
    if (hasCloudDb()) {
      await cloudSet('push_subs', activeSubs);
    } else {
      ensureDir();
      fs.writeFileSync(SUBS_FILE, JSON.stringify(activeSubs, null, 2), 'utf-8');
    }
  }

  return { sent };
}
