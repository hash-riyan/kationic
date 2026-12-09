import type { SampleDataset } from '../sampleData';
import type { Customer, InventoryBatch, Invoice, MessageLog, Payment, StoreSettings } from '../types';

export interface BatchQtyDelta {
  id: string;
  newQty: number;
}

/**
 * Single data-access contract used by the whole app.
 * Two implementations: SupabaseRepo (cloud, multi-tenant via RLS) and LocalRepo (offline demo).
 */
export interface DataRepo {
  readonly mode: 'supabase' | 'local';
  readonly userId: string;

  getSettings(): Promise<StoreSettings>;
  saveSettings(s: StoreSettings): Promise<void>;

  listBatches(): Promise<InventoryBatch[]>;
  upsertBatch(b: InventoryBatch): Promise<void>;
  deleteBatch(id: string): Promise<void>;
  adjustAllPrices(delta: number): Promise<number>;

  listCustomers(): Promise<Customer[]>;
  upsertCustomer(c: Customer): Promise<void>;
  deleteCustomer(id: string): Promise<void>;

  listInvoices(): Promise<Invoice[]>;
  createInvoice(inv: Invoice, deltas: BatchQtyDelta[], customerId: string | null, newBalance: number | undefined): Promise<void>;

  listPayments(): Promise<Payment[]>;
  createPayment(p: Payment, customerId: string, newBalance: number): Promise<void>;

  listMessages(): Promise<MessageLog[]>;
  createMessage(m: MessageLog): Promise<void>;

  importDataset(ds: SampleDataset): Promise<void>;
}

import { SupabaseRepo } from './supabaseRepo';
import { LocalRepo } from './localRepo';

export function createRepo(userId: string, live: boolean): DataRepo {
  return live ? new SupabaseRepo(userId) : new LocalRepo(userId);
}
