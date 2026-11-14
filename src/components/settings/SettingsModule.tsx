import React, { useState } from 'react';
import {
  Store,
  ShieldCheck,
  User,
  Save,
  CheckCircle,
  Database,
  Lock,
  Percent,
  MapPin,
  Phone,
  Coins,
  FileText,
  Clock,
  Printer,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';

interface SettingsModuleProps {
  currentUser?: any;
}

export const SettingsModule: React.FC<SettingsModuleProps> = ({ currentUser }) => {
  // Fertilizer Shop Profile state
  const [shopName, setShopName] = useState(
    () => localStorage.getItem('kationic_shop_name') || 'Kationic Fertilizer Agency'
  );
  const [ownerName, setOwnerName] = useState(
    () => localStorage.getItem('kationic_owner_name') || 'Haji Muhammad Aslam'
  );
  const [shopCity, setShopCity] = useState(
    () => localStorage.getItem('kationic_shop_city') || 'Faisalabad, Punjab'
  );
  const [shopPhone, setShopPhone] = useState(
    () => localStorage.getItem('kationic_shop_phone') || '+92 300 1234567'
  );

  // Operating Currency - fully editable with quick-select presets
  const [currencySymbol, setCurrencySymbol] = useState(
    () => localStorage.getItem('kationic_currency_symbol') || 'PKR (Rs)'
  );

  // SaaS Store Configuration state
  const [taxPercent, setTaxPercent] = useState<number>(
    () => Number(localStorage.getItem('kationic_tax_percent')) || 0
  );
  const [invoicePrefix, setInvoicePrefix] = useState(
    () => localStorage.getItem('kationic_invoice_prefix') || 'KAT'
  );
  const [receiptFooter, setReceiptFooter] = useState(
    () => localStorage.getItem('kationic_receipt_footer') || 'Thank you for choosing Kationic. Verified Official Counter Invoice.'
  );
  const [gracePeriodDays, setGracePeriodDays] = useState<number>(
    () => Number(localStorage.getItem('kationic_grace_period')) || 30
  );
  const [autoDownloadReceipt, setAutoDownloadReceipt] = useState<boolean>(
    () => localStorage.getItem('kationic_auto_download') !== 'false'
  );

  const [savedSuccess, setSavedSuccess] = useState(false);

  const userEmail = currentUser?.email || 'admin@kationic.pk';
  const userId = currentUser?.id || 'tenant-usr-demo-001';

  // Currency chips presets
  const currencyPresets = [
    { label: 'PKR (Rs)', value: 'PKR (Rs)' },
    { label: 'USD ($)', value: 'USD ($)' },
    { label: 'EUR (€)', value: 'EUR (€)' },
    { label: 'AED (د.إ)', value: 'AED (د.إ)' },
    { label: 'SAR (﷼)', value: 'SAR (﷼)' },
  ];

  // Grace period presets
  const gracePeriodPresets = [15, 30, 45, 60];

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('kationic_shop_name', shopName);
    localStorage.setItem('kationic_owner_name', ownerName);
    localStorage.setItem('kationic_shop_city', shopCity);
    localStorage.setItem('kationic_shop_phone', shopPhone);
    localStorage.setItem('kationic_currency_symbol', currencySymbol);
    localStorage.setItem('kationic_tax_percent', taxPercent.toString());
    localStorage.setItem('kationic_invoice_prefix', invoicePrefix.trim().toUpperCase());
    localStorage.setItem('kationic_receipt_footer', receiptFooter);
    localStorage.setItem('kationic_grace_period', gracePeriodDays.toString());
    localStorage.setItem('kationic_auto_download', autoDownloadReceipt.toString());

    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  const handleResetDefaults = () => {
    if (confirm('Reset all store settings to default Kationic configuration?')) {
      setShopName('Kationic Fertilizer Agency');
      setOwnerName('Haji Muhammad Aslam');
      setShopCity('Faisalabad, Punjab');
      setShopPhone('+92 300 1234567');
      setCurrencySymbol('PKR (Rs)');
      setTaxPercent(0);
      setInvoicePrefix('KAT');
      setReceiptFooter('Thank you for choosing Kationic. Verified Official Counter Invoice.');
      setGracePeriodDays(30);
      setAutoDownloadReceipt(true);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slateText-dark tracking-tight">
            Company Info & Store Settings
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure your fertilizer enterprise profile, operating currency, tax regime, and multi-tenant store policies
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-slate-600 hover:bg-gray-50 flex items-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 shadow-sm animate-in fade-in slide-in-from-top-1 duration-200">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Company Info & Store Settings saved successfully! All invoices, ledgers, and reports will reflect these updates.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Fertilizer Shop Profile & SaaS Store Settings (col-span-7) */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Fertilizer Shop Profile Card */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
              <Store className="w-5 h-5 text-forest-700" />
              <div>
                <h4 className="text-sm font-bold text-slate-800">Fertilizer Shop Profile</h4>
                <p className="text-[11px] text-slate-400">Official business information printed on counter slips and invoices</p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Agency / Business Name
                  </label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Kationic Fertilizer Agency"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-semibold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Owner / Licensee Name
                  </label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. Haji Muhammad Aslam"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-semibold text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>City / Warehouse Location</span>
                  </label>
                  <input
                    type="text"
                    value={shopCity}
                    onChange={(e) => setShopCity(e.target.value)}
                    placeholder="e.g. Faisalabad, Punjab"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>Contact Phone / WhatsApp</span>
                  </label>
                  <input
                    type="text"
                    value={shopPhone}
                    onChange={(e) => setShopPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono"
                  />
                </div>
              </div>

              {/* Editable Operating Currency with Quick Select Chips */}
              <div className="pt-2 border-t border-gray-50">
                <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 text-forest-700" />
                    <span>Operating Currency</span>
                  </span>
                  <span className="text-[10px] text-forest-800 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Active: {currencySymbol}
                  </span>
                </label>

                <div className="space-y-2">
                  <input
                    type="text"
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                    placeholder="e.g. PKR (Rs), USD ($), EUR (€)"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-bold text-slate-800 bg-white"
                  />

                  {/* Quick preset chips */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] text-slate-400 mr-1">Quick Select:</span>
                    {currencyPresets.map((preset) => {
                      const isSelected = currencySymbol === preset.value;
                      return (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => setCurrencySymbol(preset.value)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                            isSelected
                              ? 'bg-forest-800 text-white shadow-xs'
                              : 'bg-gray-100 text-slate-600 hover:bg-gray-200'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-[10px] text-slate-400 block">
                    Type any custom currency or click a preset. Used across POS receipts, Khata balances, and MIS reports.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. SaaS Store Configurations Card */}
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
              <FileText className="w-5 h-5 text-forest-700" />
              <div>
                <h4 className="text-sm font-bold text-slate-800">SaaS Store Configuration</h4>
                <p className="text-[11px] text-slate-400">POS checkout behaviors, tax regimes, and invoice numbering</p>
              </div>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Default GST / Tax Rate */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <Percent className="w-3.5 h-3.5 text-slate-400" />
                    <span>Default GST / Sales Tax (%)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-semibold"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">0% for simple non-taxed agricultural bills</span>
                </div>

                {/* Invoice Prefix */}
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Counter Invoice Prefix
                  </label>
                  <input
                    type="text"
                    value={invoicePrefix}
                    onChange={(e) => setInvoicePrefix(e.target.value.toUpperCase())}
                    placeholder="KAT"
                    maxLength={6}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono font-bold uppercase"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">E.g., {invoicePrefix || 'KAT'}-948123</span>
                </div>
              </div>

              {/* Receipt Footer Note */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Receipt & Invoice Footer Note
                </label>
                <textarea
                  rows={2}
                  value={receiptFooter}
                  onChange={(e) => setReceiptFooter(e.target.value)}
                  placeholder="Thank you for choosing Kationic. Verified Official Counter Invoice."
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 text-xs"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Printed at the bottom of digital PDF counter receipts</span>
              </div>

              {/* Default Credit Grace Period */}
              <div>
                <label className="block font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Default Credit Grace Period (Days)</span>
                  </span>
                  <span className="text-[10px] font-bold text-slate-600">{gracePeriodDays} Days</span>
                </label>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  {gracePeriodPresets.map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setGracePeriodDays(days)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                        gracePeriodDays === days
                          ? 'bg-forest-800 text-white shadow-xs'
                          : 'bg-gray-100 text-slate-700 hover:bg-gray-200'
                      }`}
                    >
                      {days} Days
                    </button>
                  ))}
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={gracePeriodDays}
                    onChange={(e) => setGracePeriodDays(Number(e.target.value))}
                    className="w-20 px-2 py-1 rounded-xl border border-gray-200 text-xs font-bold text-center"
                    placeholder="Custom"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Payment reminder overdue threshold for credit Khata ledgers
                </span>
              </div>

              {/* Auto Download Receipt Toggle */}
              <div className="pt-2 border-t border-gray-50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Printer className="w-4 h-4 text-forest-700" />
                  <div>
                    <span className="block font-semibold text-slate-800">Auto-Download Receipt on POS Checkout</span>
                    <span className="text-[10px] text-slate-400">Save official PDF receipt to user device immediately upon bill completion</span>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoDownloadReceipt}
                    onChange={(e) => setAutoDownloadReceipt(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-forest-800"></div>
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-forest-800 hover:bg-forest-900 active:scale-[0.98] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>Save Store Settings</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Tenant Security & User Card (col-span-5) */}
        <div className="lg:col-span-5 space-y-5">
          {/* User Account Card */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3">
            <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
              <User className="w-5 h-5 text-forest-700" />
              <div>
                <h4 className="text-sm font-bold text-slate-800">Operator Account</h4>
                <p className="text-[10px] text-slate-400">Authenticated store credentials</p>
              </div>
            </div>

            <div className="text-xs space-y-2.5">
              <div className="flex justify-between py-1 border-b border-gray-50">
                <span className="text-slate-500">Email:</span>
                <span className="font-bold text-slate-800">{userEmail}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-50">
                <span className="text-slate-500">Tenant Role:</span>
                <span className="font-bold text-forest-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  Shop Owner / Admin
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-50">
                <span className="text-slate-500">Tenant ID:</span>
                <span className="font-mono text-slate-500 text-[11px] bg-gray-50 px-2 py-0.5 rounded border border-gray-100">
                  {userId.slice(0, 18)}...
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Database Engine:</span>
                {isSupabaseConfigured ? (
                  <span className="text-emerald-700 font-bold flex items-center gap-1.5 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    Supabase Live Connected
                  </span>
                ) : (
                  <span className="text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    Local Sandbox Mode
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Strict Multi-Tenancy Architecture Guarantee */}
          <div className="bg-emerald-50/40 p-5 rounded-2xl border border-emerald-200 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-forest-800">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <h4 className="text-sm font-bold">Strict Multi-Tenancy Guarantee</h4>
                <p className="text-[10px] text-emerald-800/80">Kernel-level data isolation architecture</p>
              </div>
            </div>

            <div className="text-xs text-slate-600 space-y-2.5 leading-relaxed">
              <p>
                <strong>Row-Level Security (RLS)</strong> is strictly enforced at the Supabase PostgreSQL kernel.
                All inventory batches, invoices, and customer Khata ledgers are scoped to your authenticated <code className="bg-emerald-100/70 px-1.5 py-0.5 rounded text-emerald-950 font-mono text-[11px]">user_id</code>.
              </p>
              <div className="p-3 bg-white rounded-xl border border-emerald-200 flex items-start gap-2.5 text-[11px] text-forest-900 font-medium shadow-2xs">
                <Lock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span><strong>Zero Data Bleed:</strong> Different fertilizer agencies and shops cannot query, view, or mutate your batch inventory or customer ledger balances under any circumstances.</span>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
