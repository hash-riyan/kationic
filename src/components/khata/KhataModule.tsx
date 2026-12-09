import React, { useState } from 'react';
import {
  BookOpen,
  Search,
  Plus,
  DollarSign,
  ArrowDownLeft,
  CheckCircle,
  X,
  CreditCard,
  Phone,
  MapPin,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { CustomerItem } from '../../data/mockData';
import { formatDisplayId, recordCustomerPayment } from '../../lib/supabase';

interface KhataModuleProps {
  customers: CustomerItem[];
  onUpdateCustomers: (customers: CustomerItem[]) => void;
  userId?: string;
}

export const KhataModule: React.FC<KhataModuleProps> = ({
  customers,
  onUpdateCustomers,
  userId
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'All' | 'WithBalance' | 'Cleared'>('WithBalance');
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [amount, setAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<string>('Cash');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Filtered customer list
  const filteredCustomers = customers.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
                          c.phone.includes(search) ||
                          c.village.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (filter === 'WithBalance') return c.currentBalance > 0;
    if (filter === 'Cleared') return c.currentBalance === 0;
    return true;
  });

  // Calculate totals
  const totalOutstandingCredit = customers.reduce((sum, c) => sum + c.currentBalance, 0);
  const debtorCount = customers.filter(c => c.currentBalance > 0).length;

  const handleOpenSettleModal = (custId?: string) => {
    if (customers.length === 0) {
      alert('No customer accounts registered yet. Add a customer in the Customers tab first.');
      return;
    }
    if (custId) {
      setSelectedCustomerId(custId);
      const cust = customers.find(c => c.id === custId);
      if (cust) setAmount(cust.currentBalance);
    } else {
      setSelectedCustomerId(customers[0].id);
      setAmount(customers[0].currentBalance);
    }
    setIsSettleModalOpen(true);
  };

  const handleSettlePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomerId || amount <= 0) {
      alert('Please select a customer and enter a valid settlement amount.');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Commit settlement to Supabase database
      const res = await recordCustomerPayment(selectedCustomerId, amount, paymentMode, notes, userId);
      if (!res.success) {
        alert(`Failed to record payment settlement: ${res.error || 'Unknown error'}`);
        return;
      }

      // 2. Instantly update local customer state
      const updated = customers.map(c => {
        if (c.id === selectedCustomerId) {
          const newBal = Math.max(0, c.currentBalance - amount);
          return {
            ...c,
            currentBalance: newBal,
            lastPaymentDate: new Date().toISOString().split('T')[0]
          };
        }
        return c;
      });

      onUpdateCustomers(updated);
      setIsSettleModalOpen(false);
      setSuccessToast(`Payment of PKR ${amount.toLocaleString()} successfully received & settled!`);
      setTimeout(() => setSuccessToast(null), 3000);
      setAmount(0);
      setNotes('');
    } catch (err: any) {
      alert(`Failed to record payment settlement: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCustomerObj = customers.find(c => c.id === selectedCustomerId);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 space-y-5">
      {/* 1. KPI Summary Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              Total Market Credit
            </span>
            <span className="text-2xl font-extrabold text-amber-700 tracking-tight mt-1 block">
              PKR {totalOutstandingCredit.toLocaleString()}
            </span>
            <span className="text-xs text-slate-400 mt-1 block">Active receivables extended</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-100/70 text-amber-700 flex items-center justify-center">
            <BookOpen className="w-6 h-6 stroke-[2.2]" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              Credit Accounts
            </span>
            <span className="text-2xl font-extrabold text-slate-900 tracking-tight mt-1 block">
              {debtorCount} <span className="text-xs font-normal text-slate-400">with pending balance</span>
            </span>
            <span className="text-xs text-slate-400 mt-1 block">Out of {customers.length} total parties</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-forest-800 flex items-center justify-center">
            <CreditCard className="w-6 h-6 stroke-[2.2]" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              Quick Action
            </span>
            <button
              onClick={() => handleOpenSettleModal()}
              className="mt-2.5 px-4 py-2 bg-forest-800 hover:bg-forest-900 active:scale-[0.98] text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5"
            >
              <ArrowDownLeft className="w-4 h-4 text-emerald-300" />
              <span>Settle Payment</span>
            </button>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-forest-700 flex items-center justify-center">
            <DollarSign className="w-6 h-6 stroke-[2.2]" />
          </div>
        </div>
      </div>

      {successToast && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* 2. Main Customer Credit Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col overflow-hidden">
        {/* Header Controls */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-3 border-b border-gray-100">
          <div>
            <h3 className="text-base font-bold text-slateText-dark tracking-tight">
              Customer Credit Accounts & Outstanding Ledgers
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Party-wise outstanding credit balances & payment settlements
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
                placeholder="Search party or phone..."
                className="pl-9 pr-3 py-1.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 w-52 bg-gray-50/50"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex bg-gray-100/80 p-0.5 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setFilter('WithBalance')}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  filter === 'WithBalance' ? 'bg-white text-forest-800 shadow-2xs font-bold' : 'text-slate-500'
                }`}
              >
                With Balance
              </button>
              <button
                onClick={() => setFilter('All')}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  filter === 'All' ? 'bg-white text-forest-800 shadow-2xs font-bold' : 'text-slate-500'
                }`}
              >
                All Parties
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-gray-50/50">
                <th className="py-3 px-4 w-12 text-center">ID</th>
                <th className="py-3 px-4">Party / Customer</th>
                <th className="py-3 px-3">Village / Area</th>
                <th className="py-3 px-3">Contact</th>
                <th className="py-3 px-3 text-right">Credit Limit</th>
                <th className="py-3 px-4 text-right">Outstanding Credit</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-slate-700 font-medium">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400 text-xs">
                    No customers found matching current filters.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust, idx) => {
                  const displayId = formatDisplayId(cust.id, idx);
                  const isHighBalance = cust.currentBalance > (cust.creditLimit * 0.7);

                  return (
                    <tr key={cust.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 text-center font-mono text-slate-400 text-[11px]">
                        {displayId}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">
                        {cust.name}
                      </td>
                      <td className="py-3.5 px-3 text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{cust.village}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 font-mono">
                        +{cust.phone}
                      </td>
                      <td className="py-3.5 px-3 text-right text-slate-500">
                        PKR {cust.creditLimit.toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className={`font-bold px-2.5 py-1 rounded-lg text-xs ${
                          cust.currentBalance === 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : isHighBalance
                            ? 'bg-rose-50 text-rose-700 border border-rose-200/60'
                            : 'bg-amber-50 text-amber-800 border border-amber-200/60'
                        }`}>
                          PKR {cust.currentBalance.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleOpenSettleModal(cust.id)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-forest-800 hover:text-white text-forest-700 font-bold text-xs transition-colors border border-emerald-200/50"
                        >
                          Settle Payment
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 3. Settle Payment Modal */}
      {isSettleModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) setIsSettleModalOpen(false);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-gray-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-forest-800 flex items-center justify-center">
                  <ArrowDownLeft className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-slateText-dark">Settle Customer Payment</h4>
                  <p className="text-[11px] text-slate-400">Receive payment against outstanding credit ledger</p>
                </div>
              </div>
              <button
                onClick={() => setIsSettleModalOpen(false)}
                className="p-1 rounded-lg hover:bg-gray-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSettlePayment} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Customer Party</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => {
                    setSelectedCustomerId(e.target.value);
                    const cust = customers.find(c => c.id === e.target.value);
                    if (cust) setAmount(cust.currentBalance);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-medium"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} — Outstanding: PKR {c.currentBalance.toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>

              {selectedCustomerObj && (
                <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Current Balance:</span>
                    <span className="font-bold text-forest-900">
                      PKR {selectedCustomerObj.currentBalance.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Credit Limit:</span>
                    <span className="font-medium text-slate-700">
                      PKR {selectedCustomerObj.creditLimit.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-slate-700">Received Settlement Amount (PKR)</label>
                  {selectedCustomerObj && selectedCustomerObj.currentBalance > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmount(selectedCustomerObj.currentBalance)}
                      className="text-[10px] text-forest-700 font-bold hover:underline"
                    >
                      Clear Full Balance
                    </button>
                  )}
                </div>
                <input
                  type="number"
                  min="1"
                  required
                  value={amount || ''}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  placeholder="0"
                  className="w-full px-3 py-2.5 text-base font-extrabold text-forest-800 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Channel</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600"
                  >
                    <option value="Cash">Cash In-Hand</option>
                    <option value="Bank Transfer">Bank Transfer / Cheque</option>
                    <option value="JazzCash">JazzCash</option>
                    <option value="EasyPaisa">EasyPaisa</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Receipt / Ref Voucher</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Voucher #4021"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600"
                  >
                  </input>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsSettleModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-bold transition-all shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? 'Settling...' : 'Confirm Payment Settlement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
