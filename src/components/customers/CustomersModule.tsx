import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Users,
  Search,
  Plus,
  X,
  CheckCircle,
  MessageCircle,
  Sliders,
  Save,
  AlertTriangle,
  Settings2,
  Edit2,
  MoreHorizontal,
  Trash2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { CustomerItem } from '../../data/mockData';
import {
  formatDisplayId,
  createSupabaseCustomer,
  updateSupabaseCustomer,
  deleteSupabaseCustomer
} from '../../lib/supabase';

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
  userId?: string;
  isLoading?: boolean;
  onRefresh?: () => void;
  onCustomerAdded: (newCustomer: CustomerItem) => void;
  onCustomerUpdated?: (updatedCustomer: CustomerItem) => void;
  onCustomerDeleted?: (customerId: string) => void;
  onOpenMessagingWithCustomer?: (customer: CustomerItem) => void;
}

export const CustomersModule: React.FC<CustomersModuleProps> = ({
  customers,
  userId,
  isLoading = false,
  onRefresh,
  onCustomerAdded,
  onCustomerUpdated,
  onCustomerDeleted,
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
  const [formError, setFormError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Edit Customer Modal State
  const [editingCustomer, setEditingCustomer] = useState<CustomerItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editVillage, setEditVillage] = useState('');
  const [editCreditLimit, setEditCreditLimit] = useState<number>(0);
  const [editBalance, setEditBalance] = useState<number>(0);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete Customer Confirmation Modal State
  const [deletingCustomer, setDeletingCustomer] = useState<CustomerItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Row 3-dots floating dropdown menu
  const [openMenuState, setOpenMenuState] = useState<{
    customer: CustomerItem;
    top: number;
    right: number;
  } | null>(null);
  const rowMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-customer-menu-trigger="true"]')) {
        return;
      }
      if (rowMenuRef.current && !rowMenuRef.current.contains(target)) {
        setOpenMenuState(null);
      }
    };
    const handleResize = () => setOpenMenuState(null);
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Sync default limit when policy updates
  useEffect(() => {
    setCreditLimit(policy.defaultCreditLimit);
  }, [policy.defaultCreditLimit]);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 3000);
  };

  const handleSavePolicy = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('kationic_credit_policy_rules', JSON.stringify(policy));
    setPolicySaveToast(true);
    setTimeout(() => setPolicySaveToast(false), 2500);
  };

  const q = search.trim().toLowerCase();
  const filtered = customers.filter(c => {
    if (!q) return true;
    const cName = (c.name || '').toLowerCase();
    const cPhone = (c.phone || '').toLowerCase();
    const cVillage = (c.village || '').toLowerCase();
    return cName.includes(q) || cPhone.includes(q) || cVillage.includes(q);
  });

  const handleOpenAddModal = () => {
    setName('');
    setPhone('923');
    setVillage('');
    setCreditLimit(policy.defaultCreditLimit);
    setOpeningBalance(0);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setFormError('Please fill out customer name and phone number.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    try {
      const cleanPhone = phone.replace(/[^0-9]/g, '') || phone.trim();
      const res = await createSupabaseCustomer({
        name: name.trim(),
        phone: cleanPhone,
        village: village.trim() || 'Local Area',
        credit_limit: Math.max(0, Number(creditLimit)),
        opening_balance: Math.max(0, Number(openingBalance)),
        user_id: userId
      });

      if (res.success) {
        const newCust: CustomerItem = {
          id: res.data?.id || `cust-${Date.now()}`,
          name: res.data?.name || name.trim(),
          phone: res.data?.phone || cleanPhone,
          village: res.data?.village || village.trim() || 'Local Area',
          creditLimit: Number(res.data?.credit_limit ?? creditLimit),
          currentBalance: Number(res.data?.current_balance ?? openingBalance),
          status: 'Active'
        };

        onCustomerAdded(newCust);
        setIsModalOpen(false);
        showToast(`Customer "${newCust.name}" successfully registered!`);

        setName('');
        setPhone('923');
        setVillage('');
        setCreditLimit(policy.defaultCreditLimit);
        setOpeningBalance(0);
      } else {
        setFormError(res.error || 'Failed to save customer to Supabase.');
      }
    } catch (err: any) {
      setFormError(err.message || 'Error creating customer.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEditModal = (cust: CustomerItem) => {
    setEditingCustomer(cust);
    setEditName(cust.name || '');
    setEditPhone(cust.phone || '');
    setEditVillage(cust.village || '');
    setEditCreditLimit(Number(cust.creditLimit) || 0);
    setEditBalance(Number(cust.currentBalance) || 0);
    setEditError(null);
  };

  const handleUpdateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    if (!editName.trim() || !editPhone.trim()) {
      setEditError('Please fill out customer name and phone number.');
      return;
    }

    setIsUpdating(true);
    setEditError(null);
    try {
      const cleanPhone = editPhone.replace(/[^0-9]/g, '') || editPhone.trim();
      const res = await updateSupabaseCustomer({
        id: editingCustomer.id,
        name: editName.trim(),
        phone: cleanPhone,
        village: editVillage.trim() || 'Local Area',
        credit_limit: Math.max(0, Number(editCreditLimit)),
        current_balance: Math.max(0, Number(editBalance)),
        user_id: userId
      });

      if (!res.success) {
        setEditError(res.error || 'Failed to update customer in Supabase.');
        return;
      }

      const updated: CustomerItem = {
        ...editingCustomer,
        name: res.data?.name || editName.trim(),
        phone: res.data?.phone || cleanPhone,
        village: res.data?.village || editVillage.trim() || 'Local Area',
        creditLimit: Number(res.data?.credit_limit ?? editCreditLimit),
        currentBalance: Number(res.data?.current_balance ?? editBalance)
      };

      if (onCustomerUpdated) onCustomerUpdated(updated);
      setEditingCustomer(null);
      showToast(`Customer "${updated.name}" updated in Supabase.`);
    } catch (err: any) {
      setEditError(err.message || 'Failed to update customer.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleConfirmDeleteCustomer = async () => {
    if (!deletingCustomer) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const res = await deleteSupabaseCustomer(deletingCustomer.id, userId);
      if (!res.success) {
        setDeleteError(res.error || 'Failed to delete customer from Supabase.');
        return;
      }

      if (onCustomerDeleted) onCustomerDeleted(deletingCustomer.id);
      showToast(`Customer "${deletingCustomer.name}" deleted.`);
      setDeletingCustomer(null);
    } catch (err: any) {
      setDeleteError(err.message || 'Failed to delete customer.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenRowMenu = (e: React.MouseEvent<HTMLButtonElement>, customer: CustomerItem) => {
    e.stopPropagation();
    if (openMenuState?.customer.id === customer.id) {
      setOpenMenuState(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuHeight = 88;
    const top =
      rect.bottom + 6 + menuHeight > window.innerHeight
        ? Math.max(12, rect.top - menuHeight - 6)
        : rect.bottom + 6;
    setOpenMenuState({
      customer,
      top,
      right: Math.max(12, window.innerWidth - rect.right)
    });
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

        <div className="flex flex-wrap items-center gap-3">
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

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              title="Refresh from Supabase"
              className="p-2 rounded-xl border border-gray-200 text-slate-600 hover:text-forest-700 hover:bg-gray-50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-forest-700' : ''}`} />
            </button>
          )}

          {/* Business Credit Settings Button */}
          <button
            type="button"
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
            type="button"
            onClick={handleOpenAddModal}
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
              type="button"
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
                <th className="py-3 px-3 text-right">Direct Messaging</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs text-slate-700 font-medium">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-400 text-xs">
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
                      <td className="py-3.5 px-3 text-right">
                        <button
                          type="button"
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
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(cust)}
                            title="Edit Customer"
                            className="p-1.5 rounded-lg hover:bg-emerald-50 text-slate-400 hover:text-forest-800 transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            data-customer-menu-trigger="true"
                            onClick={(e) => handleOpenRowMenu(e, cust)}
                            title="More Options"
                            className={`p-1.5 rounded-lg transition-colors ${
                              openMenuState?.customer.id === cust.id
                                ? 'bg-gray-200 text-slate-900'
                                : 'hover:bg-gray-200 text-slate-400 hover:text-slate-800'
                            }`}
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Floating 3-Dots Row Action Menu (Portal guarantees zero clipping) */}
      {openMenuState &&
        createPortal(
          <div
            ref={rowMenuRef}
            style={{ top: openMenuState.top, right: openMenuState.right }}
            className="fixed w-44 bg-white border border-gray-200 rounded-xl shadow-2xl py-1.5 z-[9999] text-xs animate-in fade-in zoom-in-95"
          >
            <button
              type="button"
              onClick={() => {
                const c = openMenuState.customer;
                setOpenMenuState(null);
                handleOpenEditModal(c);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-gray-50 text-slate-700 font-semibold flex items-center gap-2 transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5 text-forest-700" />
              <span>Edit Customer</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const c = openMenuState.customer;
                setOpenMenuState(null);
                setDeleteError(null);
                setDeletingCustomer(c);
              }}
              className="w-full text-left px-3.5 py-2 hover:bg-rose-50 text-rose-600 font-semibold flex items-center gap-2 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-500" />
              <span>Delete Customer</span>
            </button>
          </div>,
          document.body
        )}

      {/* Add Customer Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmitting) setIsModalOpen(false);
          }}
        >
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
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={isSubmitting}
                className="p-1 rounded-lg hover:bg-gray-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateCustomer} className="space-y-3.5 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer Name</label>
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
                <label className="block font-semibold text-slate-700 mb-1">Village / Tehsil</label>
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
                  <label className="block font-semibold text-slate-700 mb-1">Initial / Outstanding Balance (PKR)</label>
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
                  disabled={isSubmitting}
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

      {/* Edit Customer Modal */}
      {editingCustomer && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isUpdating) setEditingCustomer(null);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-gray-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-forest-800 flex items-center justify-center">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-slateText-dark">Edit Customer Account</h4>
                  <p className="text-[11px] text-slate-400">Updates customer record in Supabase</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                disabled={isUpdating}
                className="p-1 rounded-lg hover:bg-gray-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div className="mt-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateCustomer} className="space-y-3.5 mt-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Customer Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone Number (WhatsApp / Mobile)</label>
                <input
                  type="text"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Village / Tehsil</label>
                <input
                  type="text"
                  value={editVillage}
                  onChange={(e) => setEditVillage(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Credit Limit (PKR)</label>
                  <input
                    type="number"
                    min="0"
                    value={editCreditLimit}
                    onChange={(e) => setEditCreditLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Outstanding Balance (PKR)</label>
                  <input
                    type="number"
                    min="0"
                    value={editBalance}
                    onChange={(e) => setEditBalance(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600 font-mono font-bold text-amber-800"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  disabled={isUpdating}
                  className="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-5 py-2.5 rounded-xl bg-forest-800 hover:bg-forest-900 text-white font-bold flex items-center gap-1.5 transition-all shadow-sm disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isUpdating ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Customer Confirmation Modal */}
      {deletingCustomer && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeleting) setDeletingCustomer(null);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-gray-100 animate-in fade-in zoom-in-95">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h4 className="text-base font-bold text-slate-900">Delete Customer Account?</h4>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Are you sure you want to delete <strong className="text-slate-800">{deletingCustomer.name}</strong> ({deletingCustomer.village})? Current balance: <strong className="font-mono text-amber-800">PKR {deletingCustomer.currentBalance.toLocaleString()}</strong>. This cannot be undone.
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs leading-relaxed">
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 mt-5 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setDeletingCustomer(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-slate-600 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCustomer}
                disabled={isDeleting}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm disabled:opacity-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isDeleting ? 'Deleting...' : 'Delete Customer'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
