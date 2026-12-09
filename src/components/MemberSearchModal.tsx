import { useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { Badge, Modal, SearchInput } from '@/components/ui';
import { currencySymbol, fmtMoney } from '@/lib/utils';
import { useApp } from '@/store/AppContext';
import type { Customer } from '@/lib/types';

/**
 * Searchable recipient / member picker.
 * Populated live from the registered Customers table — no hardcoded counts.
 * Styled to match the Inventory search interface. Mounts fresh on every open
 * (internal state initializes each time the modal renders).
 */
export function MemberSearchModal({
  open,
  onClose,
  onSelect,
  title = 'Search Member — Registered Farmers & Parties',
  includeWalkIn = false,
  presetId,
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (customer: Customer | null) => void; // null => Walk-in
  title?: string;
  includeWalkIn?: boolean;
  presetId?: string;
}) {
  const { customers, settings } = useApp();
  const [query, setQuery] = useState(presetId ?? '');
  const sym = currencySymbol(settings.currency);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.phone.replace(/[^\d]/g, '').includes(q.replace(/[^\d]/g, '')) ||
        c.id.toLowerCase().includes(q) ||
        c.village.toLowerCase().includes(q),
    );
  }, [customers, query]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      subtitle="Populated live from your registered Customers table"
      width="max-w-xl"
    >
      <div className="space-y-3">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Search by name, phone, ID or village…"
          autoFocus
        />
        {includeWalkIn ? (
          <button
            type="button"
            onClick={() => { onSelect(null); onClose(); }}
            className="flex w-full items-center justify-between rounded-xl border-2 border-dashed border-slate-200 px-4 py-3 text-left transition hover:border-brand-300 hover:bg-brand-50/40"
          >
            <span>
              <span className="block text-sm font-bold text-slate-700">Walk-in Cash Customer</span>
              <span className="block text-xs text-slate-400">Counter sale settled in cash — no ledger entry</span>
            </span>
            <Badge tone="slate">Cash</Badge>
          </button>
        ) : null}
        <div className="max-h-[340px] space-y-1.5 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/50 p-1.5">
          {filtered.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">
              {customers.length === 0
                ? 'No customers registered yet — add farmers in the Customers module first.'
                : 'No customers match this search. Try another name, phone or village.'}
            </p>
          ) : (
            filtered.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => { onSelect(c); onClose(); }}
                className="flex w-full items-center gap-3 rounded-lg border border-transparent bg-white px-3 py-2.5 text-left transition hover:border-brand-200 hover:shadow-sm"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                  {c.fullName.split(/\s+/).slice(0, 2).map((p) => (p[0] ?? '').toUpperCase()).join('') || '?'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-slate-800">{c.fullName}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {c.phone || 'No phone'} · {c.village || '—'}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-xs font-semibold text-slate-600">{fmtMoney(c.balance, sym)}</span>
                  <span className="block text-[10px] text-slate-400">balance</span>
                </span>
              </button>
            ))
          )}
        </div>
        <p className="flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" />
            Showing {filtered.length} of {customers.length} registered customers
          </span>
          <span>Tap a row to select the recipient</span>
        </p>
      </div>
    </Modal>
  );
}
