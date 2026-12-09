// Kationic — shared domain types

export type PaymentMode = 'Cash' | 'Credit' | 'Split';
export type CustomerStatus = 'Active' | 'Inactive' | 'Blocked';
export type PaymentMethod = 'Cash' | 'Bank Transfer' | 'Online';
export type MessageChannel = 'WhatsApp' | 'SMS';

export interface StoreSettings {
  businessName: string;
  city: string;
  phone: string;
  gstRate: number;
  currency: string;
  invoicePrefix: string;
  lowStockThreshold: number;
  receiptFooter: string;
  creditDefaultCap: number;
  overdueGraceDays: number;
  riskThresholdPct: number;
  seasonalMultiplier: number;
  strictEnforcement: boolean;
}

export const DEFAULT_SETTINGS: StoreSettings = {
  businessName: 'Kationic Fertilizer Store',
  city: '',
  phone: '',
  gstRate: 0,
  currency: 'PKR (Rs)',
  invoicePrefix: 'KAT-',
  lowStockThreshold: 15,
  receiptFooter: 'Thank you for your business!',
  creditDefaultCap: 150000,
  overdueGraceDays: 30,
  riskThresholdPct: 75,
  seasonalMultiplier: 1.0,
  strictEnforcement: false,
};

export interface InventoryBatch {
  id: string;
  itemName: string;
  grade: string;
  batchNo: string;
  quantity: number;
  storageLocation: string;
  salePrice: number;
  createdAt: string;
}

export interface Customer {
  id: string;
  fullName: string;
  phone: string;
  village: string;
  creditLimit: number | null; // null => tenant default cap applies
  balance: number;
  status: CustomerStatus;
  createdAt: string;
}

export interface InvoiceItem {
  batchId: string;
  itemName: string;
  grade: string;
  batchNo: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  storageLocation: string;
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  customerId: string | null;
  customerName: string;
  date: string; // yyyy-mm-dd (local)
  items: InvoiceItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  paymentMode: PaymentMode;
  cashAmount: number;
  creditAmount: number;
  createdAt: string; // full ISO timestamp
}

export interface Payment {
  id: string;
  customerId: string;
  customerName: string;
  amount: number;
  method: PaymentMethod;
  note: string;
  date: string; // yyyy-mm-dd (local)
  createdAt: string;
}

export interface MessageLog {
  id: string;
  customerId: string | null;
  customerName: string;
  templateKey: string;
  channel: MessageChannel;
  body: string;
  sentAt: string;
}

export type RouteName =
  | 'dashboard'
  | 'dash-sales'
  | 'dash-stock'
  | 'dash-lowstock'
  | 'dash-credit'
  | 'inventory'
  | 'pos'
  | 'credit'
  | 'customers'
  | 'customer-detail'
  | 'messaging'
  | 'reports'
  | 'daily-mis'
  | 'settings';

export interface Route {
  name: RouteName;
  customerId?: string; // for customer-detail
  presetRecipientId?: string; // for messaging
}

export interface PartyAging {
  customerId: string;
  name: string;
  phone: string;
  village: string;
  balance: number;
  current: number;
  overdue1_30: number;
  overdue31_60: number;
  overdue60plus: number;
  oldestUnpaidDays: number | null;
}

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

export interface SessionInfo {
  userId: string;
  email: string;
  live: boolean; // true = Supabase session, false = local demo
}
