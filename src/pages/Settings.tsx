import { useState } from 'react';
import {
  Building2,
  Copy,
  Database,
  Leaf,
  Save,
  ShieldCheck,
  Sparkles,
  Store,
  UserCog,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  PageHeader,
  Textarea,
} from '@/components/ui';
import { useApp } from '@/store/AppContext';
import { currencySymbol } from '@/lib/utils';

const CURRENCY_SUGGESTIONS = ['PKR (Rs)', 'USD ($)', 'AED (AED)', 'EUR (€)', 'GBP (£)', 'INR (₹)'];

export function SettingsPage() {
  const {
    settings,
    saveSettings,
    toast,
    session,
    supabaseConfigured,
    batches,
    customers,
    importSampleData,
    canImportSample,
    logout,
  } = useApp();

  const [businessName, setBusinessName] = useState(settings.businessName);
  const [city, setCity] = useState(settings.city);
  const [phone, setPhone] = useState(settings.phone);
  const [gstRate, setGstRate] = useState(String(settings.gstRate));
  const [currency, setCurrency] = useState(settings.currency);
  const [invoicePrefix, setInvoicePrefix] = useState(settings.invoicePrefix);
  const [lowStockThreshold, setLowStockThreshold] = useState(String(settings.lowStockThreshold));
  const [receiptFooter, setReceiptFooter] = useState(settings.receiptFooter);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function save() {
    const name = businessName.trim();
    if (!name) {
      toast('Agency / Business Name is required.', 'error');
      return;
    }
    const gst = Number(gstRate);
    if (!Number.isFinite(gst) || gst < 0 || gst > 100) {
      toast('Default GST / Tax Rate must be between 0 and 100.', 'error');
      return;
    }
    const threshold = Number(lowStockThreshold);
    if (!Number.isFinite(threshold) || threshold < 0) {
      toast('Low Stock Alert Threshold must be a non-negative number of bags.', 'error');
      return;
    }
    if (!currency.trim()) {
      toast('Operating Currency is required (e.g., PKR (Rs)).', 'error');
      return;
    }
    setBusy(true);
    try {
      await saveSettings({
        ...settings,
        businessName: name,
        city: city.trim(),
        phone: phone.trim(),
        gstRate: gst,
        currency: currency.trim(),
        invoicePrefix: invoicePrefix.trim() || 'KAT-',
        lowStockThreshold: Math.round(threshold),
        receiptFooter: receiptFooter.trim(),
      });
      toast('Profile & store changes saved — every module now uses the new settings.');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Failed to save settings.', 'error');
    } finally {
      setBusy(false);
    }
  }

  const sym = currencySymbol(currency);

  return (
    <div>
      <PageHeader title="Company Info & Store Settings" subtitle="Shop profile, SaaS preferences and operator account">
        <Button onClick={() => void save()} disabled={busy}>
          <Save className="h-4 w-4" /> {busy ? 'Saving…' : 'Save Profile & Store Changes'}
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Fertilizer Shop Profile */}
        <Card>
          <CardHeader
            title="Fertilizer Shop Profile"
            subtitle="Shown on receipts, reports and payment messages"
            action={<span className="rounded-lg bg-brand-50 p-2 text-brand-600"><Building2 className="h-4 w-4" /></span>}
          />
          <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <Field label="Agency / Business Name">
                <Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g., Kationic Agri Center" />
              </Field>
            </div>
            <Field label="City / Tehsil Location">
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g., Tehsil Kamalia" />
            </Field>
            <Field label="Contact Phone / WhatsApp">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="e.g., 0300-1234567" />
            </Field>
            <Field label="Default GST / Tax Rate (%)" hint="Applied automatically at POS checkout">
              <Input type="number" min={0} max={100} value={gstRate} onChange={(e) => setGstRate(e.target.value)} />
            </Field>
            <Field label="Operating Currency" hint={`Symbol used for money: ${sym}`}>
              <Input
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                placeholder="Type or pick a currency…"
                list="kationic-currencies"
              />
              <datalist id="kationic-currencies">
                {CURRENCY_SUGGESTIONS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </Field>
          </div>
        </Card>

        {/* SaaS Store Preferences */}
        <Card>
          <CardHeader
            title="SaaS Store Preferences"
            subtitle="Invoicing, alerting and receipt behavior"
            action={<span className="rounded-lg bg-brand-50 p-2 text-brand-600"><Store className="h-4 w-4" /></span>}
          />
          <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2">
            <Field label="Invoice Number Prefix" hint="e.g., KAT- produces KAT-1041">
              <Input value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value)} />
            </Field>
            <Field label="Low Stock Alert Threshold (Bags)" hint="Batches at or below this count show Replenish Soon">
              <Input type="number" min={0} value={lowStockThreshold} onChange={(e) => setLowStockThreshold(e.target.value)} />
            </Field>
            <div className="md:col-span-2">
              <Field label="Invoice / Receipt Footer Note">
                <Textarea rows={3} value={receiptFooter} onChange={(e) => setReceiptFooter(e.target.value)} placeholder="Thank-you note or terms printed on every receipt" />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Button className="w-full" onClick={() => void save()} disabled={busy}>
                <Save className="h-4 w-4" /> Save Profile &amp; Store Changes
              </Button>
            </div>
          </div>
        </Card>

        {/* Operator Account & Multi-Tenancy */}
        <Card className="xl:col-span-2">
          <CardHeader
            title="Operator Account & Multi-Tenancy"
            subtitle="Authenticated identity, tenant scope and data isolation"
            action={<span className="rounded-lg bg-brand-50 p-2 text-brand-600"><UserCog className="h-4 w-4" /></span>}
          />
          {session ? (
            <div className="grid grid-cols-1 gap-3 p-5 md:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Signed-in Operator</p>
                <p className="mt-1 truncate text-sm font-bold text-slate-800">{session.email}</p>
                <Badge tone="brand" className="mt-1.5">Shop Owner / Admin</Badge>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Tenant ID</p>
                <p className="mt-1 break-all font-mono text-[11px] text-slate-700">{session.userId}</p>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(session.userId);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1500);
                  }}
                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:underline"
                >
                  <Copy className="h-3 w-3" /> {copied ? 'Copied!' : 'Copy Tenant ID'}
                </button>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <Database className="h-3.5 w-3.5" /> Backend Status
                </p>
                <Badge tone={session.live ? 'emerald' : 'amber'} className="mt-1.5">
                  {session.live ? 'Supabase Live' : 'Local Demo Mode'}
                </Badge>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {supabaseConfigured
                    ? 'Cloud Postgres + Auth connected.'
                    : 'Add keys in .env.local to connect your Supabase project.'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5" /> Row-Level Security
                </p>
                <Badge tone={session.live ? 'emerald' : 'slate'} className="mt-1.5">
                  {session.live ? 'RLS Active' : 'Local (single device)'}
                </Badge>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {session.live
                    ? 'Every table row is scoped to your Tenant ID — stores cannot see each other’s data.'
                    : 'Data is stored locally in your browser only.'}
                </p>
              </div>

              <div className="md:col-span-2 xl:col-span-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="text-xs text-slate-500">
                  <p className="font-bold text-slate-700">Starter dataset</p>
                  <p>
                    {batches.length === 0 && customers.length === 0
                      ? 'Your tenant is empty — load the sample fertilizer store to explore every module.'
                      : `Currently ${batches.length} batches and ${customers.length} registered parties.`}
                  </p>
                </div>
                <div className="flex gap-2">
                  {canImportSample ? (
                    <Button variant="secondary" size="sm" onClick={() => void importSampleData()}>
                      <Sparkles className="h-3.5 w-3.5" /> Load Sample Dataset
                    </Button>
                  ) : null}
                  <Button variant="outline" size="sm" onClick={() => void logout()}>
                    Log Out of Kationic
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
        </Card>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[11px] text-slate-400 shadow-card">
        <Leaf className="h-3.5 w-3.5 text-brand-500" />
        Settings persist to Supabase (or local storage in demo mode) and take effect immediately across Inventory, POS, Credit (Khata) and Reports.
      </div>
    </div>
  );
}
