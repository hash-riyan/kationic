import { DEFAULT_SETTINGS, type Customer, type InventoryBatch, type Invoice, type MessageLog, type Payment, type StoreSettings } from '../types';
import { buildSampleDataset, type SampleDataset } from '../sampleData';
import type { BatchQtyDelta, DataRepo } from './repo';

interface LocalDB {
  settings: StoreSettings;
  batches: InventoryBatch[];
  customers: Customer[];
  invoices: Invoice[];
  payments: Payment[];
  messages: MessageLog[];
}

function storageKey(userId: string): string {
  return `kationic.local.v1:${userId}`;
}

function emptyDB(): LocalDB {
  return {
    settings: { ...DEFAULT_SETTINGS },
    batches: [],
    customers: [],
    invoices: [],
    payments: [],
    messages: [],
  };
}

export class LocalRepo implements DataRepo {
  readonly mode = 'local' as const;

  constructor(readonly userId: string) {}

  private read(): LocalDB {
    try {
      const raw = localStorage.getItem(storageKey(this.userId));
      if (!raw) {
        const seeded = buildSampleDataset();
        this.write(seeded);
        return seeded;
      }
      const parsed = JSON.parse(raw) as Partial<LocalDB>;
      return {
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
        batches: parsed.batches ?? [],
        customers: parsed.customers ?? [],
        invoices: parsed.invoices ?? [],
        payments: parsed.payments ?? [],
        messages: parsed.messages ?? [],
      };
    } catch {
      return emptyDB();
    }
  }

  private write(db: LocalDB): void {
    try {
      localStorage.setItem(storageKey(this.userId), JSON.stringify(db));
    } catch {
      // Storage full / unavailable — local mode is best-effort.
    }
  }

  private mutate<T>(fn: (db: LocalDB) => T): T {
    const db = this.read();
    const out = fn(db);
    this.write(db);
    return out;
  }

  async getSettings(): Promise<StoreSettings> {
    return this.read().settings;
  }

  async saveSettings(s: StoreSettings): Promise<void> {
    this.mutate((db) => {
      db.settings = { ...s };
    });
  }

  async listBatches(): Promise<InventoryBatch[]> {
    return this.read().batches;
  }

  async upsertBatch(b: InventoryBatch): Promise<void> {
    this.mutate((db) => {
      const i = db.batches.findIndex((x) => x.id === b.id);
      if (i >= 0) db.batches[i] = b;
      else db.batches.unshift(b);
    });
  }

  async deleteBatch(id: string): Promise<void> {
    this.mutate((db) => {
      db.batches = db.batches.filter((x) => x.id !== id);
    });
  }

  async adjustAllPrices(delta: number): Promise<number> {
    return this.mutate((db) => {
      let count = 0;
      for (const b of db.batches) {
        b.salePrice = Math.max(0, Math.round((b.salePrice + delta) * 100) / 100);
        count += 1;
      }
      return count;
    });
  }

  async listCustomers(): Promise<Customer[]> {
    return this.read().customers;
  }

  async upsertCustomer(c: Customer): Promise<void> {
    this.mutate((db) => {
      const i = db.customers.findIndex((x) => x.id === c.id);
      if (i >= 0) db.customers[i] = c;
      else db.customers.unshift(c);
    });
  }

  async deleteCustomer(id: string): Promise<void> {
    this.mutate((db) => {
      db.customers = db.customers.filter((x) => x.id !== id);
    });
  }

  async listInvoices(): Promise<Invoice[]> {
    return this.read().invoices;
  }

  async createInvoice(inv: Invoice, deltas: BatchQtyDelta[], customerId: string | null, newBalance: number | undefined): Promise<void> {
    this.mutate((db) => {
      db.invoices.unshift(inv);
      for (const d of deltas) {
        const b = db.batches.find((x) => x.id === d.id);
        if (b) b.quantity = d.newQty;
      }
      if (customerId && newBalance !== undefined) {
        const c = db.customers.find((x) => x.id === customerId);
        if (c) c.balance = newBalance;
      }
    });
  }

  async listPayments(): Promise<Payment[]> {
    return this.read().payments;
  }

  async createPayment(p: Payment, customerId: string, newBalance: number): Promise<void> {
    this.mutate((db) => {
      db.payments.unshift(p);
      const c = db.customers.find((x) => x.id === customerId);
      if (c) c.balance = newBalance;
    });
  }

  async listMessages(): Promise<MessageLog[]> {
    return this.read().messages;
  }

  async createMessage(m: MessageLog): Promise<void> {
    this.mutate((db) => {
      db.messages.unshift(m);
    });
  }

  async importDataset(ds: SampleDataset): Promise<void> {
    this.write({
      settings: ds.settings,
      batches: ds.batches,
      customers: ds.customers,
      invoices: ds.invoices,
      payments: ds.payments,
      messages: ds.messages,
    });
  }
}
