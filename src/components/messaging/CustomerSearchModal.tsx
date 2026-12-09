import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  X,
  User,
  Phone,
  MapPin,
  Check,
  Users,
  AlertCircle,
  Filter
} from 'lucide-react';
import { CustomerItem } from '../../data/mockData';
import { formatDisplayId } from '../../lib/supabase';

interface CustomerSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  customers: CustomerItem[];
  selectedCustomerId: string;
  onSelectCustomer: (customer: CustomerItem) => void;
}

export const CustomerSearchModal: React.FC<CustomerSearchModalProps> = ({
  isOpen,
  onClose,
  customers = [],
  selectedCustomerId,
  onSelectCustomer
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'withCredit' | 'highBalance'>('all');

  // Reset search and filter every time the modal is opened so consecutive searches are fresh
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setFilterType('all');
    }
  }, [isOpen]);

  // Robust, safe live search filter that NEVER crashes or turns blank
  const filteredCustomers = useMemo(() => {
    if (!Array.isArray(customers)) return [];

    const q = (searchQuery || '').trim().toLowerCase();

    return customers.filter(c => {
      if (!c) return false;

      // Safely convert all properties to strings to avoid undefined/null/number crashes
      const name = String(c.name || '').toLowerCase();
      const phone = String(c.phone || '').toLowerCase();
      const village = String(c.village || '').toLowerCase();
      const id = String(c.id || '').toLowerCase();

      // 1. Text match across name, phone, village, and ID
      const matchesText = !q ||
        name.includes(q) ||
        phone.includes(q) ||
        village.includes(q) ||
        id.includes(q);

      if (!matchesText) return false;

      // 2. Filter tabs
      const balance = Number(c.currentBalance) || 0;
      if (filterType === 'withCredit') return balance > 0;
      if (filterType === 'highBalance') return balance >= 50000;
      return true;
    });
  }, [customers, searchQuery, filterType]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && filteredCustomers.length > 0) {
      onSelectCustomer(filteredCustomers[0]);
      onClose();
    }
    if (e.key === 'Escape') {
      onClose();
    }
  };

  const safeCustomerCount = Array.isArray(customers) ? customers.length : 0;
  const withCreditCount = Array.isArray(customers)
    ? customers.filter(c => (Number(c?.currentBalance) || 0) > 0).length
    : 0;

  return (
    <div
      className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full p-6 border border-gray-100 flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-forest-800 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slateText-dark">
                Search & Select Customer Recipient
              </h3>
              <p className="text-xs text-slate-400">
                Instantly filter across your customer directory by name, phone, or ID
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-gray-100 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Search Input Bar */}
        <div className="my-3 space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onKeyDown={handleKeyDown}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type customer name, phone number, village, or ID (Press Enter to pick)..."
              className="w-full pl-10 pr-12 py-2.5 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-forest-600/30 focus:border-forest-600 bg-gray-50/50 font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-semibold px-1"
              >
                Clear
              </button>
            )}
          </div>

          {/* Quick Filter Badges */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-3 py-1 rounded-lg transition-all ${
                filterType === 'all'
                  ? 'bg-forest-800 text-white font-bold'
                  : 'bg-gray-100 text-slate-600 hover:bg-gray-200'
              }`}
            >
              All Parties ({safeCustomerCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('withCredit')}
              className={`px-3 py-1 rounded-lg transition-all ${
                filterType === 'withCredit'
                  ? 'bg-amber-600 text-white font-bold'
                  : 'bg-gray-100 text-slate-600 hover:bg-gray-200'
              }`}
            >
              With Credit Balance ({withCreditCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('highBalance')}
              className={`px-3 py-1 rounded-lg transition-all ${
                filterType === 'highBalance'
                  ? 'bg-rose-700 text-white font-bold'
                  : 'bg-gray-100 text-slate-600 hover:bg-gray-200'
              }`}
            >
              High Balance (≥ PKR 50k)
            </button>
          </div>
        </div>

        {/* Results Counter */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 pb-2 px-1 shrink-0">
          <span>{filteredCustomers.length} parties matching search</span>
          <span className="text-[10px] text-forest-700 font-semibold">1-Click to Select</span>
        </div>

        {/* Scrollable Customer List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 divide-y divide-gray-50 min-h-[180px]">
          {filteredCustomers.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
              <AlertCircle className="w-8 h-8 text-slate-300" />
              <span>
                {searchQuery
                  ? `No customer records match "${searchQuery}".`
                  : 'No customers available in directory.'}
              </span>
            </div>
          ) : (
            filteredCustomers.map((cust, idx) => {
              if (!cust) return null;
              const isSelected = cust.id === selectedCustomerId;
              const balance = Number(cust.currentBalance) || 0;
              const hasCredit = balance > 0;
              const limit = Number(cust.creditLimit) || 0;
              const displayName = cust.name || 'Unnamed Customer';
              const nameInitial = displayName.slice(0, 1).toUpperCase();
              const phoneText = cust.phone ? `+${cust.phone}` : 'No phone';
              const villageText = cust.village || 'Local Area';

              return (
                <div
                  key={cust.id || `cust-idx-${idx}`}
                  onClick={() => {
                    onSelectCustomer(cust);
                    onClose();
                  }}
                  className={`pt-2 p-3 rounded-2xl flex items-center justify-between gap-3 cursor-pointer transition-all border ${
                    isSelected
                      ? 'bg-forest-50/90 border-forest-600 ring-1 ring-forest-600 shadow-2xs'
                      : 'hover:bg-slate-50 border-transparent hover:border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                        isSelected
                          ? 'bg-forest-800 text-white'
                          : 'bg-emerald-100 text-forest-800'
                      }`}
                    >
                      {nameInitial}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs truncate">
                          {displayName}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {formatDisplayId(cust.id, idx)}
                        </span>
                        {isSelected && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-forest-800 text-white">
                            Selected
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-0.5">
                        <span className="flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {phoneText}
                        </span>
                        <span className="flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {villageText}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span
                        className={`text-xs font-black font-mono block ${
                          hasCredit ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        PKR {balance.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        Limit: PKR {limit.toLocaleString()}
                      </span>
                    </div>

                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all ${
                        isSelected
                          ? 'bg-forest-800 border-forest-800 text-white'
                          : 'border-gray-300 text-transparent hover:border-forest-600'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span className="text-[11px] text-slate-400">
            Esc to Dismiss • Real-time customer directory search
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-slate-700 font-bold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
