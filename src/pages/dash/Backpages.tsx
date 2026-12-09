import { useMemo } from 'react';
import { AlertTriangle, ArrowLeft, Boxes, MapPin, Package, Receipt, Users, Warehouse } from 'lucide-react';
import { Badge, Button, Card, EmptyState, PageHeader } from '@/components/ui';
import { useApp } from '@/store/AppContext';
import { cn, computePartyAging, currencySymbol, fmtDate, fmtMoney, fmtNum, fmtPct, fmtTime, todayISO } from '@/lib/utils';

function BackBar({ label = 'Back to Dashboard' }: { label?: string }) {
  const { back } = useApp();
  return (
    <Button variant="outline" size="sm" onClick={back} className="mb-3 inline-flex">
      <ArrowLeft className="h-3.5 w-3.5" /> {label}
    </Button>
  );
}

// ---------------- 1) Today's Sales ----------------
export function SalesBackpage() {
  const { invoices, settings } = useApp();
  const sym = currencySymbol(settings.currency);
  const today = todayISO();

  const data = useMemo(() => {
    const list = invoices.filter((i) => i.date === today);
    const cash = list.reduce((s, i) => s + i.cashAmount, 0);
    const credit = list.reduce((s, i) => s + i.creditAmount, 0);
    const total = list.reduce((s, i) => s + i.total, 0);
    const avg = list.length > 0 ? total / list.length : 0;
    return { list, cash, credit, total, avg };
  }, [invoices, today]);

  return (
    <div>
      <BackBar />
      <PageHeader
        title="Today's Sales — Drill-Down"
        subtitle={`Itemized breakdown of every invoice raised on ${fmtDate(today)}`}
      />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { label: 'Total Day Sales', value: fmtMoney(data.total, sym), tone: 'text-slate-900' },
          { label: 'Cash Sales', value: fmtMoney(data.cash, sym), tone: 'text-emerald-700' },
          { label: 'Credit Sales', value: fmtMoney(data.credit, sym), tone: 'text-red-700' },
          { label: 'Average Invoice', value: fmtMoney(data.avg, sym), tone: 'text-slate-900' },
        ].map((k) => (
          <Card key={k.label} className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{k.label}</p>
            <p className={cn('mt-1 text-xl font-extrabold', k.tone)}>{k.value}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-800">Itemized Invoice List — Today</h3>
          <Badge tone="slate">{data.list.length} invoices</Badge>
        </div>
        {data.list.length === 0 ? (
          <EmptyState icon={<Receipt className="h-6 w-6" />} title="No sales recorded today" description="Raise a counter invoice from POS Billing and it will appear here in real time." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-2.5 font-bold">Invoice</th>
                  <th className="px-3 py-2.5 font-bold">Time</th>
                  <th className="px-3 py-2.5 font-bold">Customer</th>
                  <th className="px-3 py-2.5 font-bold">Items</th>
                  <th className="px-3 py-2.5 font-bold">Mode</th>
                  <th className="px-3 py-2.5 text-right font-bold">Cash</th>
                  <th className="px-3 py-2.5 text-right font-bold">Credit</th>
                  <th className="px-5 py-2.5 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.list.map((inv) => (
                  <tr key={inv.id} className="transition hover:bg-slate-50/60">
                    <td className="px-5 py-2.5 font-bold text-slate-800">{inv.invoiceNo}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">{fmtTime(inv.createdAt)}</td>
                    <td className="px-3 py-2.5 text-slate-700">{inv.customerName}</td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {inv.items.map((it) => `${it.itemName} ×${it.qty}`).join(', ')}
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge tone={inv.paymentMode === 'Cash' ? 'emerald' : inv.paymentMode === 'Credit' ? 'red' : 'blue'}>{inv.paymentMode}</Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">{fmtMoney(inv.cashAmount, sym)}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-red-700">{fmtMoney(inv.creditAmount, sym)}</td>
                    <td className="px-5 py-2.5 text-right font-extrabold text-slate-900">{fmtMoney(inv.total, sym)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

// ---------------- 2) Stock Valuation ----------------
export function StockBackpage() {
  const { batches, settings } = useApp();
  const sym = currencySymbol(settings.currency);

  const byGrade = useMemo(() => {
    const map = new Map<string, { bags: number; value: number; batches: number }>();
    for (const b of batches) {
      const key = `${b.itemName} ${b.grade}`;
      const g = map.get(key) ?? { bags: 0, value: 0, batches: 0 };
      g.bags += b.quantity;
      g.value += b.quantity * b.salePrice;
      g.batches += 1;
      map.set(key, g);
    }
    return Array.from(map.entries()).map(([k, v]) => ({ key: k, ...v })).sort((a, b) => b.value - a.value);
  }, [batches]);

  const byLocation = useMemo(() => {
    const map = new Map<string, { bags: number; value: number }>();
    for (const b of batches) {
      const g = map.get(b.storageLocation) ?? { bags: 0, value: 0 };
      g.bags += b.quantity;
      g.value += b.quantity * b.salePrice;
      map.set(b.storageLocation, g);
    }
    return Array.from(map.entries()).map(([k, v]) => ({ location: k, ...v })).sort((a, b) => b.value - a.value);
  }, [batches]);

  const totalValue = batches.reduce((s, b) => s + b.quantity * b.salePrice, 0);
  const totalBags = batches.reduce((s, b) => s + b.quantity, 0);

  return (
    <div>
      <BackBar />
      <PageHeader title="Total Stock Value — Drill-Down" subtitle="Valuation breakdown by fertilizer grade and warehouse location" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Stock Value</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900">{fmtMoney(totalValue, sym)}</p>
          <p className="mt-0.5 text-xs text-slate-500">{fmtNum(totalBags)} bags · {batches.length} batches</p>
        </Card>
        <Card className="lg:col-span-2">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
            <Warehouse className="h-4 w-4 text-brand-600" />
            <h3 className="text-sm font-bold text-slate-800">Valuation by Warehouse Location</h3>
          </div>
          <div className="grid grid-cols-1 gap-2 p-4 sm:grid-cols-3">
            {byLocation.length === 0 ? (
              <p className="col-span-3 py-4 text-center text-xs text-slate-400">No stock recorded yet.</p>
            ) : (
              byLocation.map((l) => (
                <div key={l.location} className="rounded-xl border border-slate-200 p-3">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <MapPin className="h-3.5 w-3.5 text-brand-500" /> {l.location}
                  </p>
                  <p className="mt-1 text-base font-extrabold text-slate-900">{fmtMoney(l.value, sym)}</p>
                  <p className="text-[11px] text-slate-500">{fmtNum(l.bags)} bags</p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <Boxes className="h-4 w-4 text-brand-600" />
          <h3 className="text-sm font-bold text-slate-800">Valuation by Fertilizer Grade</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wider text-slate-400">
                <th className="px-5 py-2.5 font-bold">Item &amp; Grade</th>
                <th className="px-3 py-2.5 font-bold">Batches</th>
                <th className="px-3 py-2.5 text-right font-bold">Bags</th>
                <th className="px-3 py-2.5 text-right font-bold">Value</th>
                <th className="px-5 py-2.5 text-right font-bold">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {byGrade.map((g) => (
                <tr key={g.key} className="transition hover:bg-slate-50/60">
                  <td className="px-5 py-2.5 font-semibold text-slate-800">{g.key}</td>
                  <td className="px-3 py-2.5 text-slate-500">{g.batches}</td>
                  <td className="px-3 py-2.5 text-right font-semibold">{fmtNum(g.bags)}</td>
                  <td className="px-3 py-2.5 text-right font-extrabold text-slate-900">{fmtMoney(g.value, sym)}</td>
                  <td className="px-5 py-2.5 text-right text-slate-500">
                    {totalValue > 0 ? fmtPct((g.value / totalValue) * 100) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ---------------- 3) Low Stock ----------------
export function LowStockBackpage() {
  const { batches, settings } = useApp();
  const sym = currencySymbol(settings.currency);
  const threshold = settings.lowStockThreshold;

  const list = useMemo(
    () => batches.filter((b) => b.quantity <= threshold).sort((a, b) => a.quantity - b.quantity),
    [batches, threshold],
  );

  return (
    <div>
      <BackBar />
      <PageHeader
        title="Low Stock Alerts — Drill-Down"
        subtitle={`Filtered replenishment view — every batch at or below ${threshold} bags`}
      >
        <Badge tone="amber">Replenish Soon · threshold {threshold} bags</Badge>
      </PageHeader>

      <Card>
        {list.length === 0 ? (
          <EmptyState
            icon={<Package className="h-6 w-6" />}
            title="No batches at replenishment level"
            description={`Every batch currently holds more than ${threshold} bags. The Inventory module flags batches automatically the moment they cross the threshold.`}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-2.5 font-bold">Item &amp; Grade</th>
                  <th className="px-3 py-2.5 font-bold">Batch No</th>
                  <th className="px-3 py-2.5 font-bold">Location</th>
                  <th className="px-3 py-2.5 text-right font-bold">Bags Left</th>
                  <th className="px-3 py-2.5 text-right font-bold">Sale Price</th>
                  <th className="px-5 py-2.5 font-bold">Urgency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {list.map((b) => (
                  <tr key={b.id} className="transition hover:bg-amber-50/40">
                    <td className="px-5 py-3">
                      <span className="font-bold text-slate-800">{b.itemName}</span>
                      <span className="ml-2 text-xs text-slate-500">{b.grade}</span>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-slate-600">{b.batchNo}</td>
                    <td className="px-3 py-3 text-slate-600">{b.storageLocation}</td>
                    <td className="px-3 py-3 text-right">
                      <span className={cn('font-extrabold', b.quantity <= threshold / 2 ? 'text-red-600' : 'text-amber-600')}>
                        {b.quantity}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-semibold">{fmtMoney(b.salePrice, sym)}</td>
                    <td className="px-5 py-3">
                      <Badge tone={b.quantity <= threshold / 2 ? 'red' : 'amber'}>
                        <AlertTriangle className="h-3 w-3" /> Replenish Soon
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

// ---------------- 4) Receivables Aging ----------------
export function CreditBackpage() {
  const { customers, invoices, payments, settings, navigate } = useApp();
  const sym = currencySymbol(settings.currency);

  const aging = useMemo(
    () => computePartyAging(customers, invoices, payments, settings.overdueGraceDays).sort((a, b) => b.balance - a.balance),
    [customers, invoices, payments, settings.overdueGraceDays],
  );

  const totals = aging.reduce(
    (acc, a) => ({
      balance: acc.balance + a.balance,
      current: acc.current + a.current,
      o1: acc.o1 + a.overdue1_30,
      o2: acc.o2 + a.overdue31_60,
      o3: acc.o3 + a.overdue60plus,
    }),
    { balance: 0, current: 0, o1: 0, o2: 0, o3: 0 },
  );

  return (
    <div>
      <BackBar />
      <PageHeader
        title="Total Market Credit — Drill-Down"
        subtitle={`Receivables aging across all registered farmers and parties (grace period: ${settings.overdueGraceDays} days)`}
      >
        <Badge tone={totals.o1 + totals.o2 + totals.o3 > 0 ? 'red' : 'emerald'}>
          {totals.o1 + totals.o2 + totals.o3 > 0
            ? fmtMoney(totals.o1 + totals.o2 + totals.o3, sym) + ' overdue'
            : 'Nothing overdue'}
        </Badge>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          { label: 'Within Grace', value: totals.current, tone: 'text-emerald-700' },
          { label: 'Overdue 1–30 Days', value: totals.o1, tone: 'text-amber-700' },
          { label: 'Overdue 31–60 Days', value: totals.o2, tone: 'text-red-700' },
          { label: 'Overdue 60+ Days', value: totals.o3, tone: 'text-red-800' },
        ].map((k) => (
          <Card key={k.label} className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{k.label}</p>
            <p className={cn('mt-1 text-lg font-extrabold', k.tone)}>{fmtMoney(k.value, sym)}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-brand-600" />
            <h3 className="text-sm font-bold text-slate-800">Aging by Party</h3>
          </div>
          <Badge tone="slate">Total Market Credit: {fmtMoney(totals.balance, sym)}</Badge>
        </div>
        {aging.length === 0 ? (
          <EmptyState icon={<Users className="h-6 w-6" />} title="No outstanding receivables" description="Every registered party has a settled balance. New credit extended at the counter will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-2.5 font-bold">Party</th>
                  <th className="px-3 py-2.5 font-bold">Village / Tehsil</th>
                  <th className="px-3 py-2.5 text-right font-bold">Within Grace</th>
                  <th className="px-3 py-2.5 text-right font-bold">1–30d</th>
                  <th className="px-3 py-2.5 text-right font-bold">31–60d</th>
                  <th className="px-3 py-2.5 text-right font-bold">60+d</th>
                  <th className="px-5 py-2.5 text-right font-bold">Total Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {aging.map((a) => {
                  const overdue = a.overdue1_30 + a.overdue31_60 + a.overdue60plus;
                  return (
                    <tr
                      key={a.customerId}
                      className="cursor-pointer transition hover:bg-slate-50/60"
                      onClick={() => navigate({ name: 'customer-detail', customerId: a.customerId })}
                    >
                      <td className="px-5 py-3">
                        <span className="font-bold text-slate-800">{a.name}</span>
                        <span className="ml-2 text-xs text-slate-400">{a.phone}</span>
                      </td>
                      <td className="px-3 py-3 text-slate-600">{a.village || '—'}</td>
                      <td className="px-3 py-3 text-right font-semibold text-emerald-700">{fmtMoney(a.current, sym)}</td>
                      <td className="px-3 py-3 text-right text-amber-700">{fmtMoney(a.overdue1_30, sym)}</td>
                      <td className="px-3 py-3 text-right text-red-700">{fmtMoney(a.overdue31_60, sym)}</td>
                      <td className="px-3 py-3 text-right text-red-800">{fmtMoney(a.overdue60plus, sym)}</td>
                      <td className="px-5 py-3 text-right">
                        <span className="font-extrabold text-slate-900">{fmtMoney(a.balance, sym)}</span>
                        {overdue > 0 ? (
                          <Badge tone="red" className="ml-2">Overdue</Badge>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
