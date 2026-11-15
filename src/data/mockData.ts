import { BatchItem, CartItem, KpiData } from '../types';

export interface CustomerItem {
  id: string;
  name: string;
  phone: string;
  village: string;
  creditLimit: number;
  currentBalance: number;
  lastPaymentDate?: string;
  status: 'Active' | 'Blocked' | 'Overdue';
}

// Default clean initial baseline for new tenants
export const mockKpiData: KpiData = {
  todaySales: {
    amount: "PKR 0",
    changePercentage: "0%"
  },
  stockValue: {
    amount: "PKR 0",
    subtext: "→ Track Quantity & Batch"
  },
  lowStockAlerts: {
    count: 0
  },
  creditKhata: {
    amount: "PKR 0",
    subtext: "Active customer receivables ledger"
  }
};

// No hardcoded sample inventory — strictly user-owned records
export const mockInventory: BatchItem[] = [];

// No sample cart items
export const mockCartItems: CartItem[] = [];

// No sample customer accounts — strictly user-owned records
export const mockCustomers: CustomerItem[] = [];
