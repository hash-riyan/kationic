export interface BatchItem {
  id: string;
  itemAndGrade: string;
  batchNo: string;
  quantityBags: number;
  storageLocation: string;
  priceList: string;
  status: 'Running' | 'Active' | 'Low Stock' | 'Expired' | 'Consumed';
  productId?: string;
}

export interface CartItem {
  id: string;
  name: string;
  grade?: string;
  bags: number;
  unitPrice: number;
  imageBg: string;
  hasTag?: boolean;
  batchId?: string;
  productId?: string;
  batchNo?: string;
}

export interface KpiData {
  todaySales: {
    amount: string;
    changePercentage: string;
  };
  stockValue: {
    amount: string;
    subtext: string;
  };
  lowStockAlerts: {
    count: number;
  };
  creditKhata: {
    amount: string;
    subtext: string;
  };
}
