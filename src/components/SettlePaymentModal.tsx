import { useState } from 'react';
import { Banknote, Wallet } from 'lucide-react';
import { Button, Field, Input, Modal, Select } from '@/components/ui';
import { currencySymbol, fmtMoney, todayISO, uuid } from '@/lib/utils';
import { useApp } from '@/store/AppContext';
import type { Customer, PaymentMethod } from '@/lib/types';

/**
 * "Settle / Receive Payment" — records a partial or full payment against a
 * party's outstanding balance and updates the ledger in real time.
 */
export function SettlePaymentModal({
  open,
  onClose,
  customer,
  onSettled,
}: {
  open: boolean;
  onClose: () => void;
  customer: Customer | null;
  onSettled?: () => void;
}) {
  const { settlePayment, toast, settings } = useApp();
  const sym = currencySymbol(settings.currency);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Cash');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  if (!customer) return null;

  function close() {
    setAmount('');
    setMethod('Cash');
    setNote('');
    onClose();
  }

  async function save() {
    const amt = Number(amount);
    if (!customer) return;
    if (!Number.isFinite(amt) || amt <= 0) {
      toast('Enter a payment amount greater than zero.', 'error');
      return;
    }
    if (amt > customer.balance + 0.009) {
      toast(`Payment cannot exceed the outstanding balance of ${fmtMoney(customer.balance, sym)}.`, 'error');
      return;
    }
    setBusy(true);
    try {
      await settlePayment(
        {
          id: uuid(),
          customerId: customer.id,
          customerName: customer.fullName,
          amount: amt,
          method,
          note: note.trim(),
          date: todayISO(),
          createdAt: new Date().toISOString(),
        },
        customer.id,
        customer.balance - amt,
      );
      toast(`Payment of ${fmtMoney(amt, sym)} received from ${customer.fullName} — ledger updated.`);
      close();
      onSettled?.();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Failed to record the payment.', 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      title="Settle / Receive Payment"
      subtitle={`${customer.fullName} · outstanding ${fmtMoney(customer.balance, sym)}`}
      footer={
        <>
          <Button variant="outline" onClick={close}>Cancel</Button>
          <Button onClick={() => void save()} disabled={busy}>
            {busy ? 'Recording…' : 'Record Payment'}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <span className="rounded-lg bg-brand-50 p-2 text-brand-600"><Wallet className="h-4 w-4" /></span>
          <div>
            <p className="text-xs font-bold text-slate-700">Outstanding Balance</p>
            <p className="text-lg font-extrabold text-slate-900">{fmtMoney(customer.balance, sym)}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Payment Amount">
            <Input
              type="number"
              min={0}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g., 25000"
            />
          </Field>
          <Field label="Method">
            <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
              <option value="Cash">Cash</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Online">Online / Mobile Wallet</option>
            </Select>
          </Field>
        </div>
        <Field label="Note (optional)">
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g., Part settlement against DAP invoice" />
        </Field>
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => setAmount(String(customer.balance))}
        >
          <Banknote className="h-4 w-4" /> Fill Full Outstanding Amount
        </Button>
        <p className="text-center text-[11px] text-slate-400">
          Partial settlements are supported — the remaining balance stays on the party's Credit (Khata) ledger.
        </p>
      </div>
    </Modal>
  );
}
