'use client';

import { useState, useEffect } from 'react';
import {
  NOODLE_TYPES,
  NOODLE_SIZES,
  NOODLE_TOPPINGS,
  SPECIAL_REQUESTS,
} from './noodle-options';

export type CustomerLang = 'th' | 'en';
export type StaffLang = 'th' | 'en' | 'my';

const STAFF_LANG_KEY = 'noodle_pos_staff_lang';
const CUST_LANG_KEY = 'noodle_pos_cust_lang';
const STAFF_LANG_EVENT = 'noodle-staff-lang-change';

export function useCustomerLang(): [CustomerLang, (lang: CustomerLang) => void] {
  const [lang, setLangState] = useState<CustomerLang>('th');

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = localStorage.getItem(CUST_LANG_KEY);
        if (saved === 'th' || saved === 'en') setLangState(saved);
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const setLang = (next: CustomerLang) => {
    setLangState(next);
    try {
      localStorage.setItem(CUST_LANG_KEY, next);
    } catch {
      // ignore
    }
  };

  return [lang, setLang];
}

export function useStaffLang(): [StaffLang, (lang: StaffLang) => void] {
  const [lang, setLangState] = useState<StaffLang>('th');

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STAFF_LANG_KEY);
        if (saved === 'th' || saved === 'en' || saved === 'my') setLangState(saved);
      } catch {
        // ignore
      }
    }, 0);

    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<StaffLang>).detail;
      if (detail === 'th' || detail === 'en' || detail === 'my') {
        setLangState(detail);
      }
    };
    window.addEventListener(STAFF_LANG_EVENT, onChange);
    return () => {
      clearTimeout(t);
      window.removeEventListener(STAFF_LANG_EVENT, onChange);
    };
  }, []);

  const setLang = (next: StaffLang) => {
    setLangState(next);
    try {
      localStorage.setItem(STAFF_LANG_KEY, next);
      window.dispatchEvent(new CustomEvent<StaffLang>(STAFF_LANG_EVENT, { detail: next }));
    } catch {
      // ignore
    }
  };

  return [lang, setLang];
}

const ITEM_MY_MAP: Record<string, string> = {
  ก๋วยเตี๋ยวน้ำตก: 'ဝက်သွေးဟင်းရည်ခေါက်ဆွဲ',
  ก๋วยเตี๋ยวต้มยำ: 'တုံယမ်းခေါက်ဆွဲ',
  ก๋วยเตี๋ยวแห้ง: 'ခေါက်ဆွဲသုပ် (အခြောက်)',
  เกาเหลา: 'ခေါက်ဆွဲမပါ ဟင်းရည်နှင့်အသား',
  น้ำอัดลม: 'ဂတ်စ်ပါအချိုရည်',
  ชาเย็น: 'ထိုင်းလက်ဖက်ရည်အေး',
  โอเลี้ยง: 'ကော်ဖီမည်းအေး',
  ชามะนาว: 'သံပရာလက်ဖက်ရည်',
  เกี๊ยวทอด: 'ဖက်ထုပ်ကြော်',
  แคปหมูไร้มัน: 'ဝက်ခေါက်ကြော်',
  กล้วยฉาบ: 'ငှက်ပျောကြော်',
  มันม่วงฉาบ: 'ကန်စွန်းဥခရမ်းကြော်',
};

const CAT_MY_MAP: Record<string, string> = {
  ก๋วยเตี๋ยว: 'ခေါက်ဆွဲ',
  เครื่องดื่ม: 'သောက်စရာ',
  ของทานเล่น: 'အစားအစာအပို',
};

export function getItemName(
  item: { name_th: string; name_en?: string },
  lang: StaffLang | CustomerLang
): string {
  if (lang === 'en') return item.name_en || item.name_th;
  if (lang === 'my') return ITEM_MY_MAP[item.name_th] || item.name_en || item.name_th;
  return item.name_th;
}

export function getCategoryName(
  cat: { name_th: string; name_en?: string },
  lang: StaffLang | CustomerLang
): string {
  if (lang === 'en') return cat.name_en || cat.name_th;
  if (lang === 'my') return CAT_MY_MAP[cat.name_th] || cat.name_en || cat.name_th;
  return cat.name_th;
}

export function translateOption(opt: string, lang: StaffLang | CustomerLang): string {
  if (lang === 'th') return opt;

  if (opt === 'ทานที่ร้าน') return lang === 'en' ? 'Dine-in' : 'ဆိုင်မှာစား';
  if (opt === 'กลับบ้าน') return lang === 'en' ? 'Takeaway' : 'ပါဆယ်';

  const allOpts = [...NOODLE_TYPES, ...NOODLE_SIZES, ...NOODLE_TOPPINGS, ...SPECIAL_REQUESTS];
  const found = allOpts.find((o) => o.label_th === opt);
  if (found) {
    return lang === 'en' ? found.label_en : found.label_my;
  }
  return opt;
}

export function formatTableLabel(table: string, lang: StaffLang | CustomerLang): string {
  if (table.startsWith('กลับบ้าน')) {
    if (lang === 'en') return table.replace('กลับบ้าน', 'Takeaway');
    if (lang === 'my') return table.replace('กลับบ้าน', 'ပါဆယ်');
    return table;
  }
  if (lang === 'en') return `Table ${table}`;
  if (lang === 'my') return `စားပွဲ ${table}`;
  return `โต๊ะ ${table}`;
}

export const UI_TEXT = {
  th: {
    shopSubtitle: 'ก๋วยเตี๋ยวเรือบ้านโบราณ',
    navPos: 'โต๊ะ / POS',
    navKitchen: 'จอครัว',
    navReports: 'ยอดขาย',
    navManage: 'จัดการร้าน',
    navCustomer: 'หน้าลูกค้า',
    installApp: 'ติดตั้งแอป',
    logout: 'ออก',
    staffLoginTitle: 'เข้าสู่ระบบพนักงาน',
    enterPin: 'กรอกรหัส PIN 4 หลัก',
    clear: 'ล้าง',
    backToOrder: 'หน้าสั่งอาหาร',
    all: 'ทั้งหมด',
    orderBtn: 'สั่ง',
    bill: 'บิล',
    myBill: 'บิลของฉัน',
    noOrders: 'ยังไม่มีรายการสั่งอาหาร',
    grandTotal: 'ยอดรวมทั้งสิ้น',
    viewCart: 'ดูตะกร้า',
    itemsUnit: 'รายการ',
    cartTitle: '🛒 ตะกร้าสินค้า',
    totalAmount: 'ยอดรวมทั้งหมด',
    confirmOrder: 'ยืนยันส่งออเดอร์เข้าครัว',
    sending: 'กำลังส่งออเดอร์...',
    takeaway: 'กลับบ้าน',
    chooseTable: 'เลือกโต๊ะ:',
    orderOrSelectTable: '🛍️ สั่งอาหาร / เลือกโต๊ะ',
    scanPromptPay: 'สแกนจ่ายผ่าน PromptPay',
    saveQr: 'บันทึกรูป QR',
    copyPromptPay: 'คัดลอกเบอร์โอน',
    saveQrHint: '* กด "บันทึกรูป QR" แล้วเปิดแอปธนาคารเลือก "สแกนจากรูปภาพ" ได้เลย หรือแจ้งพนักงานเพื่อสแกนที่หน้าจอร้าน',
    queue: 'คิว',
    served: 'เสิร์ฟแล้ว',
    cooking: 'กำลังทำ',
    // Modal
    diningOption: 'รูปแบบการทาน',
    dineIn: 'ทานที่ร้าน',
    chooseNoodle: 'เลือกเส้น',
    bowlSize: 'ขนาดชาม',
    chooseToppings: 'เลือกท็อปปิ้ง',
    stewedBeefNote: '(เนื้อเปื่อย +5 บาท)',
    specialRequests: 'ไม่ใส่ / เพิ่มเติม',
    noteToKitchen: 'หมายเหตุถึงครัว',
    notePlaceholder: 'เช่น เผ็ดน้อย, แยกน้ำ...',
    addToCart: 'เพิ่มลงตะกร้า',
    // POS
    openTables: 'โต๊ะที่กำลังเปิด',
    tableUnit: 'โต๊ะ',
    unpaidTotal: 'ยอดค้างชำระ',
    orderTakeaway: 'สั่งกลับบ้าน',
    enableAlerts: 'เปิดแจ้งเตือนมือถือ',
    alertsAndSoundOn: 'แจ้งเตือน + เสียงเปิดแล้ว',
    soundMuted: 'ปิดเสียงชั่วคราว',
    tableLayout: 'ผังโต๊ะ & คิวกลับบ้าน',
    available: 'ว่าง',
    ordersCount: 'ออเดอร์',
    totalLabel: 'ยอดรวม',
    addOrder: 'สั่งอาหารเพิ่ม',
    moveTable: 'ย้ายโต๊ะ',
    selectTargetTable: 'เลือกโต๊ะปลายทาง...',
    moveBtn: 'ย้าย',
    noOrdersOnTable: 'โต๊ะนี้ยังไม่มีออเดอร์',
    payCash: 'รับเงินสด',
    payPromptPay: 'รับโอน',
    orderingFor: 'สั่งอาหาร:',
    sendOrder: 'ส่งออเดอร์',
    // Kitchen
    pendingTab: 'กำลังทำ',
    servedTab: 'เสิร์ฟแล้ว',
    voiceOn: 'เสียงเรียกคิวเปิด',
    voiceOff: 'ปิดเสียง',
    noPendingOrders: 'ไม่มีออเดอร์ค้างในครัว 🎉',
    noServedOrders: 'ยังไม่มีรายการที่เสิร์ฟแล้ว',
    markServed: 'ทำเสร็จ / เสิร์ฟ',
    recallQueue: 'เรียกคิวซ้ำ',
    undo: 'ย้อนกลับ',
    confirmDeleteOrder: 'ต้องการยกเลิกและลบออเดอร์นี้ใช่หรือไม่?',
    // Manage
    tabMenu: 'เมนู & ราคา',
    tabStaff: 'พนักงาน PIN',
    tabQr: 'QR Code โต๊ะ',
    tabShop: 'ตั้งค่าร้าน',
    addNewMenu: 'เพิ่มเมนูใหม่',
    menuNamePlaceholder: 'ชื่อเมนู (ภาษาไทย)',
    pricePlaceholder: 'ราคา (บาท)',
    addMenuBtn: 'เพิ่มเมนู',
    isNoodleCheck: 'ให้ลูกค้าเลือกเส้น / ขนาด / ท็อปปิ้งได้',
    statusAvailable: 'เปิดขาย',
    statusSoldOut: 'หมด',
    addNewStaff: 'เพิ่มพนักงานใหม่',
    staffNamePlaceholder: 'ชื่อพนักงาน',
    pinPlaceholder: 'PIN 4 หลัก',
    roleStaff: 'พนักงาน (Staff)',
    roleManager: 'ผู้จัดการ (Manager)',
    addStaffBtn: 'เพิ่มพนักงาน',
    qrBaseLabel: 'ลิงก์หลักของ QR (สำหรับมือถือสแกน):',
    printAllQr: 'พิมพ์การ์ด QR ทุกโต๊ะ',
    scanToOrder: 'สแกนเพื่อสั่งอาหาร',
    saveImage: 'บันทึกรูป',
    shopSettingsTitle: 'ตั้งค่าร้านค้า & PromptPay',
    shopNameLabel: 'ชื่อร้าน',
    promptPayIdLabel: 'เบอร์ / เลข PromptPay',
    promptPayNameLabel: 'ชื่อบัญชี PromptPay',
    totalTablesLabel: 'จำนวนโต๊ะในร้าน',
    saveSettings: 'บันทึกการตั้งค่า',
    // Reports
    salesSummary: 'สรุปยอดขาย',
    selectedDateRevenue: 'ยอดขายวันที่เลือก',
    billsUnit: 'บิล',
    cashLabel: 'เงินสด',
    monthRevenue: 'ยอดรวมทั้งเดือน',
    dailySalesChart: 'ยอดขายรายวัน',
    topSellingItems: '🏆 เมนูขายดี',
    noSalesData: 'ยังไม่มีข้อมูลการขาย',
    bowlUnit: 'ชาม',
    recentPaidBills: 'บิลที่ชำระแล้วล่าสุด',
    noBillsToday: 'ยังไม่มีบิลในวันนี้',
  },
  en: {
    shopSubtitle: 'Vintage Boat Noodle',
    navPos: 'Tables / POS',
    navKitchen: 'Kitchen',
    navReports: 'Reports',
    navManage: 'Manage',
    navCustomer: 'Customer',
    installApp: 'Install App',
    logout: 'Logout',
    staffLoginTitle: 'Staff Login',
    enterPin: 'Enter 4-digit PIN',
    clear: 'Clear',
    backToOrder: 'Order Page',
    all: 'All',
    orderBtn: 'Order',
    bill: 'Bill',
    myBill: 'My Bill',
    noOrders: 'No orders yet',
    grandTotal: 'Grand Total',
    viewCart: 'View Cart',
    itemsUnit: 'items',
    cartTitle: '🛒 Your Cart',
    totalAmount: 'Total Amount',
    confirmOrder: 'Send Order to Kitchen',
    sending: 'Sending order...',
    takeaway: 'Takeaway',
    chooseTable: 'Table:',
    orderOrSelectTable: '🛍️ Order / Select Table',
    scanPromptPay: 'Scan to Pay via PromptPay',
    saveQr: 'Save QR Image',
    copyPromptPay: 'Copy Number',
    saveQrHint: '* Tap "Save QR Image" and open your banking app -> "Scan from Gallery", or ask staff at the counter.',
    queue: 'Queue',
    served: 'Served',
    cooking: 'Cooking',
    // Modal
    diningOption: 'Dining Option',
    dineIn: 'Dine-in',
    chooseNoodle: 'Choose Noodle',
    bowlSize: 'Bowl Size',
    chooseToppings: 'Choose Toppings',
    stewedBeefNote: '(Stewed Beef +5 THB)',
    specialRequests: 'Special Requests',
    noteToKitchen: 'Note to Kitchen',
    notePlaceholder: 'e.g. Less spicy, separate soup...',
    addToCart: 'Add to Cart',
    // POS
    openTables: 'Active Tables',
    tableUnit: 'tables',
    unpaidTotal: 'Unpaid Total',
    orderTakeaway: 'Takeaway Order',
    enableAlerts: 'Enable Alerts',
    alertsAndSoundOn: 'Alerts + Sound ON',
    soundMuted: 'Sound Muted',
    tableLayout: 'Tables & Takeaway Queues',
    available: 'Available',
    ordersCount: 'orders',
    totalLabel: 'Total',
    addOrder: 'Add Order',
    moveTable: 'Move Table',
    selectTargetTable: 'Select target table...',
    moveBtn: 'Move',
    noOrdersOnTable: 'No orders on this table',
    payCash: 'Cash',
    payPromptPay: 'PromptPay',
    orderingFor: 'Ordering:',
    sendOrder: 'Send Order',
    // Kitchen
    pendingTab: 'Cooking',
    servedTab: 'Served',
    voiceOn: 'Voice Alert ON',
    voiceOff: 'Sound OFF',
    noPendingOrders: 'No pending orders 🎉',
    noServedOrders: 'No served orders yet',
    markServed: 'Done / Serve',
    recallQueue: 'Call Again',
    undo: 'Undo',
    confirmDeleteOrder: 'Cancel and delete this order?',
    // Manage
    tabMenu: 'Menu & Price',
    tabStaff: 'Staff PIN',
    tabQr: 'Table QR',
    tabShop: 'Shop Settings',
    addNewMenu: 'Add New Menu Item',
    menuNamePlaceholder: 'Menu Name',
    pricePlaceholder: 'Price (THB)',
    addMenuBtn: 'Add Item',
    isNoodleCheck: 'Allow noodle / size / topping customization',
    statusAvailable: 'Available',
    statusSoldOut: 'Sold Out',
    addNewStaff: 'Add New Staff',
    staffNamePlaceholder: 'Staff Name',
    pinPlaceholder: '4-digit PIN',
    roleStaff: 'Staff',
    roleManager: 'Manager',
    addStaffBtn: 'Add Staff',
    qrBaseLabel: 'QR Base URL:',
    printAllQr: 'Print All QR Cards',
    scanToOrder: 'Scan to Order',
    saveImage: 'Save Image',
    shopSettingsTitle: 'Shop Settings & PromptPay',
    shopNameLabel: 'Shop Name',
    promptPayIdLabel: 'PromptPay Phone / ID',
    promptPayNameLabel: 'PromptPay Account Name',
    totalTablesLabel: 'Total Tables',
    saveSettings: 'Save Settings',
    // Reports
    salesSummary: 'Sales Summary',
    selectedDateRevenue: 'Selected Date Sales',
    billsUnit: 'bills',
    cashLabel: 'Cash',
    monthRevenue: 'Monthly Revenue',
    dailySalesChart: 'Daily Sales',
    topSellingItems: '🏆 Top Selling Items',
    noSalesData: 'No sales data yet',
    bowlUnit: 'bowls',
    recentPaidBills: 'Recent Paid Bills',
    noBillsToday: 'No bills today',
  },
  my: {
    shopSubtitle: 'ရှေးဟောင်းလှေခေါက်ဆွဲ',
    navPos: 'စားပွဲ / POS',
    navKitchen: 'မီးဖိုချောင်',
    navReports: 'ရောင်းအား',
    navManage: 'ဆိုင်စီမံ',
    navCustomer: 'မှာယူရန်',
    installApp: 'App သွင်းရန်',
    logout: 'ထွက်မည်',
    staffLoginTitle: 'ဝန်ထမ်းဝင်ရန်',
    enterPin: 'PIN ဂဏန်း ၄ လုံးထည့်ပါ',
    clear: 'ဖျက်',
    backToOrder: 'မှာယူမှုစာမျက်နှာ',
    all: 'အားလုံး',
    orderBtn: 'မှာမည်',
    bill: 'ဘေလ်',
    myBill: 'ကျွန်ုပ်၏ဘေလ်',
    noOrders: 'မှာယူထားသည်မရှိသေးပါ',
    grandTotal: 'စုစုပေါင်းကျသင့်ငွေ',
    viewCart: 'ခြင်းတောင်းကြည့်ရန်',
    itemsUnit: 'မျိုး',
    cartTitle: '🛒 ခြင်းတောင်း',
    totalAmount: 'စုစုပေါင်း',
    confirmOrder: 'မီးဖိုချောင်သို့ပို့မည်',
    sending: 'ပို့နေသည်...',
    takeaway: 'ပါဆယ်',
    chooseTable: 'စားပွဲရွေးရန်:',
    orderOrSelectTable: '🛍️ မှာယူရန် / စားပွဲရွေးရန်',
    scanPromptPay: 'PromptPay ဖြင့်ငွေချေရန်',
    saveQr: 'QR ပုံသိမ်းရန်',
    copyPromptPay: 'ဖုန်းနံပါတ်ကူးရန်',
    saveQrHint: '* "QR ပုံသိမ်းရန်" ကိုနှိပ်ပြီး ဘဏ် App မှ Scan ဖတ်နိုင်ပါသည်။',
    queue: 'တန်းစီ',
    served: 'ပို့ပြီး',
    cooking: 'ချက်နေသည်',
    // Modal
    diningOption: 'စားသုံးမည့်ပုံစံ',
    dineIn: 'ဆိုင်မှာစား',
    chooseNoodle: 'ခေါက်ဆွဲအမျိုးအစား',
    bowlSize: 'ပန်းကန်အရွယ်',
    chooseToppings: 'အပိုထည့်စရာ',
    stewedBeefNote: '(အမဲနှပ် +5 ဘတ်)',
    specialRequests: 'မထည့်လိုသည်များ',
    noteToKitchen: 'မီးဖိုချောင်သို့မှတ်ချက်',
    notePlaceholder: 'ဥပမာ - အစပ်လျှော့, အရည်ခွဲ...',
    addToCart: 'ခြင်းထဲထည့်မည်',
    // POS
    openTables: 'ဖွင့်ထားသောစားပွဲ',
    tableUnit: 'ဝိုင်း',
    unpaidTotal: 'မရှင်းရသေးငွေ',
    orderTakeaway: 'ပါဆယ်မှာရန်',
    enableAlerts: 'အသိပေးချက်ဖွင့်ရန်',
    alertsAndSoundOn: 'အသိပေး + အသံဖွင့်ထားသည်',
    soundMuted: 'အသံခေတ္တပိတ်ထားသည်',
    tableLayout: 'စားပွဲများနှင့် ပါဆယ်တန်းစီ',
    available: 'လွတ်',
    ordersCount: 'အော်ဒါ',
    totalLabel: 'စုစုပေါင်း',
    addOrder: 'ထပ်မှာမည်',
    moveTable: 'စားပွဲပြောင်းရန်',
    selectTargetTable: 'ပြောင်းမည့်စားပွဲရွေးပါ...',
    moveBtn: 'ပြောင်း',
    noOrdersOnTable: 'ဤစားပွဲတွင် အော်ဒါမရှိသေးပါ',
    payCash: 'ငွေသား',
    payPromptPay: 'ငွေလွှဲ',
    orderingFor: 'မှာယူနေသည်:',
    sendOrder: 'အော်ဒါပို့မည်',
    // Kitchen
    pendingTab: 'ချက်နေသည်',
    servedTab: 'ပို့ပြီး',
    voiceOn: 'အသံဖွင့်ထား',
    voiceOff: 'အသံပိတ်ထား',
    noPendingOrders: 'ချက်ရန်ကျန်သောအော်ဒါမရှိပါ 🎉',
    noServedOrders: 'ပို့ပြီးသားအော်ဒါမရှိသေးပါ',
    markServed: 'ပြီးပြီ / ပို့မည်',
    recallQueue: 'ထပ်ခေါ်မည်',
    undo: 'နောက်ပြန်',
    confirmDeleteOrder: 'ဤအော်ဒါကို ပယ်ဖျက်လိုပါသလား?',
    // Manage
    tabMenu: 'မီနူးနှင့်ဈေးနှုန်း',
    tabStaff: 'ဝန်ထမ်း PIN',
    tabQr: 'စားပွဲ QR',
    tabShop: 'ဆိုင်ဆက်တင်',
    addNewMenu: 'မီနူးအသစ်ထည့်ရန်',
    menuNamePlaceholder: 'မီနူးအမည်',
    pricePlaceholder: 'ဈေးနှုန်း (ဘတ်)',
    addMenuBtn: 'ထည့်မည်',
    isNoodleCheck: 'ခေါက်ဆွဲ / အရွယ် / အပို ရွေးခွင့်ပြုမည်',
    statusAvailable: 'ရောင်းမည်',
    statusSoldOut: 'ကုန်ပြီ',
    addNewStaff: 'ဝန်ထမ်းအသစ်ထည့်ရန်',
    staffNamePlaceholder: 'ဝန်ထမ်းအမည်',
    pinPlaceholder: 'PIN ၄ လုံး',
    roleStaff: 'ဝန်ထမ်း (Staff)',
    roleManager: 'မန်နေဂျာ (Manager)',
    addStaffBtn: 'ထည့်မည်',
    qrBaseLabel: 'QR အတွက် ပင်မလင့်ခ်:',
    printAllQr: 'QR ကတ်အားလုံးပရင့်ထုတ်ရန်',
    scanToOrder: 'မှာယူရန် Scan ဖတ်ပါ',
    saveImage: 'ပုံသိမ်းရန်',
    shopSettingsTitle: 'ဆိုင်ဆက်တင် & PromptPay',
    shopNameLabel: 'ဆိုင်အမည်',
    promptPayIdLabel: 'PromptPay ဖုန်း / နံပါတ်',
    promptPayNameLabel: 'PromptPay အကောင့်အမည်',
    totalTablesLabel: 'စားပွဲအရေအတွက်',
    saveSettings: 'သိမ်းဆည်းမည်',
    // Reports
    salesSummary: 'ရောင်းအားအနှစ်ချုပ်',
    selectedDateRevenue: 'ရွေးထားသောနေ့ရောင်းအား',
    billsUnit: 'ဘေလ်',
    cashLabel: 'ငွေသား',
    monthRevenue: 'တစ်လလုံးရောင်းအား',
    dailySalesChart: 'နေ့စဉ်ရောင်းအား',
    topSellingItems: '🏆 ရောင်းအားအကောင်းဆုံး',
    noSalesData: 'ရောင်းအားအချက်အလက်မရှိသေးပါ',
    bowlUnit: 'ပန်းကန်',
    recentPaidBills: 'နောက်ဆုံးငွေရှင်းပြီးဘေလ်များ',
    noBillsToday: 'ယနေ့ဘေလ်မရှိသေးပါ',
  },
} as const;
