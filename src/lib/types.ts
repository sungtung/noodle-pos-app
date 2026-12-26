export type OrderStatus = 'pending' | 'served' | 'paid' | 'cancelled';
export type PaymentMethod = 'cash' | 'promptpay';
export type StaffRole = 'staff' | 'manager';

export interface ShopInfo {
  name: string;
  englishName: string;
  promptPayId: string;
  promptPayName: string;
  totalTables: number;
}

export interface Category {
  id: string;
  name_th: string;
  name_en: string;
  color: string;
}

export interface MenuItem {
  id: string;
  category_id: string;
  name_th: string;
  name_en: string;
  price: number;
  image_url: string;
  isAvailable: boolean;
  isNoodle?: boolean;
}

export interface OrderItem {
  itemId: string;
  name_th: string;
  name_en: string;
  unitPrice: number;
  qty: number;
  options: string[];
  note?: string;
}

export interface Order {
  id: string;
  table: string;
  source: 'customer' | 'staff';
  items: OrderItem[];
  total: number;
  session_id?: string;
  timestamp: string;
  createdAt: string;
  status: OrderStatus;
  queue_number: number;
  staffName?: string;
}

export interface SaleRecord {
  id: string;
  table: string;
  items: OrderItem[];
  total: number;
  paymentMethod: PaymentMethod;
  paidAt: string;
  staffName?: string;
  queueNumbers: number[];
}

export interface StaffMember {
  id: string;
  pin: string;
  name: string;
  role: StaffRole;
  isActive: boolean;
}

export interface PaymentAlert {
  id: string;
  message: string;
  createdAt: string;
}

export interface PosDatabase {
  shop: ShopInfo;
  categories: Category[];
  items: MenuItem[];
  activeOrders: Order[];
  salesHistory: SaleRecord[];
  staff: StaffMember[];
  clearedSessions: string[];
  sessionStartTimes: Record<string, string>;
  dailyQueueNumber: number;
  queueDate: string;
  paymentAlerts?: PaymentAlert[];
}
