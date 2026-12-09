import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  Receipt,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Select,
  utilTone,
} from '@/components/ui';
import { SettlePaymentModal } from '@/components/SettlePaymentModal';
import { useApp } from '@/store/AppContext';
import { cn, currencySymbol, fmtDate, fmtDateTime, fmtMoney, fmtPct, uuid } from '@/lib/utils';
import type { Customer, CustomerStatus } from '@/lib/types';

function CustomerFormModal({
  open,
  onClose,
  editing,
}: {
  open: boolean;
  onClose: () => void;
  editing: Customer | null;
}) {
  const { addCustomer, updateCustomer, toast, settings } = useApp();
  const [fullName, setFullName] = useState(editing?.fullName ?? '');
  const [phone, setPhone] = useState(editing?.phone ?? '');
  const [village, setVillage] = useState(editing?.village ?? '');
  const [limit, setLimit] = useState(editing?.creditLimit !== null && editing?.creditLimit !== undefined ? String(editing.creditLimit) : '');
  const [status, setStatus] = useState<CustomerStatus>(editing?.status ?? 'Active');
  const [busy, setBusy] = useState(false);

  async function save() {
    const name = fullName.trim();
    if (!name) {
      toast('Enter the farmer / party full name.', 'error');
      return;
    }
    const parsedLimit = limit.trim() === '' ? null : Number(limit);
    if (parsedLimit !== null && (!Number.isFinite(parsedLimit) || parsedLimit < 0)) {
      toast('Custom credit limit must be a non-negative amount (or leave blank for the default cap).', 'error');
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        await updateCustomer({ ...editing, fullName: name, phone: phone.trim(), village: village.trim(), creditLimit: parsedLimit, status });
        toast(`${name} updated.`);
      } else {
        await addCustomer({
          id: uuid(),
          fullName: name,
          phone: phone.trim(),
          village: village.trim(),
          creditLimit: parsedLimit,
          balance: 0,
          status,
          createdAt: new Date().toISOString(),
        });
        toast(`${name} registered — default credit cap ${fmtMoney(settings.creditDefaultCap, currencySymbol(settings.currency))} applies.`);
      }
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Customer' : 'Register New Customer'}
      subtitle="Farmers & parties directory — Credit (Khata) ledger owner"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void save()} disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save Changes' : 'Register Customer'}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Field label="Full Name">
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g., Muhammad Aslam" />
          </Field>
        </div>
        <Field label="Phone / WhatsApp Number">
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g., 0300-1234567" />
        </Field>
        <Field label="Village / Tehsil">
          <Input value={village} onChange={(e) => setVillage(e.target.value)} placeholder="e.g., Chak 238 / GB" />
        </Field>
        <Field label="Custom Credit Limit" hint="Blank = tenant default cap">
          <Input type="number" min={0} value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="Default" />
        </Field>
        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value as CustomerStatus)}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Blocked">Blocked</option>
          </Select>
        </Field>
      </div>
    </Modal>
  );
}

export function CustomersPage() {
  const { customers, settings, navigate } = useApp();
  const sym = currencySymbol(settings.currency);
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [openSeq, setOpenSeq] = useState(0);

  function openForm(c: Customer | null) {
    setEditing(c);
    setOpenSeq((s) => s + 1);
    setFormOpen(true);
  }

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.phone.replace(/[^\d]/g, '').includes(q.replace(/[^\d]/g, '')) ||
        c.village.toLowerCase().includes(q),
    );
  }, [customers, query]);

  return (
    <div>
      <PageHeader title="Customers — Farmers & Parties" subtitle="Directory with custom credit limits, balances and complete ledgers">
        <Button onClick={() => openForm(null)}>
          <Plus className="h-4 w-4" /> Register Customer
        </Button>
      </PageHeader>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Users className="h-4 w-4 text-brand-600" /> Registered Directory
          </h3>
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name, phone or village…" className="w-full sm:w-80" />
        </div>
        {list.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title={query ? 'No customers match your search' : 'No customers registered yet'}
            description={
              query
                ? 'Try another name, phone number or village.'
                : 'Register farmers and parties to extend Credit (Khata), track balances and send payment reminders.'
            }
            action={
              query ? (
                <Button variant="outline" size="sm" onClick={() => setQuery('')}>Clear Search</Button>
              ) : (
                <Button size="sm" onClick={() => openForm(null)}>
                  <Plus className="h-3.5 w-3.5" /> Register Customer
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-2.5 font-bold">Full Name</th>
                  <th className="px-3 py-2.5 font-bold">Phone / WhatsApp</th>
                  <th className="px-3 py-2.5 font-bold">Village / Tehsil</th>
                  <th className="px-3 py-2.5 text-right font-bold">Custom Limit</th>
                  <th className="px-3 py-2.5 text-right font-bold">Current Balance</th>
                  <th className="px-3 py-2.5 font-bold">Status</th>
                  <th className="px-5 py-2.5 text-right font-bold">Ledger</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {list.map((c) => {
                  const cap = (c.creditLimit ?? settings.creditDefaultCap) * settings.seasonalMultiplier;
                  const pct = cap > 0 ? (c.balance / cap) * 100 : 0;
                  return (
                    <tr key={c.id} className="cursor-pointer transition hover:bg-slate-50/60" onClick={() => navigate({ name: 'customer-detail', customerId: c.id })}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">
                            {c.fullName.split(/\s+/).slice(0, 2).map((p) => (p[0] ?? '').toUpperCase()).join('')}
                          </span>
                          <span className="font-bold text-slate-800">{c.fullName}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-600">{c.phone || '—'}</td>
                      <td className="px-3 py-3 text-slate-600">{c.village || '—'}</td>
                      <td className="px-3 py-3 text-right text-slate-600">
                        {c.creditLimit === null ? <span className="text-slate-400">Default</span> : fmtMoney(c.creditLimit, sym)}
                        <span className="ml-1 text-[10px] text-slate-400">({fmtPct(pct)} used)</span>
                      </td>
                      <td className="px-3 py-3 text-right font-extrabold text-slate-900">{fmtMoney(c.balance, sym)}</td>
                      <td className="px-3 py-3">
                        <Badge tone={c.status === 'Active' ? 'emerald' : c.status === 'Inactive' ? 'slate' : 'red'}>{c.status}</Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate({ name: 'customer-detail', customerId: c.id });
                          }}
                        >
                          Open
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <CustomerFormModal key={`${editing?.id ?? 'new'}-${openSeq}`} open={formOpen} onClose={() => setFormOpen(false)} editing={editing} />
    </div>
  );
}

export function CustomerDetailPage() {
  const { route, customerById, invoices, payments, settings, back, navigate } = useApp();
  const sym = currencySymbol(settings.currency);
  const customer = customerById(route.customerId ?? '');

  const [settleOpen, setSettleOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const history = useMemo(() => {
    if (!customer) return [];
    const rows: Array<{ id: string; kind: 'sale' | 'payment'; date: string; createdAt: string; label: string; ref: string; cash: number; credit: number; total: number }> = [];
    for (const inv of invoices.filter((i) => i.customerId === customer.id)) {
      rows.push({
        id: inv.id,
        kind: 'sale',
        date: inv.date,
        createdAt: inv.createdAt,
        label: `Invoice ${inv.invoiceNo} (${inv.items.map((i) => `${i.itemName} ×${i.qty}`).join(', ')})`,
        ref: inv.paymentMode,
        cash: inv.cashAmount,
        credit: inv.creditAmount,
        total: inv.total,
      });
    }
    for (const p of payments.filter((p) => p.customerId === customer.id)) {
      rows.push({
        id: p.id,
        kind: 'payment',
        date: p.date,
        createdAt: p.createdAt,
        label: p.note ? `Payment received — ${p.note}` : 'Payment received',
        ref: p.method,
        cash: p.amount,
        credit: 0,
        total: p.amount,
      });
    }
    return rows.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [customer, invoices, payments]);

  const lifetime = useMemo(() => {
    const sales = invoices.filter((i) => i.customerId === (customer?.id ?? '')).reduce((s, i) => s + i.total, 0);
    const paid = payments.filter((p) => p.customerId === (customer?.id ?? '')).reduce((s, p) => s + p.amount, 0);
    return { sales, paid };
  }, [invoices, payments, customer]);

  if (!customer) {
    return (
      <div>
        <Button variant="outline" size="sm" onClick={back} className="mb-3">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Customers
        </Button>
        <EmptyState icon={<UserRound className="h-6 w-6" />} title="Customer not found" description="This party may have been removed. Return to the directory." />
      </div>
    );
  }

  const cap = (customer.creditLimit ?? settings.creditDefaultCap) * settings.seasonalMultiplier;
  const pct = cap > 0 ? (customer.balance / cap) * 100 : 0;

  return (
    <div>
      <Button variant="outline" size="sm" onClick={back} className="mb-3">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Customers
      </Button>
      <PageHeader title={customer.fullName} subtitle={`Complete transaction and payment history ledger · ${customer.village || 'No village on file'}`}>
        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
          <Pencil className="h-3.5 w-3.5" /> Edit
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate({ name: 'messaging', presetRecipientId: customer.id })}
        >
          <MessageSquare className="h-3.5 w-3.5" /> Send Message
        </Button>
        <Button size="sm" onClick={() => setSettleOpen(true)}>
          <Wallet className="h-3.5 w-3.5" /> Settle / Receive Payment
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
              {customer.fullName.split(/\s+/).slice(0, 2).map((p) => (p[0] ?? '').toUpperCase()).join('')}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-800">{customer.fullName}</p>
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Phone className="h-3 w-3" /> {customer.phone || 'No phone on file'}
              </p>
            </div>
          </div>
          <div className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Village / Tehsil</span>
              <span className="font-semibold text-slate-700">{customer.village || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Custom Credit Limit</span>
              <span className="font-semibold text-slate-700">
                {customer.creditLimit === null ? 'Default cap' : fmtMoney(customer.creditLimit, sym)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Effective Cap (×{settings.seasonalMultiplier})</span>
              <span className="font-semibold text-slate-700">{fmtMoney(cap, sym)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Status</span>
              <Badge tone={customer.status === 'Active' ? 'emerald' : customer.status === 'Inactive' ? 'slate' : 'red'}>{customer.status}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Registered</span>
              <span className="font-semibold text-slate-700">{fmtDate(customer.createdAt.slice(0, 10))}</span>
            </div>
          </div>
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-[11px] font-semibold">
              <span className="text-slate-500">Credit utilization</span>
              <span className={cn('font-bold', pct >= 100 ? 'text-red-600' : pct >= settings.riskThresholdPct ? 'text-amber-600' : 'text-emerald-600')}>
                {fmtPct(pct)}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className={cn('h-full rounded-full', pct >= 100 ? 'bg-red-500' : pct >= settings.riskThresholdPct ? 'bg-amber-500' : 'bg-emerald-500')}
                style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
              />
            </div>
            <Badge tone={utilTone(pct)} className="mt-2">
              Current Balance: {fmtMoney(customer.balance, sym)}
            </Badge>
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <div className="grid grid-cols-3 gap-3">
            <Card className="p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Lifetime Purchases</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900">{fmtMoney(lifetime.sales, sym)}</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Lifetime Payments</p>
              <p className="mt-1 text-lg font-extrabold text-emerald-700">{fmtMoney(lifetime.paid, sym)}</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Outstanding Credit</p>
              <p className={cn('mt-1 text-lg font-extrabold', customer.balance > 0 ? 'text-red-700' : 'text-emerald-700')}>
                {fmtMoney(customer.balance, sym)}
              </p>
            </Card>
          </div>

          <Card>
            <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
              <Receipt className="h-4 w-4 text-brand-600" />
              <h3 className="text-sm font-bold text-slate-800">Transaction &amp; Payment History</h3>
            </div>
            {history.length === 0 ? (
              <EmptyState icon={<Receipt className="h-6 w-6" />} title="No transactions yet" description="Counter invoices and settlements for this party will be listed here." />
            ) : (
              <div className="max-h-[420px] divide-y divide-slate-50 overflow-y-auto">
                {history.map((h) => (
                  <div key={h.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <span className={cn('rounded-lg p-2', h.kind === 'payment' ? 'bg-emerald-50 text-emerald-600' : 'bg-brand-50 text-brand-600')}>
                      {h.kind === 'payment' ? <Wallet className="h-4 w-4" /> : <Receipt className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-800">{h.label}</p>
                      <p className="text-[11px] text-slate-400">{fmtDateTime(h.createdAt)}</p>
                    </div>
                    <Badge tone={h.kind === 'payment' ? 'emerald' : h.ref === 'Cash' ? 'emerald' : h.ref === 'Credit' ? 'red' : 'blue'}>
                      {h.kind === 'payment' ? h.ref : h.ref}
                    </Badge>
                    {h.credit > 0 ? (
                      <span className="text-xs font-semibold text-red-600">Credit {fmtMoney(h.credit, sym)}</span>
                    ) : null}
                    <span className="text-sm font-extrabold text-slate-900">{fmtMoney(h.total, sym)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <SettlePaymentModal open={settleOpen} customer={customer} onClose={() => setSettleOpen(false)} />
      {editOpen ? (
        <CustomerFormModalOpen id={customer.id} onClose={() => setEditOpen(false)} />
      ) : null}
    </div>
  );
}

/** Re-mounts the customer form for the current record (fresh state per open). */
function CustomerFormModalOpen({ id, onClose }: { id: string; onClose: () => void }) {
  const { customerById } = useApp();
  const c = customerById(id);
  if (!c) return null;
  return <CustomerFormModal key={c.id + 'edit'} open onClose={onClose} editing={c} />;
}
