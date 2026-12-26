import fs from 'fs';
import path from 'path';
import { PosDatabase, Category, MenuItem, StaffMember, ShopInfo } from './types';
import { hasCloudDb, cloudGet, cloudSet } from './cloud-store';

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'pos-data.json');
const CLOUD_KEY = 'pos_database_v1';

export const INITIAL_SHOP: ShopInfo = {
  name: 'ร้านก๋วยเตี๋ยวเรือบ้านโบราณ',
  englishName: 'Vintage Boat Noodle',
  promptPayId: '0800000000',
  promptPayName: 'ร้านก๋วยเตี๋ยวเรือบ้านโบราณ',
  totalTables: 15,
};

export const INITIAL_CATEGORIES: Category[] = [
  { id: 'c1', name_th: 'ก๋วยเตี๋ยว', name_en: 'Noodles', color: '#EA580C' },
  { id: 'c3', name_th: 'เครื่องดื่ม', name_en: 'Beverages', color: '#0284C7' },
  { id: 'c4', name_th: 'ของทานเล่น', name_en: 'Snacks', color: '#9333EA' },
];

export const INITIAL_ITEMS: MenuItem[] = [
  {
    id: 'i1',
    category_id: 'c1',
    name_th: 'ก๋วยเตี๋ยวน้ำตก',
    name_en: 'Nam Tok Noodle (Pork Blood Soup)',
    price: 45,
    image_url: '/img/namtok_noodle.png',
    isAvailable: true,
    isNoodle: true,
  },
  {
    id: 'i2',
    category_id: 'c1',
    name_th: 'ก๋วยเตี๋ยวต้มยำ',
    name_en: 'Tom Yum Noodle (Spicy & Sour)',
    price: 45,
    image_url: '/img/tomyum_noodle.png',
    isAvailable: true,
    isNoodle: true,
  },
  {
    id: 'i3',
    category_id: 'c1',
    name_th: 'ก๋วยเตี๋ยวแห้ง',
    name_en: 'Dry Noodle',
    price: 45,
    image_url: '/img/dry_noodle.png',
    isAvailable: true,
    isNoodle: true,
  },
  {
    id: 'i4',
    category_id: 'c1',
    name_th: 'เกาเหลา',
    name_en: 'Kao Lao (Meat & Soup)',
    price: 45,
    image_url: '/img/kaolao.png',
    isAvailable: true,
    isNoodle: true,
  },
  {
    id: 'i9',
    category_id: 'c3',
    name_th: 'น้ำอัดลม',
    name_en: 'Soft Drink',
    price: 15,
    image_url: '/img/soft_drink.jpg',
    isAvailable: true,
    isNoodle: false,
  },
  {
    id: 'i10',
    category_id: 'c3',
    name_th: 'ชาเย็น',
    name_en: 'Thai Iced Tea',
    price: 15,
    image_url: '/img/thai_tea.jpg',
    isAvailable: true,
    isNoodle: false,
  },
  {
    id: 'i11',
    category_id: 'c3',
    name_th: 'โอเลี้ยง',
    name_en: 'Thai Black Coffee',
    price: 15,
    image_url: '/img/oliang.jpg',
    isAvailable: true,
    isNoodle: false,
  },
  {
    id: 'i14',
    category_id: 'c3',
    name_th: 'ชามะนาว',
    name_en: 'Lemon Tea',
    price: 15,
    image_url: '/img/lemon_tea.jpg',
    isAvailable: true,
    isNoodle: false,
  },
  {
    id: 'i12',
    category_id: 'c4',
    name_th: 'เกี๊ยวทอด',
    name_en: 'Crispy Wontons',
    price: 15,
    image_url: '/img/crispy_wontons.png',
    isAvailable: true,
    isNoodle: false,
  },
  {
    id: 'i13',
    category_id: 'c4',
    name_th: 'แคปหมูไร้มัน',
    name_en: 'Lean Pork Rind',
    price: 20,
    image_url: '/img/pork_rind.png',
    isAvailable: true,
    isNoodle: false,
  },
  {
    id: 'i15',
    category_id: 'c4',
    name_th: 'กล้วยฉาบ',
    name_en: 'Sweet Banana Crisps',
    price: 15,
    image_url: '/img/banana_crisps.png',
    isAvailable: true,
    isNoodle: false,
  },
  {
    id: 'i16',
    category_id: 'c4',
    name_th: 'มันม่วงฉาบ',
    name_en: 'Purple Sweet Potato Crisps',
    price: 15,
    image_url: '/img/purple_potato_crisps.png',
    isAvailable: true,
    isNoodle: false,
  },
];

export const INITIAL_STAFF: StaffMember[] = [
  { id: 'staff-1', pin: '1111', name: 'สมชาย', role: 'staff', isActive: true },
  { id: 'staff-2', pin: '2222', name: 'สมหญิง', role: 'staff', isActive: true },
  { id: 'staff-9', pin: '9999', name: 'ผู้จัดการ', role: 'manager', isActive: true },
];

export function getTodayDateStr(): string {
  const now = new Date();
  const bangkok = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return bangkok.toISOString().slice(0, 10);
}

export function getBangkokTimeStr(): string {
  const now = new Date();
  const bangkok = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return bangkok.toISOString().slice(11, 19);
}

export function getInitialDatabase(): PosDatabase {
  return {
    shop: INITIAL_SHOP,
    categories: INITIAL_CATEGORIES,
    items: INITIAL_ITEMS,
    activeOrders: [],
    salesHistory: [],
    staff: INITIAL_STAFF,
    clearedSessions: [],
    sessionStartTimes: {},
    dailyQueueNumber: 1,
    queueDate: getTodayDateStr(),
  };
}

function normalizeDb(raw: Partial<PosDatabase> | null | undefined): PosDatabase {
  const base = getInitialDatabase();
  if (!raw) return base;
  return {
    shop: { ...base.shop, ...(raw.shop || {}) },
    categories: Array.isArray(raw.categories) && raw.categories.length > 0 ? raw.categories : base.categories,
    items: Array.isArray(raw.items) && raw.items.length > 0 ? raw.items : base.items,
    activeOrders: Array.isArray(raw.activeOrders) ? raw.activeOrders : [],
    salesHistory: Array.isArray(raw.salesHistory) ? raw.salesHistory : [],
    staff: Array.isArray(raw.staff) && raw.staff.length > 0 ? raw.staff : base.staff,
    clearedSessions: Array.isArray(raw.clearedSessions) ? raw.clearedSessions : [],
    sessionStartTimes: raw.sessionStartTimes && typeof raw.sessionStartTimes === 'object' ? raw.sessionStartTimes : {},
    dailyQueueNumber: typeof raw.dailyQueueNumber === 'number' ? raw.dailyQueueNumber : 1,
    queueDate: raw.queueDate || base.queueDate,
    paymentAlerts: Array.isArray(raw.paymentAlerts) ? raw.paymentAlerts : [],
  };
}

export async function readDb(): Promise<PosDatabase> {
  if (hasCloudDb()) {
    const cloudData = await cloudGet<PosDatabase>(CLOUD_KEY);
    if (cloudData) return normalizeDb(cloudData);
    const init = getInitialDatabase();
    await cloudSet(CLOUD_KEY, init);
    return init;
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const init = getInitialDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2), 'utf-8');
    return init;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')) as Partial<PosDatabase>;
    return normalizeDb(raw);
  } catch {
    const init = getInitialDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2), 'utf-8');
    return init;
  }
}

export async function writeDb(db: PosDatabase): Promise<void> {
  if (hasCloudDb()) {
    await cloudSet(CLOUD_KEY, db);
    return;
  }
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}
