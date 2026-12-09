import { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Search,
  Send,
  Smartphone,
  UserRound,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui';
import { MemberSearchModal } from '@/components/MemberSearchModal';
import { useApp } from '@/store/AppContext';
import { cn, currencySymbol, fmtDateTime, fmtMoney, uuid, waPhone } from '@/lib/utils';
import type { Customer, MessageChannel, MessageLog } from '@/lib/types';

type TemplateKey = 'paymentDue' | 'receiptConf' | 'stockAlert';

const TEMPLATES: Array<{ key: TemplateKey; label: string; blurb: string }> = [
  { key: 'paymentDue', label: 'Payment Due Reminder', blurb: 'Outstanding balance call with shop name' },
  { key: 'receiptConf', label: 'Receipt Confirmation', blurb: 'Thank-you note for the latest invoice' },
  { key: 'stockAlert', label: 'Seasonal Fertilizer Stock Alert', blurb: 'Broadcast fresh arrivals to farmers' },
];

function buildTemplate(
  key: TemplateKey,
  customer: Customer | null,
  ctx: { shopName: string; city: string; phone: string; balance: string; lastInvoiceNo: string; lastTotal: string; sym: string; currencyLabel: string },
): string {
  const name = customer ? customer.fullName : 'Dear Customer';
  const shop = ctx.shopName || 'our store';
  switch (key) {
    case 'paymentDue':
      return `Dear ${name},\n\nThis is a friendly payment reminder from ${shop}. Your outstanding credit balance is ${ctx.balance}.\nKindly settle it at your earliest convenience. If you have already paid, please ignore this message.\n\n— ${shop}${ctx.city ? ', ' + ctx.city : ''}\n${ctx.phone}`;
    case 'receiptConf':
      return `Dear ${name},\n\nThank you for your purchase at ${shop}! Your invoice ${ctx.lastInvoiceNo} totaling ${ctx.lastTotal} has been recorded successfully.\nWe look forward to serving you again.\n\n— ${shop}${ctx.city ? ', ' + ctx.city : ''}\n${ctx.phone}`;
    case 'stockAlert':
      return `Dear ${name},\n\nSeasonal Stock Alert from ${shop}: fresh arrivals of Urea 46%, DAP, NPK and other fertilizer grades are now available at competitive rates.\nVisit the shop or call ${ctx.phone} to reserve your requirement before the peak sowing rush.\n\n— ${shop}${ctx.city ? ', ' + ctx.city : ''}`;
  }
}

function MessagingPreview({
  body,
  onChange,
  recipientLabel,
}: {
  body: string;
  onChange: (v: string) => void;
  recipientLabel: string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Message Preview — {recipientLabel}</span>
        <span className="text-[11px] text-slate-400">{body.length} chars</span>
      </div>
      <Textarea rows={8} value={body} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function MessagingPage() {
  const { route, customers, invoices, settings, messages, logMessage, toast } = useApp();
  const sym = currencySymbol(settings.currency);

  const preset = route.presetRecipientId ? customers.find((c) => c.id === route.presetRecipientId) ?? null : null;
  const [recipient, setRecipient] = useState<Customer | null>(preset);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [templateKey, setTemplateKey] = useState<TemplateKey>('paymentDue');
  const [body, setBody] = useState('');
  const [autoFill, setAutoFill] = useState(0);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [broadcastTemplate, setBroadcastTemplate] = useState<TemplateKey>('paymentDue');

  const lastInvoice = useMemo(() => {
    if (!recipient) return null;
    return invoices.filter((i) => i.customerId === recipient.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null;
  }, [invoices, recipient]);

  const ctx = useMemo(
    () => ({
      shopName: settings.businessName,
      city: settings.city,
      phone: settings.phone,
      balance: recipient ? fmtMoney(recipient.balance, sym) : fmtMoney(0, sym),
      lastInvoiceNo: lastInvoice?.invoiceNo ?? '—',
      lastTotal: lastInvoice ? fmtMoney(lastInvoice.total, sym) : fmtMoney(0, sym),
      sym,
      currencyLabel: settings.currency,
    }),
    [settings, recipient, lastInvoice, sym],
  );

  // (Re)build the template body whenever the template or recipient changes.
  useEffect(() => {
    setBody(buildTemplate(templateKey, recipient, ctx));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateKey, recipient?.id, autoFill]);

  async function send(channel: MessageChannel) {
    if (!recipient) {
      toast('Select a recipient first — use Search Member to pick a registered party.', 'error');
      return;
    }
    if (!body.trim()) {
      toast('Message body is empty — write the reminder text before sending.', 'error');
      return;
    }
    const phone = waPhone(recipient.phone);
    if (!phone) {
      toast(`${recipient.fullName} has no phone number on file — add one in the Customers module.`, 'error');
      return;
    }
    const log: MessageLog = {
      id: uuid(),
      customerId: recipient.id,
      customerName: recipient.fullName,
      templateKey,
      channel,
      body: body.trim(),
      sentAt: new Date().toISOString(),
    };
    await logMessage(log);
    const url =
      channel === 'WhatsApp'
        ? `https://wa.me/${phone}?text=${encodeURIComponent(body.trim())}`
        : `sms:${recipient.phone.replace(/[^\d+]/g, '')}?body=${encodeURIComponent(body.trim())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    toast(`${TEMPLATES.find((t) => t.key === templateKey)?.label} sent to ${recipient.fullName} via ${channel} — logged.`);
  }

  return (
    <div>
      <PageHeader title="Messaging Center" subtitle="Payment reminders, receipt confirmations and seasonal stock broadcasts">
        <Button variant="outline" onClick={() => setBroadcastOpen(true)}>
          <Megaphone className="h-4 w-4" /> Broadcast
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Composer */}
        <div className="space-y-4 xl:col-span-2">
          <Card className="p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-800">
              <Send className="h-4 w-4 text-brand-600" /> Message Composer
            </h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Field label="Template">
                <Select
                  value={templateKey}
                  onChange={(e) => {
                    setTemplateKey(e.target.value as TemplateKey);
                    setAutoFill((a) => a + 1);
                  }}
                >
                  {TEMPLATES.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="flex items-end">
                <p className="text-xs text-slate-500">
                  {TEMPLATES.find((t) => t.key === templateKey)?.blurb} — customer name, due balance and shop name are auto-filled.
                </p>
              </div>
            </div>

            {/* Recipient card */}
            <div className="mt-4">
              {recipient ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-200 bg-brand-50/50 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                      {recipient.fullName.split(/\s+/).slice(0, 2).map((p) => (p[0] ?? '').toUpperCase()).join('')}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{recipient.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {recipient.phone || 'No phone'} · Balance {fmtMoney(recipient.balance, sym)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
                      <Search className="h-3.5 w-3.5" /> Change Party
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setRecipient(null)}>
                      Clear
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="flex w-full items-center justify-between rounded-xl border-2 border-dashed border-slate-300 px-4 py-4 text-left transition hover:border-brand-400 hover:bg-brand-50/30"
                >
                  <span className="flex items-center gap-3">
                    <span className="rounded-lg bg-slate-100 p-2 text-slate-400"><UserRound className="h-5 w-5" /></span>
                    <span>
                      <span className="block text-sm font-bold text-slate-700">No recipient selected</span>
                      <span className="block text-xs text-slate-400">Search Member picks directly from your registered Customers table</span>
                    </span>
                  </span>
                  <Badge tone="brand">Search Member</Badge>
                </button>
              )}
            </div>

            <div className="mt-4">
              <MessagingPreview body={body} onChange={setBody} recipientLabel={recipient ? recipient.fullName : 'no recipient'} />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={() => void send('WhatsApp')} className="flex-1">
                <MessageCircle className="h-4 w-4" /> Send via WhatsApp
              </Button>
              <Button variant="outline" onClick={() => void send('SMS')} className="flex-1">
                <Smartphone className="h-4 w-4" /> SMS Fallback
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  void navigator.clipboard?.writeText(body);
                  toast('Message text copied to clipboard.', 'info');
                }}
              >
                <Copy className="h-4 w-4" /> Copy Text
              </Button>
            </div>
          </Card>

          {/* Message log */}
          <Card>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <MessageSquare className="h-4 w-4 text-brand-600" /> Message Log
              </h3>
              <Badge tone="slate">{messages.length} sent</Badge>
            </div>
            {messages.length === 0 ? (
              <EmptyState
                icon={<MessageSquare className="h-6 w-6" />}
                title="No messages logged yet"
                description="Every reminder or broadcast sent via WhatsApp or SMS is recorded here against the party."
              />
            ) : (
              <div className="max-h-80 divide-y divide-slate-50 overflow-y-auto">
                {messages.slice(0, 30).map((m) => (
                  <div key={m.id} className={cn('flex flex-wrap items-center gap-3 px-5 py-2.5', m.channel === 'WhatsApp' ? '' : 'bg-slate-50/40')}>
                    <span className={cn('rounded-lg p-2', m.channel === 'WhatsApp' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500')}>
                      {m.channel === 'WhatsApp' ? <MessageCircle className="h-4 w-4" /> : <Smartphone className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-800">
                        {m.customerName} — {TEMPLATES.find((t) => t.key === m.templateKey)?.label ?? m.templateKey}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">{m.body}</p>
                    </div>
                    <span className="text-[11px] text-slate-400">{fmtDateTime(m.sentAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right column: quick stats */}
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="mb-3 text-sm font-bold text-slate-800">Reminder Candidates</h3>
            <div className="space-y-2">
              {customers
                .filter((c) => c.balance > 0.009)
                .sort((a, b) => b.balance - a.balance)
                .slice(0, 6)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setRecipient(c);
                      setTemplateKey('paymentDue');
                      setAutoFill((a) => a + 1);
                    }}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-left transition hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-bold text-slate-700">{c.fullName}</span>
                      <span className="block text-[11px] text-slate-400">{c.village || c.phone || '—'}</span>
                    </span>
                    <span className="text-xs font-extrabold text-red-600">{fmtMoney(c.balance, sym)}</span>
                  </button>
                ))}
              {customers.filter((c) => c.balance > 0.009).length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">No outstanding balances — nothing to remind.</p>
              ) : null}
            </div>
          </Card>
        </div>
      </div>

      <MemberSearchModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Search Member — Payment Recipients"
        onSelect={(c) => {
          setRecipient(c);
          setAutoFill((a) => a + 1);
        }}
      />

      <BroadcastModal
        open={broadcastOpen}
        onClose={() => setBroadcastOpen(false)}
        templateKey={broadcastTemplate}
        setTemplateKey={setBroadcastTemplate}
      />
    </div>
  );
}

function BroadcastModal({
  open,
  onClose,
  templateKey,
  setTemplateKey,
}: {
  open: boolean;
  onClose: () => void;
  templateKey: TemplateKey;
  setTemplateKey: (k: TemplateKey) => void;
}) {
  const { customers, settings, logMessage } = useApp();
  const sym = currencySymbol(settings.currency);
  const [openedAt, setOpenedAt] = useState(0);

  useEffect(() => {
    if (open) setOpenedAt((n) => n + 1);
  }, [open]);

  const audience = useMemo(() => {
    const list =
      templateKey === 'paymentDue'
        ? customers.filter((c) => c.balance > 0.009).sort((a, b) => b.balance - a.balance)
        : customers.filter((c) => c.status !== 'Blocked');
    return list;
  }, [customers, templateKey]);

  async function launch(c: Customer, channel: MessageChannel) {
    const body = buildTemplate(templateKey, c, {
      shopName: settings.businessName,
      city: settings.city,
      phone: settings.phone,
      balance: fmtMoney(c.balance, sym),
      lastInvoiceNo: '—',
      lastTotal: fmtMoney(0, sym),
      sym,
      currencyLabel: settings.currency,
    });
    const log: MessageLog = {
      id: uuid(),
      customerId: c.id,
      customerName: c.fullName,
      templateKey,
      channel,
      body,
      sentAt: new Date().toISOString(),
    };
    await logMessage(log);
    const phone = waPhone(c.phone);
    const url =
      channel === 'WhatsApp'
        ? `https://wa.me/${phone}?text=${encodeURIComponent(body)}`
        : `sms:${c.phone.replace(/[^\d+]/g, '')}?body=${encodeURIComponent(body)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Broadcast Messages"
      subtitle="Personalized one-tap sends — each launch is logged in the Message Log"
      width="max-w-2xl"
      footer={<Button variant="outline" onClick={onClose}>Close</Button>}
    >
      <div className="space-y-3">
        <Field label="Broadcast Template">
          <Select value={templateKey} onChange={(e) => setTemplateKey(e.target.value as TemplateKey)}>
            <option value="paymentDue">Payment Due Reminder — all parties with outstanding balance</option>
            <option value="stockAlert">Seasonal Fertilizer Stock Alert — all active parties</option>
          </Select>
        </Field>
        <p className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700">
          {audience.length} recipient{audience.length === 1 ? '' : 's'} selected automatically by the template rule. Open WhatsApp or
          SMS for each — every send is logged against the party.
        </p>
        <div className="max-h-[320px] space-y-1.5 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/50 p-2">
          {audience.length === 0 ? (
            <p className="px-4 py-8 text-center text-xs text-slate-500">
              {templateKey === 'paymentDue'
                ? 'No parties with outstanding balances — nothing to remind.'
                : 'No active parties registered yet.'}
            </p>
          ) : (
            audience.map((c) => (
              <div key={`${c.id}-${openedAt}`} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-800">{c.fullName}</p>
                  <p className="text-[11px] text-slate-400">
                    {c.phone || 'No phone'} {templateKey === 'paymentDue' ? `· owes ${fmtMoney(c.balance, sym)}` : ''}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => void launch(c, 'WhatsApp')}>
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </Button>
                <Button variant="outline" size="sm" onClick={() => void launch(c, 'SMS')}>
                  <Smartphone className="h-3.5 w-3.5" /> SMS
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
