import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Phone,
  MapPin,
  X,
  CheckCircle,
  MessageCircle,
  ShieldCheck,
  CreditCard,
  Sliders,
  Save,
  Clock,
  AlertTriangle,
  Settings2
} from 'lucide-react';
import { CustomerItem } from '../../data/mockData';
import { formatDisplayId, createSupabaseCustomer } from '../../lib/supabase';

export interface CreditPolicySettings {
  defaultCreditLimit: number;
  overdueGracePeriodDays: number;
  riskThresholdPercent: number;
  hardStopOverLimit: boolean;
  seasonalMultiplier: number; // 1.0 to 2.0
}

const DEFAULT_POLICY: CreditPolicySettings = {
  defaultCreditLimit: 250000,
  overdueGracePeriodDays: 30,
  riskThresholdPercent: 75,
  hardStopOverLimit: false,
  seasonalMultiplier: 1.2
};

interface CustomersModuleProps {
  customers: CustomerItem[];
  onCustomerAdded: (newCustomer: CustomerItem) => void;
  onOpenMessagingWithCustomer?: (customer: CustomerItem) => void;
}

export const CustomersModule: React.FC<CustomersModuleProps> = ({
  customers,
  onCustomerAdded,
  onOpenMessagingWithCustomer
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Business Credit Policy State
  const [policy, setPolicy] = useState<CreditPolicySettings>(() => {
    try {
      const saved = localStorage.getItem('kationic_credit_policy_rules');
      return saved ? JSON.parse(saved) : DEFAULT_POLICY;
    } catch {
      return DEFAULT_POLICY;
    }
  });

  const [policySaveToast, setPolicySaveToast] = useState(false);

  // New Customer Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('923');
  const [village, setVillage] = useState('');
  const [creditLimit, setCreditLimit] = useState<number>(policy.defaultCreditLimit);
  const [openingBalance, setOpeningBalance] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Sync default limit when policy updates
  useEffect(() => {
    setCreditLimit(policy.defaultCreditLimit);
  }, [policy.defaultCreditLimit]);

  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('kationic_credit_policy_rules', JSON.stringify(policy));
    setPolicySaveToast(true);
    setTimeout(() => setPolicySaveToast(false), 2500);
  };

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.phone.includes(search) ||
    c.village.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone) {
      alert('Please fill out customer name and phone.');
      return;
    }

    setIsSubmitting(true);
    try {
      const cleanPhone = phone.replace(/[^0-9]/g, '');
      const res = await createSupabaseCustomer({
        name,
        phone: cleanPhone,
        village: village || 'Local Area',
        credit_limit: Number(creditLimit),
        opening_balance: Number(openingBalance)
      });

      if (res.success) {
        const newCust: CustomerItem = {
          id: res.data?.id || `cust-${Date.now()}`,
          name,
          phone: cleanPhone,
          village: village || 'Local Area',
          creditLimit: Number(creditLimit),
          currentBalance: Number(openingBalance),
          status: 'Active'
        };

        onCustomerAdded(newCust);
        setIsModalOpen(false);
        setSuccessToast(`Customer "${name}" successfully registered!`);
        setTimeout(() => setSuccessToast(null), 3000);

        // Reset form
        setName('');
        setPhone('923');
        setVillage('');
        setCreditLimit(policy.defaultCreditLimit);
        setOpeningBalance(0);
      } else {
        alert(`Failed to save customer: ${res.error}`);
      }
    } catch (err: any) {
      alert(`Error creating customer: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 space-y-5">
      {/* Header and Top Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-slateText-dark tracking-tight">
            Customer Directory (Parties)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage farmers, landlords, custom credit policies, and contact ledgers
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, village, phone..."
              className="pl-9 pr-3 py-1.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 w-64 bg-gray-50/50"
            />
          </div>

          {/* Business Credit Settings Button */}
          <button
            onClick={() => setIsSettingsOpen(!isSettingsOpen)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all border ${
              isSettingsOpen
                ? 'bg-forest-50 border-forest-600 text-forest-800'
                : 'bg-white border-gray-200 text-slate-700 hover:border-forest-600 hover:text-forest-800'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Credit Rules</span>
          </button>

          {/* Add Customer */}
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-forest-800 hover:bg-forest-900 text-white text-xs font-bold transition-all shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      {/* Business Policy Configuration Drawer */}
      {isSettingsOpen && (
        <div className="bg-white p-5 rounded-2xl border border-emerald-200/80 shadow-md animate-in fade-in space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-forest-800 flex items-center justify-center">
                <Settings2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">
                  Custom Credit Limits & Business Policy Rules
                </h4>
                <p className="text-[11px] text-slate-400">
                  Configure store credit caps, grace periods, and risk thresholds
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsSettingsOpen(false)}
              className="p-1 rounded-lg hover:bg-gray-100 text-slate-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSavePolicy} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Default Credit Cap (PKR)
              </label>
              <input
                type="number"
                min="0"
                step="10000"
                value={policy.defaultCreditLimit}
                onChange={(e) => setPolicy({ ...policy, defaultCreditLimit: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono font-bold"
              />
              <span className="text-[10px] text-slate-400">Assigned to newly registered farmers</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Overdue Grace Period
              </label>
              <select
                value={policy.overdueGracePeriodDays}
                onChange={(e) => setPolicy({ ...policy, overdueGracePeriodDays: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-medium"
              >
                <option value={15}>15 Days (Strict)</option>
                <option value={30}>30 Days (Standard Harvest Cycle)</option>
                <option value={45}>45 Days (Extended)</option>
                <option value={60}>60 Days (Season End)</option>
                <option value={90}>90 Days (Quarterly)</option>
              </select>
              <span className="text-[10px] text-slate-400">Grace period before payment reminder alert</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Risk Warning Threshold (%)
              </label>
              <input
                type="number"
                min="50"
                max="100"
                value={policy.riskThresholdPercent}
                onChange={(e) => setPolicy({ ...policy, riskThresholdPercent: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono font-bold"
              />
              <span className="text-[10px] text-slate-400">Warns cashier when credit used exceeds %</span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Seasonal Multiplier (Peak Crop)
              </label>
              <select
                value={policy.seasonalMultiplier}
                onChange={(e) => setPolicy({ ...policy, seasonalMultiplier: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-medium"
              >
                <option value={1.0}>1.0x (Standard Limits)</option>
                <option value={1.2}>1.2x (Wheat / Rabi Sowing)</option>
                <option value={1.5}>1.5x (Cotton & Rice / Kharif)</option>
              </select>
              <span className="text-[10px] text-slate-400">Auto-expands credit capacity during sowing</span>
            </div>

            <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between pt-2 border-t border-gray-100">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="hardStopCheck"
                  checked={policy.hardStopOverLimit}
                  onChange={(e) => setPolicy({ ...policy, hardStopOverLimit: e.target.checked })}
                  className="rounded text-forest-800 focus:ring-forest-600"
                />
                <label htmlFor="hardStopCheck" className="text-slate-700 font-medium cursor-pointer">
                  Strict Enforcement: Automatically block counter billing if farmer exceeds maximum credit limit
                </label>
              </div>

              <div className="flex items-center gap-2">
                {policySaveToast && (
                  <span className="text-emerald-700 font-bold text-xs flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Policy Rules Applied!
                  </span>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-bold flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Policy Rules</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {successToast && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-gray-50/50">
                <th className="py-3 px-4 w-12 text-center">ID</th>
                <th className="py-3 px-4">Customer Name</th>
                <th className="py-3 px-3">Phone Number</th>
                <th className="py-3 px-3">Village / Tehsil</th>
                <th className="py-3 px-3 text-right">Credit Limit</th>
                <th className="py-3 px-3 text-right">Outstanding Credit</th>
                <th className="py-3 px-3 text-center">Risk Status</th>
                <th className="py-3 px-4 text-right">Direct Messaging</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-slate-700 font-medium">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400 text-xs">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Users className="w-8 h-8 text-slate-300" />
                      <span className="font-semibold text-slate-600">
                        {search ? `No customer parties matching "${search}".` : 'No customer records registered yet.'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {search ? 'Try adjusting your search criteria.' : 'Click "Add Customer" to create your first party account.'}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((cust, idx) => {
                const displayId = formatDisplayId(cust.id, idx);
                const percentUsed = Math.round((cust.currentBalance / (cust.creditLimit || 1)) * 100);
                const isOverLimit = cust.currentBalance > cust.creditLimit;
                const isHighRisk = percentUsed >= policy.riskThresholdPercent;

                return (
                  <tr key={cust.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 text-center font-mono text-slate-400 text-[11px]">
                      {displayId}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      {cust.name}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 font-mono">
                      +{cust.phone}
                    </td>
                    <td className="py-3.5 px-3 text-slate-500">
                      {cust.village}
                    </td>
                    <td className="py-3.5 px-3 text-right text-slate-600 font-semibold font-mono">
                      PKR {cust.creditLimit.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <span className={`font-bold font-mono ${cust.currentBalance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                        PKR {cust.currentBalance.toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isOverLimit
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : isHighRisk
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}>
                        {isOverLimit ? 'Limit Exceeded' : isHighRisk ? `${percentUsed}% Utilized` : 'Good Standing'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => {
                          if (onOpenMessagingWithCustomer) onOpenMessagingWithCustomer(cust);
                        }}
                        title="Send Reminder via WhatsApp or SMS"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-forest-800 hover:text-white text-forest-700 text-xs font-semibold transition-colors border border-emerald-200/60"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Send Reminder</span>
                      </button>
                    </td>
                  </tr>
                );
              }))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Customer Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-gray-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-forest-800 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-slateText-dark">Register New Customer</h4>
                  <p className="text-[11px] text-slate-400">Creates party account in Supabase database</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomer} className="space-y-3.5 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer / Farmer Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Chaudhry Aslam"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number (WhatsApp / Mobile)</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="923001234567"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Village / Address</label>
                <input
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="e.g. Chak 24-RB, Tehsil Jaranwala"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Credit Limit (PKR)</label>
                  <input
                    type="number"
                    min="0"
                    value={creditLimit}
                    onChange={(e) => setCreditLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Opening Balance (PKR)</label>
                  <input
                    type="number"
                    min="0"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-bold transition-all shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'Registering...' : 'Save Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
