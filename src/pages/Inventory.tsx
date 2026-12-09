import { useMemo, useState } from 'react';
import { AlertTriangle, Layers, Package, Plus, TrendingUp } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  SearchInput,
  Select,
} from '@/components/ui';
import { useApp } from '@/store/AppContext';
import { cn, currencySymbol, fmtMoney, fmtNum, uuid } from '@/lib/utils';
import type { InventoryBatch } from '@/lib/types';

const LOCATIONS = ['Multi-locations A', 'Multi-locations B', 'Multi-locations C'];

/** Inline-editable numeric cell — commits on blur or Enter, reverts on invalid input. */
function NumberCell({
  value,
  onCommit,
  min = 0,
}: {
  value: number;
  onCommit: (n: number) => void;
  min?: number;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? String(value);
  return (
    <input
      type="number"
      className={cn(
        'w-24 rounded-md border border-transparent bg-transparent px-2 py-1 text-right text-sm font-semibold text-slate-700 transition',
        'hover:border-slate-300 hover:bg-white focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20',
      )}
      value={shown}
      min={min}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft === null) return;
        const n = Number(draft);
        if (Number.isFinite(n) && n >= min && n !== value) onCommit(n);
        setDraft(null);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        if (e.key === 'Escape') setDraft(null);
      }}
    />
  );
}

function AddBatchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addBatch, toast, batches } = useApp();
  const [itemName, setItemName] = useState('');
  const [grade, setGrade] = useState('');
  const [batchNo, setBatchNo] = useState('');
  const [quantity, setQuantity] = useState('0');
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [price, setPrice] = useState('0');

  async function save() {
    const name = itemName.trim();
    if (!name) {
      toast('Enter the fertilizer item name (e.g., Urea, DAP, NP).', 'error');
      return;
    }
    const qty = Number(quantity);
    const pr = Number(price);
    if (!Number.isFinite(qty) || qty < 0) {
      toast('Quantity must be zero or a positive number of bags.', 'error');
      return;
    }
    if (!Number.isFinite(pr) || pr < 0) {
      toast('Sale price must be zero or a positive amount.', 'error');
      return;
    }
    const batch: InventoryBatch = {
      id: uuid(),
      itemName: name,
      grade: grade.trim(),
      batchNo: batchNo.trim() || `B-${String(batches.length + 1).padStart(4, '0')}`,
      quantity: Math.round(qty),
      storageLocation: location,
      salePrice: pr,
      createdAt: new Date().toISOString(),
    };
    await addBatch(batch);
    toast(`${batch.itemName} ${batch.grade} — batch ${batch.batchNo} added to ${batch.storageLocation}.`);
    setItemName('');
    setGrade('');
    setBatchNo('');
    setQuantity('0');
    setPrice('0');
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add New Batch"
      subtitle="Register a fresh fertilizer arrival into warehouse stock"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void save()}>Save Batch to Inventory</Button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Field label="Item Name">
            <Input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g., Urea, DAP, NP, SOP, NPK" />
          </Field>
        </div>
        <Field label="Grade / Analysis">
          <Input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="e.g., 46% Nitrogen, 18-46-0" />
        </Field>
        <Field label="Batch No" hint="Leave blank to auto-generate">
          <Input value={batchNo} onChange={(e) => setBatchNo(e.target.value)} placeholder="e.g., B-2601" />
        </Field>
        <Field label="Quantity (Bags)">
          <Input type="number" min={0} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
        </Field>
        <Field label="Storage Location">
          <Select value={location} onChange={(e) => setLocation(e.target.value)}>
            {LOCATIONS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </Select>
        </Field>
        <div className="col-span-2">
          <Field label="Sale Price (per bag)">
            <Input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
          </Field>
        </div>
      </div>
    </Modal>
  );
}

export function InventoryPage() {
  const { batches, settings, updateBatch, deleteBatch, adjustAllPrices, toast, canImportSample, importSampleData } = useApp();
  const sym = currencySymbol(settings.currency);
  const [query, setQuery] = useState('');
  const [delta, setDelta] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InventoryBatch | null>(null);
  const [applying, setApplying] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return batches;
    return batches.filter(
      (b) =>
        b.itemName.toLowerCase().includes(q) ||
        b.grade.toLowerCase().includes(q) ||
        b.batchNo.toLowerCase().includes(q) ||
        b.storageLocation.toLowerCase().includes(q),
    );
  }, [batches, query]);

  const totals = useMemo(
    () => ({
      bags: batches.reduce((s, b) => s + b.quantity, 0),
      value: batches.reduce((s, b) => s + b.quantity * b.salePrice, 0),
      low: batches.filter((b) => b.quantity <= settings.lowStockThreshold).length,
    }),
    [batches, settings.lowStockThreshold],
  );

  async function applyAdjustment() {
    const n = Number(delta);
    if (delta.trim() === '' || !Number.isFinite(n) || n === 0) {
      toast('Enter a positive or negative amount to adjust (e.g., 250 or -100).', 'error');
      return;
    }
    setApplying(true);
    try {
      const count = await adjustAllPrices(n);
      toast(`Market rate adjustment applied: ${n > 0 ? '+' : ''}${fmtMoney(n, sym)} to ${count} batch${count === 1 ? '' : 'es'}.`);
      setDelta('');
    } finally {
      setApplying(false);
    }
  }

  async function commitQty(b: InventoryBatch, qty: number) {
    await updateBatch({ ...b, quantity: Math.max(0, Math.round(qty)) });
    toast(`${b.itemName} ${b.grade} — quantity updated to ${Math.max(0, Math.round(qty))} bags.`);
  }

  async function commitPrice(b: InventoryBatch, price: number) {
    await updateBatch({ ...b, salePrice: price });
    toast(`${b.itemName} ${b.grade} — sale price updated to ${fmtMoney(price, sym)}.`);
  }

  async function commitLocation(b: InventoryBatch, location: string) {
    await updateBatch({ ...b, storageLocation: location });
    toast(`${b.itemName} ${b.grade} — moved to ${location}.`);
  }

  return (
    <div>
      <PageHeader title="Fertilizer Inventory" subtitle="Batch & warehouse tracking with inline editing and live market-rate adjustments">
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add New Batch
        </Button>
      </PageHeader>

      {/* Quick global price adjustment bar */}
      <Card className="mb-4 border-brand-100 bg-brand-50/40">
        <div className="flex flex-wrap items-end gap-3 px-4 py-3">
          <div className="flex-1 min-w-52">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
              <TrendingUp className="h-3.5 w-3.5" /> Quick Global Price Adjustment
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Market rate changed? Enter the ± amount per bag and apply it to every batch at once — persisted instantly.
            </p>
          </div>
          <div className="w-40">
            <Input
              type="number"
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
              placeholder="± amount per bag"
            />
          </div>
          <Button onClick={() => void applyAdjustment()} disabled={applying}>
            {applying ? 'Applying…' : 'Apply to All'}
          </Button>
        </div>
      </Card>

      {/* Stats */}
      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card className="flex items-center gap-3 p-4">
          <span className="rounded-lg bg-brand-50 p-2 text-brand-600"><Package className="h-4 w-4" /></span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Batches</p>
            <p className="text-lg font-extrabold text-slate-900">{batches.length}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="rounded-lg bg-brand-50 p-2 text-brand-600"><Layers className="h-4 w-4" /></span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Bags</p>
            <p className="text-lg font-extrabold text-slate-900">{fmtNum(totals.bags)}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="rounded-lg bg-brand-50 p-2 text-brand-600"><TrendingUp className="h-4 w-4" /></span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Stock Value</p>
            <p className="text-lg font-extrabold text-slate-900">{fmtMoney(totals.value, sym)}</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 p-4">
          <span className="rounded-lg bg-amber-50 p-2 text-amber-600"><AlertTriangle className="h-4 w-4" /></span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Replenish Soon</p>
            <p className="text-lg font-extrabold text-amber-700">{totals.low}</p>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <h3 className="text-sm font-bold text-slate-800">Batch &amp; Warehouse Register</h3>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search item, grade, batch no. or location…"
            className="w-full sm:w-80"
          />
        </div>

        {canImportSample ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-100 bg-brand-50/50 px-5 py-3">
            <p className="text-xs text-brand-800">Register is empty — load the sample dataset or add your first batch.</p>
            <Button variant="secondary" size="sm" onClick={() => void importSampleData()}>
              Load Sample Dataset
            </Button>
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Package className="h-6 w-6" />}
            title={query ? 'No batches match your search' : 'No batches registered yet'}
            description={
              query
                ? 'Try another item name, grade, batch number or storage location.'
                : 'Add your first fertilizer batch to start tracking stock across warehouse locations.'
            }
            action={
              query ? (
                <Button variant="outline" size="sm" onClick={() => setQuery('')}>Clear Search</Button>
              ) : (
                <Button size="sm" onClick={() => setAddOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Add New Batch
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-2.5 font-bold">Item &amp; Grade</th>
                  <th className="px-3 py-2.5 font-bold">Batch No</th>
                  <th className="px-3 py-2.5 text-center font-bold">Quantity (Bags)</th>
                  <th className="px-3 py-2.5 font-bold">Storage Location</th>
                  <th className="px-3 py-2.5 text-center font-bold">Sale Price</th>
                  <th className="px-3 py-2.5 font-bold">Urgency</th>
                  <th className="px-5 py-2.5 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((b) => {
                  const low = b.quantity <= settings.lowStockThreshold;
                  return (
                    <tr key={b.id} className="transition hover:bg-slate-50/60">
                      <td className="px-5 py-2.5">
                        <span className="block font-bold text-slate-800">{b.itemName}</span>
                        <span className="block text-xs text-slate-500">{b.grade || '—'}</span>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-600">{b.batchNo}</td>
                      <td className="px-3 py-2.5 text-center">
                        <NumberCell value={b.quantity} onCommit={(n) => void commitQty(b, n)} />
                      </td>
                      <td className="px-3 py-2.5">
                        <Select
                          className="w-44 py-1 text-xs"
                          value={b.storageLocation}
                          onChange={(e) => void commitLocation(b, e.target.value)}
                        >
                          {LOCATIONS.map((l) => (
                            <option key={l} value={l}>{l}</option>
                          ))}
                        </Select>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-[11px] font-semibold text-slate-400">{sym}</span>
                          <NumberCell value={b.salePrice} onCommit={(n) => void commitPrice(b, n)} />
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        {low ? (
                          <Badge tone="amber"><AlertTriangle className="h-3 w-3" /> Replenish Soon</Badge>
                        ) : (
                          <Badge tone="emerald">Healthy</Badge>
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(b)}
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete batch ${b.batchNo}`}
                        >
                          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <AddBatchModal open={addOpen} onClose={() => setAddOpen(false)} />

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            void deleteBatch(deleteTarget.id);
            toast(`Batch ${deleteTarget.batchNo} removed from inventory.`);
          }
        }}
        title="Delete Batch"
        message={`Remove ${deleteTarget?.itemName ?? ''} ${deleteTarget?.grade ?? ''} (batch ${deleteTarget?.batchNo ?? ''}) from the register? This cannot be undone.`}
        confirmLabel="Delete Batch"
        danger
      />
    </div>
  );
}
