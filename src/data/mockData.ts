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

export const mockKpiData: KpiData = {
  todaySales: {
    amount: "PKR 145,200",
    changePercentage: "+12.4% vs yesterday"
  },
  stockValue: {
    amount: "PKR 2,450,000",
    subtext: "→ Track Quantity & Batch"
  },
  lowStockAlerts: {
    count: 4
  },
  creditKhata: {
    amount: "PKR 89,300",
    subtext: "Credit sales and outstanding customer accounts"
  }
};

export const mockInventory: BatchItem[] = [
  {
    id: "1",
    itemAndGrade: "Urea 46%",
    batchNo: "2020001",
    quantityBags: 20,
    storageLocation: "Multi-locations A",
    priceList: "Price List",
    status: "Running"
  },
  {
    id: "2",
    itemAndGrade: "DAP",
    batchNo: "2022022",
    quantityBags: 10,
    storageLocation: "Multi-locations, B",
    priceList: "PK30,000",
    status: "Running"
  },
  {
    id: "3",
    itemAndGrade: "DAP",
    batchNo: "2022024",
    quantityBags: 10,
    storageLocation: "Multi-locations, A",
    priceList: "PK30,000",
    status: "Active"
  },
  {
    id: "4",
    itemAndGrade: "NP",
    batchNo: "2022029",
    quantityBags: 10,
    storageLocation: "Multi-locations, A",
    priceList: "Price List",
    status: "Active"
  },
  {
    id: "5",
    itemAndGrade: "NP",
    batchNo: "2032012",
    quantityBags: 200,
    storageLocation: "Multi-locations, B",
    priceList: "PK30,000",
    status: "Active"
  },
  {
    id: "6",
    itemAndGrade: "SOP",
    batchNo: "2032004",
    quantityBags: 20,
    storageLocation: "Multi-locations, A",
    priceList: "Price List",
    status: "Active"
  },
  {
    id: "7",
    itemAndGrade: "SOP",
    batchNo: "2032007",
    quantityBags: 10,
    storageLocation: "Multi-locations, B",
    priceList: "Price List",
    status: "Active"
  },
  {
    id: "8",
    itemAndGrade: "SOP",
    batchNo: "2032003",
    quantityBags: 10,
    storageLocation: "Multi-locations, B",
    priceList: "PK20,000",
    status: "Active"
  }
];

export const mockCartItems: CartItem[] = [
  {
    id: "c1",
    name: "Sona Urea (46%)",
    bags: 20,
    unitPrice: 2625,
    imageBg: "bg-emerald-100",
    hasTag: true
  },
  {
    id: "c2",
    name: "DAP Fertilizer",
    bags: 10,
    unitPrice: 3000,
    imageBg: "bg-amber-100",
    hasTag: false
  }
];

export const mockCustomers: CustomerItem[] = [
  {
    id: "cust-1",
    name: "Chaudhry Tariq Gujjar",
    phone: "923001234567",
    village: "Chak 42-JB, Faisalabad",
    creditLimit: 250000,
    currentBalance: 45000,
    lastPaymentDate: "2026-11-08",
    status: "Active"
  },
  {
    id: "cust-2",
    name: "Mian Aslam Rasheed",
    phone: "923217654321",
    village: "Kot Radha Kishan, Kasur",
    creditLimit: 500000,
    currentBalance: 89300,
    lastPaymentDate: "2026-11-01",
    status: "Active"
  },
  {
    id: "cust-3",
    name: "Malik Farooq Awan",
    phone: "923339876543",
    village: "Bhalwal Sharif, Sargodha",
    creditLimit: 150000,
    currentBalance: 0,
    lastPaymentDate: "2026-11-10",
    status: "Active"
  },
  {
    id: "cust-4",
    name: "Haji Munir Ahmad",
    phone: "923456789012",
    village: "Depalpur Road, Okara",
    creditLimit: 300000,
    currentBalance: 125000,
    lastPaymentDate: "2026-10-25",
    status: "Overdue"
  }
];
