import { useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, Eye, Printer } from 'lucide-react';
import { Badge, Button, Card, EmptyState, PageHeader, usePrintJob } from '@/components/ui';
import { useApp } from '@/store/AppContext';
import { DatePickerPopover, type DateSelection } from '@/components/Calendar';
import { ReportDoc, type ReportKpi, type ReportSection } from '@/components/PrintDocs';
import { currencySymbol, fmtDate, fmtMoney, isoDay, shortDay, todayISO } from '@/lib/utils';
import type { Invoice, Payment } from '@/lib/types';

function initialSelection(): DateSelection {
  const today = todayISO();
  return { start: today, end: today };
}

function shiftRange(days: number): DateSelection {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);
  return { start: isoDay(start), end: isoDay(end) };
}

interface RangeData {
  invoices: Invoice[];
  payments: Payment[];
  cashFromSales: number;
  paymentsTotal: number;
  cashIn: number;
  creditOut: number;
  totalSales: number;
}

function useRangeData(start: string, end: string): RangeData {
  const { invoices, payments } = useApp();
  return useMemo(() => {
    const inv = invoices.filter((i) => i.date >= start && i.date <= end);
    const pay = payments.filter((p) => p.date >= start && p.date <= end);
    const cashFromSales = inv.reduce((s, i) => s + i.cashAmount, 0);
    const paymentsTotal = pay.reduce((s, p) => s + p.amount, 0);
    const creditOut = inv.reduce((s, i) => s + i.creditAmount, 0);
    const totalSales = inv.reduce((s, i) => s + i.total, 0);
    return { invoices: inv, payments: pay, cashFromSales, paymentsTotal, cashIn: cashFromSales + paymentsTotal, creditOut, totalSales };
  }, [invoices, payments, start, end]);
}

function buildSections(d: RangeData, sym: string): ReportSection[] {
  const dayBook: string[][] = [
    ...d.invoices.map((i) => [
      fmtDate(i.date),
      'INVOICE',
      i.invoiceNo,
      i.customerName,
      fmtMoney(i.cashAmount, sym),
      fmtMoney(i.creditAmount, sym),
      fmtMoney(i.total, sym),
    ]),
    ...d.payments.map((p) => [
      fmtDate(p.date),
      'PAYMENT',
      'SETTLE',
      `${p.customerName} (${p.method})`,
      fmtMoney(p.amount, sym),
      fmtMoney(0, sym),
      fmtMoney(p.amount, sym),
    ]),
  ].sort((a, b) => a[0].localeCompare(b[0]));

  const creditByParty = new Map<string, number>();
  for (const i of d.invoices) {
    if (i.creditAmount <= 0) continue;
    creditByParty.set(i.customerName, (creditByParty.get(i.customerName) ?? 0) + i.creditAmount);
  }

  return [
    {
      title: 'Day Book — Cash In / Credit Extended',
      columns: ['Date', 'Type', 'Reference', 'Party', 'Cash In', 'Credit Out', 'Amount'],
      rows: dayBook,
      numericFrom: 4,
      totalsRow: ['TOTAL', '', '', '', fmtMoney(d.cashIn, sym), fmtMoney(d.creditOut, sym), fmtMoney(d.totalSales + d.paymentsTotal, sym)],
    },
    {
      title: 'Credit Issued by Party',
      columns: ['Party', 'Credit Extended'],
      rows: Array.from(creditByParty.entries()).map(([k, v]) => [k, fmtMoney(v, sym)]),
      numericFrom: 1,
      totalsRow: ['TOTAL', fmtMoney(d.creditOut, sym)],
    },
    {
      title: 'Payments Received (Settlements)',
      columns: ['Date', 'Party', 'Method', 'Note', 'Amount'],
      rows: d.payments.map((p) => [fmtDate(p.date), p.customerName, p.method, p.note || '—', fmtMoney(p.amount, sym)]),
      numericFrom: 4,
      totalsRow: ['TOTAL', '', '', '', fmtMoney(d.paymentsTotal, sym)],
    },
  ];
}

export function ReportsPage() {
  const { settings, customers } = useApp();
  const sym = currencySymbol(settings.currency);
  const [mode, setMode] = useState<'single' | 'range'>('single');
  const [sel, setSel] = useState<DateSelection>(initialSelection);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [printJob, setPrintJob] = useState(0);

  usePrintJob(printJob > 0, () => setPrintJob(0));

  const data = useRangeData(sel.start, sel.end);
  const marketCredit = useMemo(() => customers.reduce((s, c) => s + c.balance, 0), [customers]);

  const kpis: ReportKpi[] = [
    { label: 'Today Cash In-Hand', value: fmtMoney(data.cashIn, sym) },
    { label: 'Today Credit Extended', value: fmtMoney(data.creditOut, sym) },
    { label: 'Total Day Sales', value: fmtMoney(data.totalSales, sym) },
    { label: 'Total Market Credit', value: fmtMoney(marketCredit, sym) },
  ];

  const dateLabel =
    sel.start === sel.end ? fmtDate(sel.start) : `${fmtDate(sel.start)} to ${fmtDate(sel.end)}`;
  const sections = buildSections(data, sym);

  function download() {
    setPreviewOpen(false);
    setPrintJob((n) => n + 1);
  }

  return (
    <div>
      <PageHeader
        title="Daily Day Book & MIS Executive Reports"
        subtitle="Full interactive calendar — pick any historical date or date range to audit cash, credit and settlements"
      >
        <Badge tone="brand">{dateLabel}</Badge>
      </PageHeader>

      <Card className="mb-4 flex flex-wrap items-end gap-3 px-4 py-3">
        <div>
          <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-400">Report Period</p>
          <div className="flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('single');
                setSel({ start: sel.start, end: sel.start });
              }}
              className={`rounded-md px-3 py-1 text-[11px] font-bold transition ${mode === 'single' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500'}`}
            >
              Single Day
            </button>
            <button
              type="button"
              onClick={() => setMode('range')}
              className={`rounded-md px-3 py-1 text-[11px] font-bold transition ${mode === 'range' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500'}`}
            >
              Date Range
            </button>
          </div>
        </div>
        <DatePickerPopover
          mode={mode}
          value={sel}
          allowModeToggle={false}
          onChange={(v, m) => {
            setSel(v);
            setMode(m);
          }}
        />
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Today', r: shiftRange(0) },
            { label: 'Yesterday', r: (() => { const y = new Date(); y.setDate(y.getDate() - 1); const t = isoDay(y); return { start: t, end: t }; })() },
            { label: 'Last 7 Days', r: shiftRange(6) },
            { label: 'Last 30 Days', r: shiftRange(29) },
          ].map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => setSel(q.r)}
              className="rounded-full border border-slate-200 px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
            >
              {q.label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => setPreviewOpen(true)}>
            <Eye className="h-4 w-4" /> View Report
          </Button>
          <Button onClick={download}>
            <Printer className="h-4 w-4" /> Download Report
          </Button>
        </div>
      </Card>

      {/* KPI cards for the selected period */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <Card key={k.label} className="p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <CalendarDays className="h-3.5 w-3.5" /> {k.label}
            </p>
            <p className={`mt-1 text-xl font-extrabold ${i === 0 ? 'text-emerald-700' : i === 1 ? 'text-red-700' : i === 2 ? 'text-slate-900' : 'text-red-800'}`}>
              {k.value}
            </p>
            {i === 0 ? (
              <p className="text-[11px] text-slate-500">
                Counter cash {fmtMoney(data.cashFromSales, sym)} + settlements {fmtMoney(data.paymentsTotal, sym)}
              </p>
            ) : null}
          </Card>
        ))}
      </div>

      {/* On-screen audit tables */}
      <Card className="mt-4">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-800">Day Book — Cash In / Credit Extended</h3>
          <Badge tone="slate">{data.invoices.length + data.payments.length} entries</Badge>
        </div>
        {data.invoices.length + data.payments.length === 0 ? (
          <EmptyState
            icon={<CalendarDays className="h-6 w-6" />}
            title="No entries for the selected period"
            description="Pick another date or range with the calendar above — invoices and settlements for that window will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-2.5 font-bold">Date</th>
                  <th className="px-3 py-2.5 font-bold">Type</th>
                  <th className="px-3 py-2.5 font-bold">Reference</th>
                  <th className="px-3 py-2.5 font-bold">Party</th>
                  <th className="px-3 py-2.5 text-right font-bold">Cash In</th>
                  <th className="px-3 py-2.5 text-right font-bold">Credit Out</th>
                  <th className="px-5 py-2.5 text-right font-bold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {[
                  ...data.invoices.map((i) => ({ kind: 'invoice' as const, inv: i })),
                  ...data.payments.map((p) => ({ kind: 'payment' as const, pay: p })),
                ]
                  .sort((a, b) => (a.kind === 'invoice' ? a.inv.date : a.pay.date).localeCompare(b.kind === 'invoice' ? b.inv.date : b.pay.date))
                  .map((row, idx) =>
                    row.kind === 'invoice' ? (
                      <tr key={'i' + row.inv!.id + idx} className="transition hover:bg-slate-50/60">
                        <td className="px-5 py-2.5 text-slate-600">{fmtDate(row.inv!.date)}</td>
                        <td className="px-3 py-2.5"><Badge tone="blue">Invoice</Badge></td>
                        <td className="px-3 py-2.5 font-bold text-slate-700">{row.inv!.invoiceNo}</td>
                        <td className="px-3 py-2.5 text-slate-600">{row.inv!.customerName}</td>
                        <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">{fmtMoney(row.inv!.cashAmount, sym)}</td>
                        <td className="px-3 py-2.5 text-right font-semibold text-red-700">{fmtMoney(row.inv!.creditAmount, sym)}</td>
                        <td className="px-5 py-2.5 text-right font-extrabold">{fmtMoney(row.inv!.total, sym)}</td>
                      </tr>
                    ) : (
                      <tr key={'p' + row.pay!.id + idx} className="transition hover:bg-slate-50/60">
                        <td className="px-5 py-2.5 text-slate-600">{fmtDate(row.pay!.date)}</td>
                        <td className="px-3 py-2.5"><Badge tone="emerald">Payment</Badge></td>
                        <td className="px-3 py-2.5 font-bold text-slate-700">Settlement</td>
                        <td className="px-3 py-2.5 text-slate-600">{row.pay!.customerName} ({row.pay!.method})</td>
                        <td className="px-3 py-2.5 text-right font-semibold text-emerald-700">{fmtMoney(row.pay!.amount, sym)}</td>
                        <td className="px-3 py-2.5 text-right text-slate-300">—</td>
                        <td className="px-5 py-2.5 text-right font-extrabold">{fmtMoney(row.pay!.amount, sym)}</td>
                      </tr>
                    ),
                  )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Full-screen report preview modal */}
      {previewOpen ? (
        <div className="fixed inset-0 z-50 overflow-auto bg-slate-200/80">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3 print:hidden">
            <p className="text-sm font-bold text-slate-800">
              Report Preview — {dateLabel}
            </p>
            <div className="flex gap-2">
              <Button size="sm" onClick={download}>
                <Printer className="h-3.5 w-3.5" /> Print / Download PDF
              </Button>
              <Button size="sm" variant="outline" onClick={() => setPreviewOpen(false)}>
                Close Preview
              </Button>
            </div>
          </div>
          <div className="mx-auto my-6 max-w-3xl shadow-pop">
            <ReportDoc settings={settings} title="Daily Day Book & MIS Executive Report" dateLabel={dateLabel} kpis={kpis} sections={sections} />
          </div>
        </div>
      ) : null}

      {/* Hidden print root for Download Report */}
      {printJob > 0 ? (
        <div className="print-root" key={printJob}>
          <ReportDoc settings={settings} title="Daily Day Book & MIS Executive Report" dateLabel={dateLabel} kpis={kpis} sections={sections} />
        </div>
      ) : null}
    </div>
  );
}

// ---------------- Daily Ledger & MIS backpage ----------------
export function DailyMisPage() {
  const { settings, customers, back, navigate } = useApp();
  const sym = currencySymbol(settings.currency);
  const [sel, setSel] = useState<DateSelection>(initialSelection);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [printJob, setPrintJob] = useState(0);

  usePrintJob(printJob > 0, () => setPrintJob(0));

  const data = useRangeData(sel.start, sel.end);
  const marketCredit = useMemo(() => customers.reduce((s, c) => s + c.balance, 0), [customers]);
  const dateLabel = sel.start === sel.end ? fmtDate(sel.start) : `${fmtDate(sel.start)} to ${fmtDate(sel.end)}`;

  const kpis: ReportKpi[] = [
    { label: 'Today Cash In-Hand', value: fmtMoney(data.cashIn, sym) },
    { label: 'Today Credit Extended', value: fmtMoney(data.creditOut, sym) },
    { label: 'Total Day Sales', value: fmtMoney(data.totalSales, sym) },
    { label: 'Total Market Credit', value: fmtMoney(marketCredit, sym) },
  ];

  const cashAudit: ReportSection = {
    title: 'Daily Cash Audit',
    columns: ['Source', 'Amount'],
    rows: [
      ['Counter Cash Sales', fmtMoney(data.cashFromSales, sym)],
      ['Payments Received (Settlements)', fmtMoney(data.paymentsTotal, sym)],
    ],
    numericFrom: 1,
    totalsRow: ['Total Cash In-Hand', fmtMoney(data.cashIn, sym)],
  };

  const sections = [cashAudit, ...buildSections(data, sym).slice(0, 2)];

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => back()}>
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate({ name: 'reports' })}
        >
          <CalendarDays className="h-3.5 w-3.5" /> Open Full Reports
        </Button>
      </div>
      <PageHeader title="Daily Ledger & MIS" subtitle="Complete daily cash-in, cash-out and credit audit backpage">
        <Badge tone="brand">{dateLabel}</Badge>
      </PageHeader>

      <Card className="mb-4 flex flex-wrap items-end gap-3 px-4 py-3">
        <DatePickerPopover mode="single" value={sel} onChange={(v) => setSel(v)} />
        <div className="ml-auto flex gap-2">
          <Button variant="outline" onClick={() => setPreviewOpen(true)}>
            <Eye className="h-4 w-4" /> View Report
          </Button>
          <Button onClick={() => { setPreviewOpen(false); setPrintJob((n) => n + 1); }}>
            <Printer className="h-4 w-4" /> Download Report
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label} className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{k.label}</p>
            <p className="mt-1 text-xl font-extrabold text-slate-900">{k.value}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="text-sm font-bold text-slate-800">Daily Cash Audit — {dateLabel}</h3>
          </div>
          <div className="space-y-2 p-5 text-sm">
            <div className="flex justify-between rounded-lg border border-slate-100 px-3 py-2">
              <span className="text-slate-500">Counter Cash Sales ({data.invoices.filter((i) => i.cashAmount > 0).length} invoices)</span>
              <span className="font-bold text-emerald-700">{fmtMoney(data.cashFromSales, sym)}</span>
            </div>
            <div className="flex justify-between rounded-lg border border-slate-100 px-3 py-2">
              <span className="text-slate-500">Payments Received ({data.payments.length} settlements)</span>
              <span className="font-bold text-emerald-700">{fmtMoney(data.paymentsTotal, sym)}</span>
            </div>
            <div className="flex justify-between rounded-lg bg-brand-50 px-3 py-2">
              <span className="font-bold text-brand-800">Total Cash In-Hand</span>
              <span className="text-lg font-extrabold text-brand-800">{fmtMoney(data.cashIn, sym)}</span>
            </div>
            <div className="flex justify-between rounded-lg border border-slate-100 px-3 py-2">
              <span className="text-slate-500">Credit Extended to Parties</span>
              <span className="font-bold text-red-700">{fmtMoney(data.creditOut, sym)}</span>
            </div>
          </div>
        </Card>

        <Card>
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="text-sm font-bold text-slate-800">Credit Audit — Credit Issued by Party</h3>
          </div>
          {data.invoices.filter((i) => i.creditAmount > 0).length === 0 ? (
            <EmptyState icon={<CalendarDays className="h-6 w-6" />} title="No credit issued on this date" description="Credit (Khata) invoices for the selected date will be listed here." />
          ) : (
            <div className="divide-y divide-slate-50">
              {data.invoices
                .filter((i) => i.creditAmount > 0)
                .map((i) => (
                  <div key={i.id} className="flex items-center justify-between px-5 py-2.5">
                    <div>
                      <p className="text-xs font-bold text-slate-700">{i.customerName}</p>
                      <p className="text-[11px] text-slate-400">{i.invoiceNo} · {shortDay(i.date)}</p>
                    </div>
                    <span className="text-sm font-extrabold text-red-700">{fmtMoney(i.creditAmount, sym)}</span>
                  </div>
                ))}
            </div>
          )}
        </Card>
      </div>

      {previewOpen ? (
        <div className="fixed inset-0 z-50 overflow-auto bg-slate-200/80">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3 print:hidden">
            <p className="text-sm font-bold text-slate-800">Report Preview — Daily Ledger &amp; MIS ({dateLabel})</p>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => { setPreviewOpen(false); setPrintJob((n) => n + 1); }}>
                <Printer className="h-3.5 w-3.5" /> Print / Download PDF
              </Button>
              <Button size="sm" variant="outline" onClick={() => setPreviewOpen(false)}>
                Close Preview
              </Button>
            </div>
          </div>
          <div className="mx-auto my-6 max-w-3xl shadow-pop">
            <ReportDoc settings={settings} title="Daily Ledger & MIS" dateLabel={dateLabel} kpis={kpis} sections={sections} />
          </div>
        </div>
      ) : null}

      {printJob > 0 ? (
        <div className="print-root" key={printJob}>
          <ReportDoc settings={settings} title="Daily Ledger & MIS" dateLabel={dateLabel} kpis={kpis} sections={sections} />
        </div>
      ) : null}
    </div>
  );
}
