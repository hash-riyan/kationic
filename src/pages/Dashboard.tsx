import { Suspense, lazy, useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  BookOpenText,
  ChevronRight,
  Layers,
  Plus,
  Receipt,
  Send,
  ShoppingCart,
  Wallet,
} from 'lucide-react';
import { Badge, Card, PageHeader } from '@/components/ui';
import { useApp } from '@/store/AppContext';
import { cn, currencySymbol, fmtMoney, fmtNum, fmtPct, lastNDayKeys, shortDay, todayISO } from '@/lib/utils';
import type { Route } from '@/lib/types';

const DashboardCharts = lazy(() =>
  import('@/components/DashboardCharts').then((m) => ({ default: m.DashboardCharts })),
);

/** Same-height skeleton so the charts grid never collapses while the Recharts chunk loads. */
function ChartsSkeleton() {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-5" aria-hidden="true">
      <Card className="xl:col-span-3">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="space-y-1.5">
            <div className="h-3.5 w-56 animate-pulse rounded bg-slate-100" />
            <div className="h-2.5 w-64 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
        <div className="h-72 px-3 py-4">
          <div className="h-full animate-pulse rounded-lg bg-slate-100" />
        </div>
      </Card>
      <Card className="xl:col-span-2">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="space-y-1.5">
            <div className="h-3.5 w-52 animate-pulse rounded bg-slate-100" />
            <div className="h-2.5 w-48 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
        <div className="h-72 px-3 py-4">
          <div className="h-full animate-pulse rounded-lg bg-slate-100" />
        </div>
      </Card>
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon,
  tone,
  target,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  tone: 'brand' | 'emerald' | 'amber' | 'red';
  target: Route;
}) {
  const { navigate } = useApp();
  const tones = {
    brand: 'bg-brand-50 text-brand-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    red: 'bg-red-50 text-red-700',
  } as const;
  const hoverRing = {
    brand: 'hover:ring-brand-300',
    emerald: 'hover:ring-emerald-300',
    amber: 'hover:ring-amber-300',
    red: 'hover:ring-red-300',
  } as const;
  return (
    <button
      type="button"
      onClick={() => navigate(target)}
      className={cn(
        'group rounded-xl border border-slate-200 bg-white p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:shadow-pop focus:outline-none focus:ring-2 focus:ring-brand-500/30',
        'ring-1 ring-transparent',
        hoverRing[tone],
      )}
    >
      <div className="flex items-start justify-between">
        <span className={cn('rounded-lg p-2', tones[tone])}>{icon}</span>
        <ChevronRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
      </div>
      <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-0.5 text-xl font-extrabold text-slate-900">{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>
    </button>
  );
}

export function DashboardPage() {
  const { settings, batches, customers, invoices, navigate, canImportSample, importSampleData } = useApp();
  const sym = currencySymbol(settings.currency);
  const today = todayISO();

  const stats = useMemo(() => {
    const todayInvoices = invoices.filter((i) => i.date === today);
    const cashToday = todayInvoices.reduce((s, i) => s + i.cashAmount, 0);
    const creditToday = todayInvoices.reduce((s, i) => s + i.creditAmount, 0);
    const totalToday = todayInvoices.reduce((s, i) => s + i.total, 0);
    const stockValue = batches.reduce((s, b) => s + b.quantity * b.salePrice, 0);
    const lowStock = batches.filter((b) => b.quantity <= settings.lowStockThreshold);
    const marketCredit = customers.reduce((s, c) => s + c.balance, 0);
    const overdue = customers.filter((c) => c.balance > 0.009).length;
    return { todayInvoices, cashToday, creditToday, totalToday, stockValue, lowStock, marketCredit, overdue };
  }, [invoices, batches, customers, settings, today]);

  const trend = useMemo(() => {
    const days = lastNDayKeys(7);
    return days.map((d) => {
      const dayInvoices = invoices.filter((i) => i.date === d);
      return {
        day: shortDay(d),
        Cash: dayInvoices.reduce((s, i) => s + i.cashAmount, 0),
        Credit: dayInvoices.reduce((s, i) => s + i.creditAmount, 0),
      };
    });
  }, [invoices]);

  const distribution = useMemo(() => {
    const groups = new Map<string, number>();
    for (const b of batches) {
      const key = `${b.itemName} ${b.grade}`;
      groups.set(key, (groups.get(key) ?? 0) + b.quantity * b.salePrice);
    }
    const arr = Array.from(groups.entries())
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value);
    if (arr.length <= 6) return arr;
    const top = arr.slice(0, 5);
    const rest = arr.slice(5).reduce((s, x) => s + x.value, 0);
    return [...top, { name: 'Other Grades', value: rest }];
  }, [batches]);

  const topDebtors = useMemo(
    () => [...customers].filter((c) => c.balance > 0).sort((a, b) => b.balance - a.balance).slice(0, 4),
    [customers],
  );

  return (
    <div>
      <PageHeader
        title="Executive Dashboard"
        subtitle={`${settings.businessName} — live overview of counter performance, stock and credit exposure`}
      >
        <Badge tone={stats.lowStock.length > 0 ? 'amber' : 'emerald'}>
          {stats.lowStock.length > 0
            ? `${stats.lowStock.length} batch${stats.lowStock.length > 1 ? 'es' : ''} at Replenish Soon level`
            : 'All batches above replenishment threshold'}
        </Badge>
      </PageHeader>

      {canImportSample ? (
        <Card className="mb-4 flex flex-wrap items-center justify-between gap-3 border-brand-200 bg-brand-50/60 px-4 py-3">
          <p className="text-xs text-brand-800">
            Your store is empty. Load a realistic sample dataset (batches, farmers, invoices, settlements) to explore every module instantly.
          </p>
          <button
            type="button"
            onClick={() => void importSampleData()}
            className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-brand-700"
          >
            Load Sample Dataset
          </button>
        </Card>
      ) : null}

      {/* 4 interactive KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Today's Sales"
          value={fmtMoney(stats.totalToday, sym)}
          sub={`Cash ${fmtMoney(stats.cashToday, sym)} · Credit ${fmtMoney(stats.creditToday, sym)}`}
          icon={<ShoppingCart className="h-5 w-5" />}
          tone="brand"
          target={{ name: 'dash-sales' }}
        />
        <KpiCard
          label="Total Stock Value"
          value={fmtMoney(stats.stockValue, sym)}
          sub={`${fmtNum(batches.reduce((s, b) => s + b.quantity, 0))} bags across ${batches.length} batches`}
          icon={<Layers className="h-5 w-5" />}
          tone="emerald"
          target={{ name: 'dash-stock' }}
        />
        <KpiCard
          label="Low Stock Alerts"
          value={String(stats.lowStock.length)}
          sub={`Batches at or below ${settings.lowStockThreshold} bags — Replenish Soon`}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="amber"
          target={{ name: 'dash-lowstock' }}
        />
        <KpiCard
          label="Total Market Credit"
          value={fmtMoney(stats.marketCredit, sym)}
          sub={`${stats.overdue} parties with outstanding balances`}
          icon={<BookOpenText className="h-5 w-5" />}
          tone={stats.marketCredit > 0 ? 'red' : 'emerald'}
          target={{ name: 'dash-credit' }}
        />
      </div>

      {/* Charts — Recharts is code-split and streams in over a same-height skeleton */}
      <Suspense fallback={<ChartsSkeleton />}>
        <DashboardCharts trend={trend} distribution={distribution} sym={sym} />
      </Suspense>

      {/* Quick actions + credit watch */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="text-sm font-bold text-slate-800">Quick Actions</h3>
            <p className="text-xs text-slate-500">Jump straight into the counter</p>
          </div>
          <div className="grid grid-cols-2 gap-2 p-4">
            {[
              { label: 'New Counter Sale', icon: <Receipt className="h-4 w-4" />, go: () => navigate({ name: 'pos' }) },
              { label: 'Add New Batch', icon: <Plus className="h-4 w-4" />, go: () => navigate({ name: 'inventory' }) },
              { label: 'Record Payment', icon: <Wallet className="h-4 w-4" />, go: () => navigate({ name: 'credit' }) },
              { label: 'Send Reminder', icon: <Send className="h-4 w-4" />, go: () => navigate({ name: 'messaging' }) },
            ].map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={a.go}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-3 text-left text-xs font-bold text-slate-700 transition hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700"
              >
                <span className="rounded-lg bg-brand-50 p-2 text-brand-600">{a.icon}</span>
                {a.label}
              </button>
            ))}
          </div>
        </Card>

        <Card className="xl:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800">Credit Watch — Highest Balances</h3>
              <p className="text-xs text-slate-500">Total Market Credit exposure by party</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ name: 'credit' })}
              className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline"
            >
              Open Credit (Khata) <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-50">
            {topDebtors.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-400">No outstanding credit — every party is settled.</p>
            ) : (
              topDebtors.map((c) => {
                const cap = (c.creditLimit ?? settings.creditDefaultCap) * settings.seasonalMultiplier;
                const pct = cap > 0 ? (c.balance / cap) * 100 : 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate({ name: 'customer-detail', customerId: c.id })}
                    className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-slate-50"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                      {c.fullName.split(/\s+/).slice(0, 2).map((p) => (p[0] ?? '').toUpperCase()).join('')}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-slate-800">{c.fullName}</span>
                      <span className="block text-[11px] text-slate-500">{c.village || c.phone || '—'}</span>
                    </span>
                    <span className="w-32">
                      <span className="mb-1 block h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <span
                          className={cn('block h-full rounded-full', pct >= 100 ? 'bg-red-500' : pct >= (settings.riskThresholdPct) ? 'bg-amber-500' : 'bg-emerald-500')}
                          style={{ width: `${Math.min(100, Math.max(3, pct))}%` }}
                        />
                      </span>
                      <span className="block text-right text-[10px] font-semibold text-slate-400">{fmtPct(pct)} of cap</span>
                    </span>
                    <span className="w-28 text-right text-sm font-extrabold text-slate-900">{fmtMoney(c.balance, sym)}</span>
                  </button>
                );
              })
            )}
          </div>
        </Card>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[11px] text-slate-400 shadow-card">
        <Banknote className="h-3.5 w-3.5" />
        All amounts in {settings.currency} · KPI cards open detailed drill-down backpages · data scoped to your tenant via Row-Level Security
      </div>
    </div>
  );
}
