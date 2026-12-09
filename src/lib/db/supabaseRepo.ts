import { supabase } from '../supabaseClient';
import { DEFAULT_SETTINGS, type Customer, type InventoryBatch, type Invoice, type MessageLog, type Payment, type StoreSettings } from '../types';
import type { SampleDataset } from '../sampleData';
import type { BatchQtyDelta, DataRepo } from './repo';

/* eslint-disable @typescript-eslint/no-explicit-any */

function num(v: any, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function mapSettings(r: any): StoreSettings {
  return {
    businessName: r.business_name ?? DEFAULT_SETTINGS.businessName,
    city: r.city ?? '',
    phone: r.phone ?? '',
    gstRate: num(r.gst_rate),
    currency: r.currency ?? DEFAULT_SETTINGS.currency,
    invoicePrefix: r.invoice_prefix ?? DEFAULT_SETTINGS.invoicePrefix,
    lowStockThreshold: Math.round(num(r.low_stock_threshold, DEFAULT_SETTINGS.lowStockThreshold)),
    receiptFooter: r.receipt_footer ?? DEFAULT_SETTINGS.receiptFooter,
    creditDefaultCap: num(r.credit_default_cap, DEFAULT_SETTINGS.creditDefaultCap),
    overdueGraceDays: Math.round(num(r.overdue_grace_days, DEFAULT_SETTINGS.overdueGraceDays)),
    riskThresholdPct: Math.round(num(r.risk_threshold_pct, DEFAULT_SETTINGS.riskThresholdPct)),
    seasonalMultiplier: num(r.seasonal_multiplier, 1),
    strictEnforcement: Boolean(r.strict_enforcement),
  };
}

function settingsRow(s: StoreSettings, userId: string) {
  return {
    user_id: userId,
    business_name: s.businessName,
    city: s.city,
    phone: s.phone,
    gst_rate: s.gstRate,
    currency: s.currency,
    invoice_prefix: s.invoicePrefix,
    low_stock_threshold: s.lowStockThreshold,
    receipt_footer: s.receiptFooter,
    credit_default_cap: s.creditDefaultCap,
    overdue_grace_days: s.overdueGraceDays,
    risk_threshold_pct: s.riskThresholdPct,
    seasonal_multiplier: s.seasonalMultiplier,
    strict_enforcement: s.strictEnforcement,
    updated_at: new Date().toISOString(),
  };
}

function mapBatch(r: any): InventoryBatch {
  return {
    id: r.id as string,
    itemName: r.item_name ?? '',
    grade: r.grade ?? '',
    batchNo: r.batch_no ?? '',
    quantity: Math.round(num(r.quantity)),
    storageLocation: r.storage_location ?? '',
    salePrice: num(r.sale_price),
    createdAt: r.created_at ?? '',
  };
}

function batchRow(b: InventoryBatch, userId: string) {
  return {
    id: b.id,
    user_id: userId,
    item_name: b.itemName,
    grade: b.grade,
    batch_no: b.batchNo,
    quantity: b.quantity,
    storage_location: b.storageLocation,
    sale_price: b.salePrice,
  };
}

function mapCustomer(r: any): Customer {
  return {
    id: r.id as string,
    fullName: r.full_name ?? '',
    phone: r.phone ?? '',
    village: r.village ?? '',
    creditLimit: r.credit_limit === null || r.credit_limit === undefined ? null : num(r.credit_limit),
    balance: num(r.balance),
    status: (r.status ?? 'Active') as Customer['status'],
    createdAt: r.created_at ?? '',
  };
}

function customerRow(c: Customer, userId: string) {
  return {
    id: c.id,
    user_id: userId,
    full_name: c.fullName,
    phone: c.phone,
    village: c.village,
    credit_limit: c.creditLimit,
    balance: c.balance,
    status: c.status,
  };
}

function mapInvoice(r: any): Invoice {
  return {
    id: r.id as string,
    invoiceNo: r.invoice_no ?? '',
    customerId: r.customer_id ?? null,
    customerName: r.customer_name ?? 'Walk-in Cash Customer',
    date: String(r.date ?? '').slice(0, 10),
    items: Array.isArray(r.items) ? (r.items as Invoice['items']) : [],
    subtotal: num(r.subtotal),
    taxRate: num(r.tax_rate),
    taxAmount: num(r.tax_amount),
    total: num(r.total),
    paymentMode: (r.payment_mode ?? 'Cash') as Invoice['paymentMode'],
    cashAmount: num(r.cash_amount),
    creditAmount: num(r.credit_amount),
    createdAt: r.created_at ?? '',
  };
}

function invoiceRow(inv: Invoice, userId: string) {
  return {
    id: inv.id,
    user_id: userId,
    invoice_no: inv.invoiceNo,
    customer_id: inv.customerId,
    customer_name: inv.customerName,
    date: inv.date,
    items: inv.items,
    subtotal: inv.subtotal,
    tax_rate: inv.taxRate,
    tax_amount: inv.taxAmount,
    total: inv.total,
    payment_mode: inv.paymentMode,
    cash_amount: inv.cashAmount,
    credit_amount: inv.creditAmount,
  };
}

function mapPayment(r: any): Payment {
  return {
    id: r.id as string,
    customerId: r.customer_id ?? '',
    customerName: r.customer_name ?? '',
    amount: num(r.amount),
    method: (r.method ?? 'Cash') as Payment['method'],
    note: r.note ?? '',
    date: String(r.date ?? '').slice(0, 10),
    createdAt: r.created_at ?? '',
  };
}

function paymentRow(p: Payment, userId: string) {
  return {
    id: p.id,
    user_id: userId,
    customer_id: p.customerId,
    customer_name: p.customerName,
    amount: p.amount,
    method: p.method,
    note: p.note,
    date: p.date,
  };
}

function mapMessage(r: any): MessageLog {
  return {
    id: r.id as string,
    customerId: r.customer_id ?? null,
    customerName: r.customer_name ?? '',
    templateKey: r.template_key ?? '',
    channel: (r.channel ?? 'WhatsApp') as MessageLog['channel'],
    body: r.body ?? '',
    sentAt: r.sent_at ?? '',
  };
}

function messageRow(m: MessageLog, userId: string) {
  return {
    id: m.id,
    user_id: userId,
    customer_id: m.customerId,
    customer_name: m.customerName,
    template_key: m.templateKey,
    channel: m.channel,
    body: m.body,
  };
}

function guard(): void {
  if (!supabase) throw new Error('Supabase is not configured.');
}

export class SupabaseRepo implements DataRepo {
  readonly mode = 'supabase' as const;

  constructor(readonly userId: string) {}

  async getSettings(): Promise<StoreSettings> {
    guard();
    const sb = supabase!;
    const { data, error } = await sb.from('store_settings').select('*').eq('user_id', this.userId).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return { ...DEFAULT_SETTINGS };
    return mapSettings(data);
  }

  async saveSettings(s: StoreSettings): Promise<void> {
    guard();
    const { error } = await supabase!.from('store_settings').upsert(settingsRow(s, this.userId));
    if (error) throw new Error(error.message);
  }

  async listBatches(): Promise<InventoryBatch[]> {
    guard();
    const { data, error } = await supabase!
      .from('inventory_batches').select('*').eq('user_id', this.userId).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapBatch);
  }

  async upsertBatch(b: InventoryBatch): Promise<void> {
    guard();
    const { error } = await supabase!.from('inventory_batches').upsert(batchRow(b, this.userId));
    if (error) throw new Error(error.message);
  }

  async deleteBatch(id: string): Promise<void> {
    guard();
    const { error } = await supabase!
      .from('inventory_batches').delete().eq('id', id).eq('user_id', this.userId);
    if (error) throw new Error(error.message);
  }

  async adjustAllPrices(delta: number): Promise<number> {
    const batches = await this.listBatches();
    let count = 0;
    for (const b of batches) {
      const next = Math.max(0, Math.round((b.salePrice + delta) * 100) / 100);
      if (next === b.salePrice) continue;
      const { error } = await supabase!
        .from('inventory_batches')
        .update({ sale_price: next, updated_at: new Date().toISOString() })
        .eq('id', b.id).eq('user_id', this.userId);
      if (error) throw new Error(error.message);
      count += 1;
    }
    return count;
  }

  async listCustomers(): Promise<Customer[]> {
    guard();
    const { data, error } = await supabase!
      .from('customers').select('*').eq('user_id', this.userId).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapCustomer);
  }

  async upsertCustomer(c: Customer): Promise<void> {
    guard();
    const { error } = await supabase!.from('customers').upsert(customerRow(c, this.userId));
    if (error) throw new Error(error.message);
  }

  async deleteCustomer(id: string): Promise<void> {
    guard();
    const { error } = await supabase!
      .from('customers').delete().eq('id', id).eq('user_id', this.userId);
    if (error) throw new Error(error.message);
  }

  async listInvoices(): Promise<Invoice[]> {
    guard();
    const { data, error } = await supabase!
      .from('invoices').select('*').eq('user_id', this.userId).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapInvoice);
  }

  async createInvoice(inv: Invoice, deltas: BatchQtyDelta[], customerId: string | null, newBalance: number | undefined): Promise<void> {
    guard();
    const sb = supabase!;
    const { error: e1 } = await sb.from('invoices').insert(invoiceRow(inv, this.userId));
    if (e1) throw new Error(e1.message);
    for (const d of deltas) {
      const { error } = await sb.from('inventory_batches')
        .update({ quantity: Math.max(0, Math.round(d.newQty)), updated_at: new Date().toISOString() })
        .eq('id', d.id).eq('user_id', this.userId);
      if (error) throw new Error(error.message);
    }
    if (customerId && newBalance !== undefined) {
      const { error } = await sb.from('customers')
        .update({ balance: newBalance, updated_at: new Date().toISOString() })
        .eq('id', customerId).eq('user_id', this.userId);
      if (error) throw new Error(error.message);
    }
  }

  async listPayments(): Promise<Payment[]> {
    guard();
    const { data, error } = await supabase!
      .from('payments').select('*').eq('user_id', this.userId).order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapPayment);
  }

  async createPayment(p: Payment, customerId: string, newBalance: number): Promise<void> {
    guard();
    const sb = supabase!;
    const { error: e1 } = await sb.from('payments').insert(paymentRow(p, this.userId));
    if (e1) throw new Error(e1.message);
    const { error: e2 } = await sb.from('customers')
      .update({ balance: newBalance, updated_at: new Date().toISOString() })
      .eq('id', customerId).eq('user_id', this.userId);
    if (e2) throw new Error(e2.message);
  }

  async listMessages(): Promise<MessageLog[]> {
    guard();
    const { data, error } = await supabase!
      .from('message_log').select('*').eq('user_id', this.userId).order('sent_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(mapMessage);
  }

  async createMessage(m: MessageLog): Promise<void> {
    guard();
    const { error } = await supabase!.from('message_log').insert(messageRow(m, this.userId));
    if (error) throw new Error(error.message);
  }

  async importDataset(ds: SampleDataset): Promise<void> {
    guard();
    const sb = supabase!;
    await this.saveSettings(ds.settings);
    const { error: eb } = await sb.from('inventory_batches').insert(ds.batches.map((b) => batchRow(b, this.userId)));
    if (eb) throw new Error(eb.message);
    const { error: ec } = await sb.from('customers').insert(ds.customers.map((c) => customerRow(c, this.userId)));
    if (ec) throw new Error(ec.message);
    const { error: ei } = await sb.from('invoices').insert(ds.invoices.map((i) => invoiceRow(i, this.userId)));
    if (ei) throw new Error(ei.message);
    const { error: ep } = await sb.from('payments').insert(ds.payments.map((p) => paymentRow(p, this.userId)));
    if (ep) throw new Error(ep.message);
    const { error: em } = await sb.from('message_log').insert(ds.messages.map((m) => messageRow(m, this.userId)));
    if (em) throw new Error(em.message);
  }
}
