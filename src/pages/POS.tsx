import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Minus,
  Plus,
  Printer,
  ShieldAlert,
  ShoppingCart,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Modal,
  PageHeader,
  SearchInput,
  usePrintJob,
} from '@/components/ui';
import { useApp } from '@/store/AppContext';
import { MemberSearchModal } from '@/components/MemberSearchModal';
import { ReceiptDoc } from '@/components/PrintDocs';
import { cn, currencySymbol, fmtDate, fmtMoney, fmtTime, todayISO, uuid } from '@/lib/utils';
import type { Customer, Invoice, InvoiceItem, InventoryBatch, PaymentMode } from '@/lib/types';

interface CartLine {
  batchId: string;
  qty: number;
}

const MODES: Array<{ mode: PaymentMode; label: string; desc: string }> = [
  { mode: 'Cash', label: 'Cash', desc: 'Settled instantly at the counter' },
  { mode: 'Credit', label: 'Credit (Khata)', desc: 'Full amount to the party ledger' },
  { mode: 'Split', label: 'Split Payment', desc: 'Part cash + part credit' },
];

function ReceiptModal({
  invoice,
  onClose,
  onPrint,
}: {
  invoice: Invoice | null;
  onClose: () => void;
  onPrint: () => void;
}) {
  const { settings } = useApp();
  return (
    <Modal
      open={invoice !== null}
      onClose={onClose}
      title="Sale Completed — Customer Receipt"
      subtitle={invoice ? `${invoice.invoiceNo} · ${fmtDate(invoice.date)}` : ''}
      width="max-w-lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={onPrint}>
            <Printer className="h-4 w-4" /> Print / Save PDF
          </Button>
        </>
      }
    >
      {invoice ? (
        <div className="mx-auto max-w-sm rounded-xl border border-slate-200 p-1 shadow-sm">
          <ReceiptDoc invoice={invoice} settings={settings} />
        </div>
      ) : null}
    </Modal>
  );
}

export function POSPage() {
  const { settings, batches, customers, invoices, completeSale, toast } = useApp();
  const sym = currencySymbol(settings.currency);
  const today = todayISO();

  const [customerId, setCustomerId] = useState<string | null>(null); // null = walk-in
  const [pickerOpen, setPickerOpen] = useState(false);
  const [itemQuery, setItemQuery] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [mode, setMode] = useState<PaymentMode>('Cash');
  const [splitCash, setSplitCash] = useState('');
  const [splitCredit, setSplitCredit] = useState('');
  const [taxRate, setTaxRate] = useState(String(settings.gstRate));
  const [receipt, setReceipt] = useState<Invoice | null>(null);
  const [printInvoice, setPrintInvoice] = useState<Invoice | null>(null);
  const [completing, setCompleting] = useState(false);

  usePrintJob(printInvoice !== null, () => setPrintInvoice(null));

  // Keep taxRate in sync with settings until the cashier edits it manually.
  const [taxTouched, setTaxTouched] = useState(false);
  useEffect(() => {
    if (!taxTouched) setTaxRate(String(settings.gstRate));
  }, [settings.gstRate, taxTouched]);

  const customer = customers.find((c) => c.id === customerId) ?? null;

  const totals = useMemo(() => {
    const subtotal = cart.reduce((s, l) => {
      const b = batches.find((x) => x.id === l.batchId);
      return b ? s + b.salePrice * l.qty : s;
    }, 0);
    const rate = Number(taxRate) || 0;
    const taxAmount = Math.round(subtotal * rate) / 100;
    const grand = subtotal + taxAmount;
    return { subtotal, rate, taxAmount, grand };
  }, [cart, batches, taxRate]);

  const itemResults = useMemo(() => {
    const q = itemQuery.trim().toLowerCase();
    const available = batches.filter((b) => b.quantity > 0);
    const list = q
      ? available.filter(
          (b) =>
            b.itemName.toLowerCase().includes(q) ||
            b.grade.toLowerCase().includes(q) ||
            b.batchNo.toLowerCase().includes(q) ||
            b.storageLocation.toLowerCase().includes(q),
        )
      : available;
    return list.slice(0, 8);
  }, [batches, itemQuery]);

  // ----- Credit guardrail -----
  const guardrail = useMemo(() => {
    if (!customer) return null;
    const effectiveCap = (customer.creditLimit ?? settings.creditDefaultCap) * settings.seasonalMultiplier;
    const creditPortion =
      mode === 'Credit' ? totals.grand : mode === 'Split' ? Math.max(0, Number(splitCredit) || 0) : 0;
    const projected = customer.balance + creditPortion;
    const pct = effectiveCap > 0 ? (projected / effectiveCap) * 100 : creditPortion > 0 ? 100 : 0;
    return {
      effectiveCap,
      creditPortion,
      projected,
      pct,
      exceeds: projected > effectiveCap,
      risk: pct >= settings.riskThresholdPct,
    };
  }, [customer, settings, mode, totals.grand, splitCredit]);

  const strictBlock = Boolean(guardrail?.exceeds && settings.strictEnforcement && guardrail.creditPortion > 0);

  function addToCart(b: InventoryBatch) {
    setCart((prev) => {
      const existing = prev.find((l) => l.batchId === b.id);
      if (existing) {
        if (existing.qty >= b.quantity) {
          toast(`Only ${b.quantity} bags of ${b.itemName} ${b.grade} in batch ${b.batchNo}.`, 'error');
          return prev;
        }
        return prev.map((l) => (l.batchId === b.id ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { batchId: b.id, qty: 1 }];
    });
  }

  function setQty(batchId: string, qty: number) {
    const b = batches.find((x) => x.id === batchId);
    if (!b) return;
    if (!Number.isFinite(qty) || qty < 1) {
      setCart((prev) => prev.filter((l) => l.batchId !== batchId));
      return;
    }
    if (qty > b.quantity) {
      toast(`Stock guardrail: only ${b.quantity} bags available in batch ${b.batchNo}.`, 'error');
      qty = b.quantity;
    }
    setCart((prev) => prev.map((l) => (l.batchId === batchId ? { ...l, qty } : l)));
  }

  async function finishSale() {
    if (cart.length === 0) {
      toast('Add at least one fertilizer batch to the cart first.', 'error');
      return;
    }
    if (mode !== 'Cash' && !customer) {
      toast('Credit (Khata) and Split payments require a registered farmer — select a party first.', 'error');
      return;
    }
    if (mode === 'Split') {
      const cash = Number(splitCash) || 0;
      const credit = Number(splitCredit) || 0;
      if (cash < 0 || credit < 0 || Math.abs(cash + credit - totals.grand) > 0.01) {
        toast('Split amounts must be valid and add up to the grand total.', 'error');
        return;
      }
    }
    if (strictBlock) {
      toast('Strict Enforcement is active — this credit sale exceeds the maximum limit and is blocked.', 'error');
      return;
    }
    for (const l of cart) {
      const b = batches.find((x) => x.id === l.batchId);
      if (!b || l.qty < 1 || l.qty > b.quantity) {
        toast('One or more cart lines exceed available stock — adjust quantities.', 'error');
        return;
      }
    }

    const items: InvoiceItem[] = cart.map((l) => {
      const b = batches.find((x) => x.id === l.batchId)!;
      return {
        batchId: b.id,
        itemName: b.itemName,
        grade: b.grade,
        batchNo: b.batchNo,
        qty: l.qty,
        unitPrice: b.salePrice,
        lineTotal: b.salePrice * l.qty,
        storageLocation: b.storageLocation,
      };
    });

    let cashAmount = 0;
    let creditAmount = 0;
    if (mode === 'Cash') cashAmount = totals.grand;
    else if (mode === 'Credit') creditAmount = totals.grand;
    else {
      cashAmount = Number(splitCash) || 0;
      creditAmount = totals.grand - cashAmount;
    }

    const seq = invoices.length + 1041;
    const inv: Invoice = {
      id: uuid(),
      invoiceNo: `${settings.invoicePrefix}${seq}`,
      customerId: customer ? customer.id : null,
      customerName: customer ? customer.fullName : 'Walk-in Cash Customer',
      date: today,
      items,
      subtotal: totals.subtotal,
      taxRate: totals.rate,
      taxAmount: totals.taxAmount,
      total: totals.grand,
      paymentMode: mode,
      cashAmount,
      creditAmount,
      createdAt: new Date().toISOString(),
    };

    const deltas = cart.map((l) => ({
      id: l.batchId,
      newQty: (batches.find((x) => x.id === l.batchId)?.quantity ?? 0) - l.qty,
    }));

    setCompleting(true);
    try {
      await completeSale(inv, deltas, customer ? customer.id : null, customer ? customer.balance + creditAmount : undefined);
      toast(`${inv.invoiceNo} booked — ${fmtMoney(inv.total, sym)} (${mode}).`);
      setCart([]);
      setSplitCash('');
      setSplitCredit('');
      setReceipt(inv);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Failed to save the invoice.', 'error');
    } finally {
      setCompleting(false);
    }
  }

  const todaySales = invoices.filter((i) => i.date === today).slice(0, 6);

  return (
    <div>
      <PageHeader title="POS Billing — Smart Counter" subtitle="Fast checkout with stock guardrails, GST auto-calculation and credit policy enforcement">
        <Badge tone="emerald">Tax {totals.rate}% · {settings.currency}</Badge>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Left: customer + items + cart */}
        <div className="space-y-4 xl:col-span-2">
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  <UserRound className="h-5 w-5" />
                </span>
                <div>
                  {customer ? (
                    <>
                      <p className="text-sm font-bold text-slate-800">{customer.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {customer.phone || 'No phone'} · Balance {fmtMoney(customer.balance, sym)} · Limit{' '}
                        {fmtMoney(guardrail?.effectiveCap ?? 0, sym)} (×{settings.seasonalMultiplier} seasonal)
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm font-bold text-slate-800">Walk-in Cash Customer</p>
                      <p className="text-xs text-slate-500">No ledger entry — select a registered farmer for Credit (Khata)</p>
                    </>
                  )}
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
                {customer ? 'Change Party' : 'Search Member'}
              </Button>
            </div>
          </Card>

          <Card>
            <div className="border-b border-slate-100 px-4 py-3">
              <SearchInput
                value={itemQuery}
                onChange={setItemQuery}
                placeholder="Search fertilizer batches — item, grade, batch no. or location…"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2">
              {itemResults.length === 0 ? (
                <p className="col-span-2 py-6 text-center text-xs text-slate-400">
                  No batches available — add stock in the Inventory module first.
                </p>
              ) : (
                itemResults.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => addToCart(b)}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:border-brand-300 hover:bg-brand-50/30"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold text-slate-800">
                        {b.itemName} <span className="font-medium text-slate-500">{b.grade}</span>
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        {b.batchNo} · {b.storageLocation} · {b.quantity} bags
                      </span>
                    </span>
                    <span className="ml-2 flex items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900">{fmtMoney(b.salePrice, sym)}</span>
                      <span className="rounded-lg bg-brand-600 p-1 text-white">
                        <Plus className="h-3.5 w-3.5" />
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <ShoppingCart className="h-4 w-4 text-brand-600" /> Counter Cart
              </h3>
              {cart.length > 0 ? (
                <Button variant="ghost" size="sm" onClick={() => setCart([])}>
                  <Trash2 className="h-3.5 w-3.5" /> Clear Cart
                </Button>
              ) : null}
            </div>
            {cart.length === 0 ? (
              <EmptyState icon={<ShoppingCart className="h-6 w-6" />} title="Cart is empty" description="Search above and tap a batch to add it. Quantities are validated against live stock." />
            ) : (
              <div className="divide-y divide-slate-50">
                {cart.map((l) => {
                  const b = batches.find((x) => x.id === l.batchId);
                  if (!b) return null;
                  return (
                    <div key={l.batchId} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-800">
                          {b.itemName} <span className="font-medium text-slate-500">{b.grade}</span>
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {b.batchNo} · {fmtMoney(b.salePrice, sym)}/bag · {b.quantity} in stock
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQty(l.batchId, l.qty - 1)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={b.quantity}
                          value={l.qty}
                          onChange={(e) => setQty(l.batchId, Number(e.target.value))}
                          className="w-16 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-sm font-bold focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                        <button
                          type="button"
                          onClick={() => setQty(l.batchId, l.qty + 1)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="w-28 text-right text-sm font-extrabold text-slate-900">
                        {fmtMoney(b.salePrice * l.qty, sym)}
                      </p>
                      <button
                        type="button"
                        onClick={() => setCart((prev) => prev.filter((x) => x.batchId !== l.batchId))}
                        className="rounded-lg p-2 text-slate-300 transition hover:bg-red-50 hover:text-red-500"
                        aria-label="Remove line"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right: totals + payment */}
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="mb-3 text-sm font-bold text-slate-800">Automatic Tax &amp; Totals</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-semibold">{fmtMoney(totals.subtotal, sym)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">GST / Tax (%)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={taxRate}
                  onChange={(e) => {
                    setTaxTouched(true);
                    setTaxRate(e.target.value);
                  }}
                  className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-right text-sm font-semibold focus:border-brand-500 focus:outline-none"
                />
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tax Amount</span>
                <span className="font-semibold">{fmtMoney(totals.taxAmount, sym)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2">
                <span className="font-bold">Grand Total</span>
                <span className="text-lg font-extrabold text-brand-700">{fmtMoney(totals.grand, sym)}</span>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="mb-2 text-sm font-bold text-slate-800">Payment Mode</h3>
            <div className="grid grid-cols-3 gap-2">
              {MODES.map((m) => (
                <button
                  key={m.mode}
                  type="button"
                  onClick={() => setMode(m.mode)}
                  title={m.desc}
                  className={cn(
                    'rounded-lg border px-2 py-2 text-xs font-bold transition',
                    mode === m.mode
                      ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300',
                  )}
                >
                  {m.mode === 'Credit' ? 'Credit (Khata)' : m.mode}
                </button>
              ))}
            </div>

            {mode === 'Split' ? (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">Cash Portion</span>
                  <input
                    type="number"
                    min={0}
                    value={splitCash}
                    onChange={(e) => {
                      setSplitCash(e.target.value);
                      setSplitCredit(String(Math.max(0, totals.grand - (Number(e.target.value) || 0))));
                    }}
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">Credit Portion</span>
                  <input
                    type="number"
                    min={0}
                    value={splitCredit}
                    onChange={(e) => {
                      setSplitCredit(e.target.value);
                      setSplitCash(String(Math.max(0, totals.grand - (Number(e.target.value) || 0))));
                    }}
                    className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                  />
                </label>
              </div>
            ) : null}

            {/* Guardrail banners */}
            {guardrail && mode !== 'Cash' ? (
              <div className="mt-3 space-y-2">
                {guardrail.exceeds ? (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <p className="text-xs font-semibold text-red-700">
                      {settings.strictEnforcement
                        ? 'Strict Enforcement active — credit sale blocked: the projected balance crosses the maximum credit limit.'
                        : `Warning: projected balance ${fmtMoney(guardrail.projected, sym)} exceeds the effective limit ${fmtMoney(guardrail.effectiveCap, sym)}.`}
                    </p>
                  </div>
                ) : guardrail.risk ? (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <p className="text-xs font-semibold text-amber-700">
                      Credit Risk Warning — {customer?.fullName} will utilize {Math.round(guardrail.pct)}% of the{' '}
                      {fmtMoney(guardrail.effectiveCap, sym)} cap (Risk threshold {settings.riskThresholdPct}%).
                    </p>
                  </div>
                ) : (
                  <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2.5">
                    <p className="text-xs font-semibold text-emerald-700">
                      Healthy credit position — projected utilization {Math.round(guardrail.pct)}% of{' '}
                      {fmtMoney(guardrail.effectiveCap, sym)}.
                    </p>
                  </div>
                )}
              </div>
            ) : null}
            {mode !== 'Cash' && !customer ? (
              <p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-500">
                Select a registered farmer to extend credit — walk-in sales must be settled in cash.
              </p>
            ) : null}

            <Button
              className="mt-4 w-full"
              onClick={() => void finishSale()}
              disabled={completing || strictBlock || cart.length === 0}
            >
              {completing ? 'Booking Sale…' : `Complete Sale — ${fmtMoney(totals.grand, sym)}`}
            </Button>
            {strictBlock ? (
              <p className="mt-2 text-center text-[11px] font-semibold text-red-600">
                Checkout blocked by Credit (Khata) business policy.
              </p>
            ) : null}
          </Card>

          <Card>
            <div className="border-b border-slate-100 px-4 py-3">
              <h3 className="text-sm font-bold text-slate-800">Today's Counter Sales</h3>
            </div>
            {todaySales.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-400">No invoices yet today — the first sale will appear here.</p>
            ) : (
              <div className="divide-y divide-slate-50">
                {todaySales.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between px-4 py-2.5">
                    <div>
                      <p className="text-xs font-bold text-slate-700">{inv.invoiceNo}</p>
                      <p className="text-[11px] text-slate-400">{inv.customerName} · {fmtTime(inv.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={inv.paymentMode === 'Cash' ? 'emerald' : inv.paymentMode === 'Credit' ? 'red' : 'blue'}>
                        {inv.paymentMode}
                      </Badge>
                      <span className="text-sm font-extrabold text-slate-900">{fmtMoney(inv.total, sym)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Hidden print root for receipt PDF */}
      {printInvoice ? (
        <div className="print-root">
          <ReceiptDoc invoice={printInvoice} settings={settings} />
        </div>
      ) : null}

      {/* Receipt modal */}
      <ReceiptModal
        invoice={receipt}
        onClose={() => setReceipt(null)}
        onPrint={() => {
          const inv = receipt;
          setReceipt(null);
          setPrintInvoice(inv);
        }}
      />

      {/* Customer picker */}
      <MemberSearchModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        includeWalkIn
        title="Select Customer — Registered Farmers & Parties"
        onSelect={(c: Customer | null) => {
          setCustomerId(c ? c.id : null);
          if (mode !== 'Cash' && !c) {
            setMode('Cash');
          }
        }}
      />
    </div>
  );
}
