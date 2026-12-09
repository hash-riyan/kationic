import { useMemo, useState } from 'react';
import { BookOpenText, CalendarClock, Gauge, Percent, ShieldCheck, Wallet } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  PageHeader,
  SearchInput,
  Select,
  utilTone,
} from '@/components/ui';
import { SettlePaymentModal } from '@/components/SettlePaymentModal';
import { useApp } from '@/store/AppContext';
import { cn, currencySymbol, fmtDate, fmtMoney, fmtPct, todayISO } from '@/lib/utils';
import type { Customer } from '@/lib/types';

export function CreditPage() {
  const { customers, invoices, payments, settings, saveSettings, toast, navigate } = useApp();
  const sym = currencySymbol(settings.currency);
  const today = todayISO();

  const [query, setQuery] = useState('');
  const [settleFor, setSettleFor] = useState<Customer | null>(null);

  // Policy form state (saved explicitly via the button)
  const [defaultCap, setDefaultCap] = useState(String(settings.creditDefaultCap));
  const [grace, setGrace] = useState(String(settings.overdueGraceDays));
  const [risk, setRisk] = useState(String(settings.riskThresholdPct));
  const [multiplier, setMultiplier] = useState(String(settings.seasonalMultiplier));
  const [strict, setStrict] = useState(settings.strictEnforcement);

  const summary = useMemo(() => {
    const totalCredit = customers.reduce((s, c) => s + c.balance, 0);
    const todayCredit = invoices.filter((i) => i.date === today).reduce((s, i) => s + i.creditAmount, 0);
    const collectedToday = payments.filter((p) => p.date === today).reduce((s, p) => s + p.amount, 0);
    return { totalCredit, todayCredit, collectedToday };
  }, [customers, invoices, payments, today]);

  const ledger = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = customers
      .filter((c) => c.balance > 0.009 || q !== '')
      .filter((c) =>
        q
          ? c.fullName.toLowerCase().includes(q) ||
            c.phone.replace(/[^\d]/g, '').includes(q.replace(/[^\d]/g, '')) ||
            c.village.toLowerCase().includes(q)
          : true,
      )
      .sort((a, b) => b.balance - a.balance);
    return rows;
  }, [customers, query]);

  async function savePolicy() {
    const cap = Number(defaultCap);
    const gr = Number(grace);
    const rk = Number(risk);
    const mult = Number(multiplier);
    if (!Number.isFinite(cap) || cap < 0) {
      toast('Default Credit Cap must be a non-negative amount.', 'error');
      return;
    }
    if (![15, 30, 45, 60].includes(gr)) {
      toast('Overdue Grace Period must be one of the listed options.', 'error');
      return;
    }
    if (!Number.isFinite(rk) || rk < 1 || rk > 100) {
      toast('Risk Warning Threshold must be between 1% and 100%.', 'error');
      return;
    }
    if (![1.0, 1.2, 1.5].some((m) => Math.abs(m - mult) < 0.001)) {
      toast('Seasonal Multiplier must be one of the listed options.', 'error');
      return;
    }
    await saveSettings({
      ...settings,
      creditDefaultCap: cap,
      overdueGraceDays: gr,
      riskThresholdPct: Math.round(rk),
      seasonalMultiplier: mult,
      strictEnforcement: strict,
    });
    toast('Business policy rules saved — POS Billing now enforces them immediately.');
  }

  return (
    <div>
      <PageHeader title="Credit (Khata) Ledger" subtitle="Total Market Credit, party settlements and business policy rules">
        <Badge tone={summary.totalCredit > 0 ? 'red' : 'emerald'}>
          {summary.totalCredit > 0 ? `${fmtMoney(summary.totalCredit, sym)} outstanding` : 'All settled'}
        </Badge>
      </PageHeader>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-red-50 p-2 text-red-600"><BookOpenText className="h-4 w-4" /></span>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Market Credit</p>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-red-700">{fmtMoney(summary.totalCredit, sym)}</p>
          <p className="text-xs text-slate-500">{customers.filter((c) => c.balance > 0.009).length} parties outstanding</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-amber-50 p-2 text-amber-600"><Gauge className="h-4 w-4" /></span>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Today Credit Extended</p>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-700">{fmtMoney(summary.todayCredit, sym)}</p>
          <p className="text-xs text-slate-500">Credit (Khata) portion booked at the counter today</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600"><Wallet className="h-4 w-4" /></span>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Collected Today</p>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-700">{fmtMoney(summary.collectedToday, sym)}</p>
          <p className="text-xs text-slate-500">{payments.filter((p) => p.date === today).length} settlement(s) recorded</p>
        </Card>
      </div>

      {/* Business Policy Rules */}
      <Card className="mt-4">
        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
          <ShieldCheck className="h-4 w-4 text-brand-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-800">Custom Credit Limits &amp; Business Policy Rules</h3>
            <p className="text-xs text-slate-500">These rules are enforced live at the POS counter after saving</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2 xl:grid-cols-5">
          <Field label="Default Credit Cap" hint="Applied to newly registered farmers">
            <Input type="number" min={0} value={defaultCap} onChange={(e) => setDefaultCap(e.target.value)} />
          </Field>
          <Field label="Overdue Grace Period">
            <Select value={grace} onChange={(e) => setGrace(e.target.value)}>
              <option value="15">15 Days</option>
              <option value="30">30 Days (Standard Harvest Cycle)</option>
              <option value="45">45 Days</option>
              <option value="60">60 Days</option>
            </Select>
          </Field>
          <Field label="Risk Warning Threshold (%)" hint="Cashier alerted when utilization crosses this">
            <Input type="number" min={1} max={100} value={risk} onChange={(e) => setRisk(e.target.value)} />
          </Field>
          <Field label="Seasonal Multiplier (Peak Crop)">
            <Select value={multiplier} onChange={(e) => setMultiplier(e.target.value)}>
              <option value="1.0">1.0x (Standard Limits)</option>
              <option value="1.2">1.2x (Wheat / Rabi Sowing)</option>
              <option value="1.5">1.5x (Cotton &amp; Rice / Kharif)</option>
            </Select>
          </Field>
          <div className="flex flex-col justify-between">
            <label className="flex items-start gap-2 rounded-lg border border-slate-200 p-3">
              <input
                type="checkbox"
                checked={strict}
                onChange={(e) => setStrict(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-brand-600"
              />
              <span className="text-[11px] font-semibold leading-snug text-slate-600">
                Automatically block counter billing if farmer exceeds maximum credit limit
              </span>
            </label>
            <Button className="mt-2" onClick={() => void savePolicy()}>
              Save Business Policy Rules
            </Button>
          </div>
        </div>
      </Card>

      {/* Party ledger */}
      <Card className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <CalendarClock className="h-4 w-4 text-brand-600" /> Party Ledger
          </h3>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search party name, phone or village…"
            className="w-full sm:w-80"
          />
        </div>
        {ledger.length === 0 ? (
          <EmptyState
            icon={<BookOpenText className="h-6 w-6" />}
            title={query ? 'No parties match your search' : 'No outstanding credit on the ledger'}
            description={
              query
                ? 'Try a different name, phone or village.'
                : 'Credit extended at the counter and settlements recorded here appear in real time.'
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-2.5 font-bold">Party</th>
                  <th className="px-3 py-2.5 font-bold">Village / Tehsil</th>
                  <th className="px-3 py-2.5 text-right font-bold">Custom Limit</th>
                  <th className="px-3 py-2.5 text-right font-bold">Effective Cap</th>
                  <th className="px-3 py-2.5 text-right font-bold">Balance</th>
                  <th className="px-3 py-2.5 text-center font-bold">Utilization</th>
                  <th className="px-3 py-2.5 font-bold">Last Payment</th>
                  <th className="px-5 py-2.5 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {ledger.map((c) => {
                  const cap = (c.creditLimit ?? settings.creditDefaultCap) * settings.seasonalMultiplier;
                  const pct = cap > 0 ? (c.balance / cap) * 100 : 0;
                  const lastPay = payments.filter((p) => p.customerId === c.id).sort((a, b) => b.date.localeCompare(a.date))[0];
                  return (
                    <tr key={c.id} className="transition hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <button
                          type="button"
                          onClick={() => navigate({ name: 'customer-detail', customerId: c.id })}
                          className="font-bold text-slate-800 hover:text-brand-700 hover:underline"
                        >
                          {c.fullName}
                        </button>
                        <span className="ml-2 text-xs text-slate-400">{c.phone}</span>
                      </td>
                      <td className="px-3 py-3 text-slate-600">{c.village || '—'}</td>
                      <td className="px-3 py-3 text-right text-slate-600">
                        {c.creditLimit === null ? <span className="text-slate-400">Default</span> : fmtMoney(c.creditLimit, sym)}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-slate-700">
                        {fmtMoney(cap, sym)}
                        <span className="ml-1 text-[10px] text-slate-400">×{settings.seasonalMultiplier}</span>
                      </td>
                      <td className="px-3 py-3 text-right font-extrabold text-slate-900">{fmtMoney(c.balance, sym)}</td>
                      <td className="px-3 py-3 text-center">
                        <Badge tone={utilTone(pct)}>
                          <Percent className="h-3 w-3" /> {fmtPct(pct)}
                        </Badge>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-500">
                        {lastPay ? `${fmtDate(lastPay.date)} · ${fmtMoney(lastPay.amount, sym)}` : '—'}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex justify-end gap-1.5">
                          <Button variant="secondary" size="sm" onClick={() => setSettleFor(c)}>
                            Settle / Receive Payment
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => navigate({ name: 'customer-detail', customerId: c.id })}>
                            View Ledger
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <SettlePaymentModal
        open={settleFor !== null}
        customer={settleFor}
        onClose={() => setSettleFor(null)}
      />

      <div className={cn('mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[11px] text-slate-400 shadow-card')}>
        Grace period {settings.overdueGraceDays} days · Risk threshold {settings.riskThresholdPct}% · Seasonal multiplier{' '}
        {settings.seasonalMultiplier}× · Strict enforcement {settings.strictEnforcement ? 'ACTIVE' : 'off (advisory warnings only)'}
      </div>
    </div>
  );
}
