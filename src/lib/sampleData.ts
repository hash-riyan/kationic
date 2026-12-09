import { DEFAULT_SETTINGS, type Customer, type InventoryBatch, type Invoice, type MessageLog, type Payment, type StoreSettings } from './types';
import { isoDay, uuid } from './utils';

export interface SampleDataset {
  settings: StoreSettings;
  batches: InventoryBatch[];
  customers: Customer[];
  invoices: Invoice[];
  payments: Payment[];
  messages: MessageLog[];
}

interface SeedBatchDef {
  itemName: string;
  grade: string;
  batchNo: string;
  quantity: number;
  storageLocation: string;
  salePrice: number;
}

const LOCATIONS = ['Multi-locations A', 'Multi-locations B', 'Multi-locations C'];

function ts(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/** Builds a fully consistent sample store: balances = Σ(credit invoices) − Σ(payments). */
export function buildSampleDataset(): SampleDataset {
  const settings: StoreSettings = {
    ...DEFAULT_SETTINGS,
    businessName: 'Kationic Agri Center',
    city: 'Tehsil Kamalia',
    phone: '0300-1234567',
    receiptFooter: 'Thank you for shopping with Kationic Agri Center — Feed the Soil, Feed the Nation!',
  };

  const batchDefs: SeedBatchDef[] = [
    { itemName: 'Urea', grade: '46% Nitrogen', batchNo: 'B-2601', quantity: 140, storageLocation: LOCATIONS[0], salePrice: 8250 },
    { itemName: 'Urea', grade: '46% Nitrogen', batchNo: 'B-2602', quantity: 12, storageLocation: LOCATIONS[1], salePrice: 8250 },
    { itemName: 'DAP', grade: '18-46-0', batchNo: 'B-2611', quantity: 96, storageLocation: LOCATIONS[0], salePrice: 11900 },
    { itemName: 'DAP', grade: '18-46-0', batchNo: 'B-2612', quantity: 9, storageLocation: LOCATIONS[2], salePrice: 11950 },
    { itemName: 'NP', grade: '22-22-0', batchNo: 'B-2620', quantity: 74, storageLocation: LOCATIONS[1], salePrice: 10400 },
    { itemName: 'SOP', grade: '0-0-50', batchNo: 'B-2630', quantity: 41, storageLocation: LOCATIONS[1], salePrice: 19800 },
    { itemName: 'MOP', grade: '0-0-60', batchNo: 'B-2640', quantity: 15, storageLocation: LOCATIONS[0], salePrice: 17600 },
    { itemName: 'NPK', grade: '20-20-20', batchNo: 'B-2650', quantity: 28, storageLocation: LOCATIONS[2], salePrice: 14300 },
    { itemName: 'Zinc Sulphate', grade: '21%', batchNo: 'B-2660', quantity: 8, storageLocation: LOCATIONS[2], salePrice: 3900 },
    { itemName: 'CAN', grade: '26% Nitrogen', batchNo: 'B-2670', quantity: 55, storageLocation: LOCATIONS[0], salePrice: 7700 },
  ];

  const batches: InventoryBatch[] = batchDefs.map((b, i) => ({
    id: `sb-${i + 1}-${uuid()}`,
    itemName: b.itemName,
    grade: b.grade,
    batchNo: b.batchNo,
    quantity: b.quantity,
    storageLocation: b.storageLocation,
    salePrice: b.salePrice,
    createdAt: ts(20, 9, 0),
  }));

  const customerDefs = [
    { fullName: 'Muhammad Aslam', phone: '0300-1234567', village: 'Chak 238 / GB', creditLimit: null as number | null },
    { fullName: 'Haji Ghulam Rasool', phone: '0301-7654321', village: 'Chak 244 / GB', creditLimit: 250000 },
    { fullName: 'Rana Tariq Mehmood', phone: '0333-2223344', village: 'Kotli Peer', creditLimit: 80000 },
    { fullName: 'Bilal Ahmad', phone: '0345-9998877', village: 'Village Mari', creditLimit: null },
    { fullName: 'Muhammad Ilyas', phone: '0312-4567890', village: 'Chak 251 / GB', creditLimit: null },
    { fullName: 'Chaudhry Nazir', phone: '0308-5556677', village: 'Tehsil Kamalia', creditLimit: 120000 },
    { fullName: 'Allah Ditta', phone: '0321-8887766', village: 'Village Basti Malook', creditLimit: null },
    { fullName: 'Farhan Qadir', phone: '0335-1112233', village: 'Chak 267 / GB', creditLimit: 60000 },
  ];

  const customers: Customer[] = customerDefs.map((c, i) => ({
    id: `sc-${i + 1}-${uuid()}`,
    fullName: c.fullName,
    phone: c.phone,
    village: c.village,
    creditLimit: c.creditLimit,
    balance: 0,
    status: 'Active',
    createdAt: ts(20, 9, 30),
  }));

  let seq = 1041;
  const invoices: Invoice[] = [];

  function makeInvoice(
    daysAgo: number,
    hour: number,
    minute: number,
    customer: Customer | null,
    lines: Array<{ batch: number; qty: number }>,
    mode: Invoice['paymentMode'],
    cashPart?: number,
  ): Invoice {
    const items = lines.map((l) => {
      const b = batches[l.batch];
      const qty = l.qty;
      return {
        batchId: b.id,
        itemName: b.itemName,
        grade: b.grade,
        batchNo: b.batchNo,
        qty,
        unitPrice: b.salePrice,
        lineTotal: qty * b.salePrice,
        storageLocation: b.storageLocation,
      };
    });
    const subtotal = items.reduce((s, it) => s + it.lineTotal, 0);
    const taxAmount = Math.round((subtotal * settings.gstRate) / 100);
    const total = subtotal + taxAmount;
    let cashAmount = 0;
    let creditAmount = 0;
    if (mode === 'Cash') cashAmount = total;
    else if (mode === 'Credit') creditAmount = total;
    else {
      cashAmount = cashPart ?? Math.round(total / 2);
      creditAmount = total - cashAmount;
    }
    const inv: Invoice = {
      id: `si-${seq}-${uuid()}`,
      invoiceNo: `${settings.invoicePrefix}${seq}`,
      customerId: customer ? customer.id : null,
      customerName: customer ? customer.fullName : 'Walk-in Cash Customer',
      date: isoDay(new Date(new Date().getTime() - daysAgo * 86400000)),
      items,
      subtotal,
      taxRate: settings.gstRate,
      taxAmount,
      total,
      paymentMode: mode,
      cashAmount,
      creditAmount,
      createdAt: ts(daysAgo, hour, minute),
    };
    seq += 1;
    invoices.push(inv);
    return inv;
  }

  // Today
  makeInvoice(0, 9, 15, null, [{ batch: 0, qty: 4 }, { batch: 2, qty: 2 }], 'Cash');
  makeInvoice(0, 10, 40, customers[0], [{ batch: 2, qty: 3 }, { batch: 6, qty: 2 }], 'Credit');
  makeInvoice(0, 12, 5, customers[4], [{ batch: 9, qty: 2 }], 'Split', 6000);
  makeInvoice(0, 13, 50, null, [{ batch: 0, qty: 2 }, { batch: 4, qty: 1 }], 'Cash');
  // Yesterday
  makeInvoice(1, 10, 20, customers[1], [{ batch: 3, qty: 4 }, { batch: 5, qty: 2 }], 'Credit');
  makeInvoice(1, 15, 30, null, [{ batch: 0, qty: 5 }], 'Cash');
  // 2 days ago
  makeInvoice(2, 9, 50, customers[7], [{ batch: 7, qty: 2 }], 'Credit');
  makeInvoice(2, 14, 10, null, [{ batch: 2, qty: 2 }], 'Cash');
  // 3 days ago
  makeInvoice(3, 11, 0, customers[0], [{ batch: 0, qty: 3 }], 'Credit');
  // 4 days ago
  makeInvoice(4, 10, 45, customers[2], [{ batch: 4, qty: 4 }, { batch: 8, qty: 5 }], 'Credit');
  makeInvoice(4, 16, 15, null, [{ batch: 9, qty: 3 }], 'Cash');
  // 5 days ago
  makeInvoice(5, 12, 30, customers[5], [{ batch: 5, qty: 3 }, { batch: 6, qty: 4 }], 'Split', 40000);
  // 6 days ago
  makeInvoice(6, 9, 40, null, [{ batch: 0, qty: 6 }], 'Cash');
  makeInvoice(6, 15, 20, customers[1], [{ batch: 2, qty: 5 }], 'Credit');
  // 8 days ago
  makeInvoice(8, 10, 10, customers[3], [{ batch: 9, qty: 4 }], 'Cash');
  // 9 days ago
  makeInvoice(9, 11, 30, customers[6], [{ batch: 7, qty: 3 }], 'Credit');

  const payments: Payment[] = [
    { id: uuid(), customerId: customers[0].id, customerName: customers[0].fullName, amount: 30000, method: 'Cash', note: 'Part settlement against credit invoices', date: isoDay(new Date(new Date().getTime() - 2 * 86400000)), createdAt: ts(2, 10, 0) },
    { id: uuid(), customerId: customers[1].id, customerName: customers[1].fullName, amount: 50000, method: 'Bank Transfer', note: 'After first DAP lift', date: isoDay(new Date(new Date().getTime() - 1 * 86400000)), createdAt: ts(1, 12, 30) },
    { id: uuid(), customerId: customers[4].id, customerName: customers[4].fullName, amount: 8000, method: 'Cash', note: 'Counter collection', date: isoDay(new Date()), createdAt: ts(0, 11, 20) },
    { id: uuid(), customerId: customers[7].id, customerName: customers[7].fullName, amount: 5000, method: 'Cash', note: 'Weekly settlement', date: isoDay(new Date(new Date().getTime() - 4 * 86400000)), createdAt: ts(4, 14, 0) },
    { id: uuid(), customerId: customers[2].id, customerName: customers[2].fullName, amount: 20000, method: 'Online', note: 'Mobile wallet transfer', date: isoDay(new Date(new Date().getTime() - 6 * 86400000)), createdAt: ts(6, 9, 45) },
    { id: uuid(), customerId: customers[0].id, customerName: customers[0].fullName, amount: 25000, method: 'Cash', note: 'Urea settlement', date: isoDay(new Date(new Date().getTime() - 3 * 86400000)), createdAt: ts(3, 15, 10) },
  ];

  // Keep balances exactly consistent: balance = Σ creditAmount − Σ payments
  for (const c of customers) {
    const credited = invoices.filter((i) => i.customerId === c.id).reduce((s, i) => s + i.creditAmount, 0);
    const paid = payments.filter((p) => p.customerId === c.id).reduce((s, p) => s + p.amount, 0);
    c.balance = credited - paid;
  }

  const c2 = customers[0];
  const messages: MessageLog[] = [
    {
      id: uuid(),
      customerId: c2.id,
      customerName: c2.fullName,
      templateKey: 'paymentDue',
      channel: 'WhatsApp',
      body: `Dear ${c2.fullName}, this is a payment reminder from ${settings.businessName}. Your outstanding credit balance is ${c2.balance.toLocaleString()}. Kindly settle at your earliest convenience.`,
      sentAt: ts(1, 17, 0),
    },
    {
      id: uuid(),
      customerId: customers[1].id,
      customerName: customers[1].fullName,
      templateKey: 'receiptConf',
      channel: 'WhatsApp',
      body: `Dear ${customers[1].fullName}, thank you for your purchase at ${settings.businessName}. Your invoice ${settings.invoicePrefix}1045 has been recorded successfully.`,
      sentAt: ts(1, 10, 45),
    },
    {
      id: uuid(),
      customerId: customers[3].id,
      customerName: customers[3].fullName,
      templateKey: 'stockAlert',
      channel: 'SMS',
      body: `Seasonal Stock Alert from ${settings.businessName}: fresh arrivals of Urea 46%, DAP and NPK are now available at competitive rates. Visit us soon.`,
      sentAt: ts(3, 9, 30),
    },
  ];

  return { settings, batches, customers, invoices, payments, messages };
}
