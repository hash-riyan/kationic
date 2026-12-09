import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  Send,
  Phone,
  User,
  CheckCircle,
  Clock,
  Sparkles,
  ExternalLink,
  Copy,
  Search,
  MessageCircle,
  Smartphone,
  ShieldCheck,
  Zap,
  Info,
  Users
} from 'lucide-react';
import { CustomerItem } from '../../data/mockData';
import { CustomerSearchModal } from './CustomerSearchModal';

interface MessagingModuleProps {
  customers: CustomerItem[];
  preselectedCustomer?: CustomerItem | null;
}

export const MessagingModule: React.FC<MessagingModuleProps> = ({
  customers = [],
  preselectedCustomer
}) => {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(() => {
    if (preselectedCustomer?.id) return preselectedCustomer.id;
    if (Array.isArray(customers) && customers.length > 0) return customers[0].id;
    return '';
  });

  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [channelMode, setChannelMode] = useState<'whatsapp' | 'sms' | 'auto'>('auto');

  const [selectedTemplate, setSelectedTemplate] = useState<'credit_reminder' | 'invoice_receipt' | 'stock_arrival'>('credit_reminder');
  const [copied, setCopied] = useState(false);
  const [dispatchToast, setDispatchToast] = useState<string | null>(null);

  // Sync selectedCustomerId when preselectedCustomer prop updates
  useEffect(() => {
    if (preselectedCustomer?.id) {
      setSelectedCustomerId(preselectedCustomer.id);
    }
  }, [preselectedCustomer]);

  // Ensure selectedCustomerId points to a valid customer when customers list loads or changes
  useEffect(() => {
    if (Array.isArray(customers) && customers.length > 0) {
      const exists = customers.some(c => c.id === selectedCustomerId);
      if (!exists && !preselectedCustomer?.id) {
        setSelectedCustomerId(customers[0].id);
      }
    }
  }, [customers, selectedCustomerId, preselectedCustomer]);

  // Safely find current customer
  const currentCustomer = useMemo(() => {
    if (!Array.isArray(customers) || customers.length === 0) return null;
    return customers.find(c => c.id === selectedCustomerId) || customers[0] || null;
  }, [customers, selectedCustomerId]);

  // Professional English message templates
  const getMessageText = () => {
    if (!currentCustomer) return '';
    const name = currentCustomer.name || 'Valued Farmer';
    const balance = (Number(currentCustomer.currentBalance) || 0).toLocaleString();

    switch (selectedTemplate) {
      case 'credit_reminder':
        return `Dear ${name},\n\nThis is a polite reminder from Kationic Fertilizer Store. Your current outstanding credit balance is PKR ${balance}.\n\nKindly arrange payment settlement at your earliest convenience to maintain an active seasonal credit limit.\n\nThank you,\nKationic Fertilizer Counter`;

      case 'invoice_receipt':
        return `Dear ${name},\n\nYour digital invoice has been processed at Kationic Terminal. Remaining credit balance: PKR ${balance}.\n\nFor warehouse dispatch confirmation or queries, feel free to contact us.\n\nRegards,\nKationic Fertilizer POS`;

      case 'stock_arrival':
        return `Dear ${name},\n\nFresh certified stock of Sona Urea (46% Prilled) and Engro DAP has arrived at our warehouse. Available for immediate counter pickup.\n\nVisit Kationic Godown today.\n\nRegards,\nKationic Store`;

      default:
        return '';
    }
  };

  const messageText = getMessageText();

  // Smart protocol detection: WhatsApp vs Direct SMS Gateway
  const isWhatsAppSuitable = (phone: string) => {
    const clean = phone.replace(/[^0-9]/g, '');
    return clean.length >= 10;
  };

  const handleDispatch = () => {
    if (!currentCustomer?.phone) {
      alert('Selected customer has no phone number on record.');
      return;
    }

    const cleanPhone = String(currentCustomer.phone).replace(/[^0-9]/g, '');
    const encoded = encodeURIComponent(messageText);

    const shouldUseWhatsApp =
      channelMode === 'whatsapp' ||
      (channelMode === 'auto' && isWhatsAppSuitable(cleanPhone));

    if (shouldUseWhatsApp) {
      // Direct WhatsApp Gateway (Meta Free Direct wa.me protocol)
      const waUrl = `https://wa.me/${cleanPhone}?text=${encoded}`;
      window.open(waUrl, '_blank');
      setDispatchToast(`WhatsApp reminder dispatched to ${currentCustomer.name} (+${cleanPhone})!`);
    } else {
      // Cellular SMS Gateway fallback
      const smsUrl = `sms:${cleanPhone}?body=${encoded}`;
      window.location.href = smsUrl;
      setDispatchToast(`SMS Gateway triggered for ${currentCustomer.name}. No Meta API cost applied.`);
    }

    setTimeout(() => setDispatchToast(null), 3500);
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(messageText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const customerInitial = currentCustomer?.name ? currentCustomer.name.slice(0, 1).toUpperCase() : 'C';
  const customerBalance = Number(currentCustomer?.currentBalance) || 0;

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 space-y-5">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slateText-dark tracking-tight flex items-center gap-2">
            <span>Customer Communication & Reminder Hub</span>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-forest-800">
              Smart Multi-Protocol
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Scalable 1-click reminders via WhatsApp Web or Direct SMS with zero company API costs
          </p>
        </div>

        {/* Delivery Channel Protocol Selector */}
        <div className="flex items-center gap-2 bg-gray-100/80 p-1 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setChannelMode('auto')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              channelMode === 'auto' ? 'bg-white text-forest-800 shadow-2xs font-bold' : 'text-slate-600'
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            <span>Smart Auto-Select</span>
          </button>
          <button
            type="button"
            onClick={() => setChannelMode('whatsapp')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              channelMode === 'whatsapp' ? 'bg-white text-emerald-700 shadow-2xs font-bold' : 'text-slate-600'
            }`}
          >
            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
            <span>WhatsApp (wa.me)</span>
          </button>
          <button
            type="button"
            onClick={() => setChannelMode('sms')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              channelMode === 'sms' ? 'bg-white text-blue-700 shadow-2xs font-bold' : 'text-slate-600'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 text-blue-600" />
            <span>Cellular SMS</span>
          </button>
        </div>
      </div>

      {dispatchToast && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{dispatchToast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Template Selector & Customer Recipient Picker (col-span-5) */}
        <div className="lg:col-span-5 space-y-4">
          {/* 1. Customer Recipient Selector Card */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                Target Recipient
              </label>
              <button
                type="button"
                onClick={() => setIsSearchModalOpen(true)}
                className="text-xs font-bold text-forest-700 hover:text-forest-900 flex items-center gap-1.5 transition-colors px-2 py-1 rounded-lg hover:bg-forest-50"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search Recipients</span>
              </button>
            </div>

            {/* Selected Customer Active Card */}
            {currentCustomer ? (
              <div
                onClick={() => setIsSearchModalOpen(true)}
                className="p-3.5 bg-emerald-50/60 hover:bg-emerald-50/90 rounded-2xl border border-emerald-200/60 cursor-pointer transition-all flex items-center justify-between group shadow-2xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-forest-800 text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {customerInitial}
                  </div>
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 text-xs truncate block">
                      {currentCustomer.name}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono block">
                      +{currentCustomer.phone} • {currentCustomer.village || 'Local Area'}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-black font-mono text-amber-800 block">
                    PKR {customerBalance.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsSearchModalOpen(true);
                    }}
                    className="text-[11px] text-forest-700 font-bold group-hover:underline flex items-center gap-0.5 justify-end"
                  >
                    <span>Change Party →</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsSearchModalOpen(true)}
                className="w-full py-4 border-2 border-dashed border-gray-200 rounded-2xl text-xs font-bold text-slate-500 hover:border-forest-600 hover:text-forest-800 flex items-center justify-center gap-2 transition-colors"
              >
                <Search className="w-4 h-4" />
                <span>Click to Select Farmer from Directory</span>
              </button>
            )}
          </div>

          {/* 2. Choose Message Template */}
          <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-3">
            <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
              Pre-approved Templates
            </label>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setSelectedTemplate('credit_reminder')}
                className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                  selectedTemplate === 'credit_reminder'
                    ? 'border-forest-600 bg-forest-50/40 text-forest-900 font-bold shadow-2xs'
                    : 'border-gray-200 text-slate-600 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-bold">1. Credit Balance Reminder</span>
                  <span className="text-[10px] text-amber-700 font-semibold px-2 py-0.5 rounded-full bg-amber-50">
                    High Priority
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-normal">
                  Polite balance notification requesting timely seasonal settlement
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTemplate('invoice_receipt')}
                className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                  selectedTemplate === 'invoice_receipt'
                    ? 'border-forest-600 bg-forest-50/40 text-forest-900 font-bold shadow-2xs'
                    : 'border-gray-200 text-slate-600 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-bold">2. Digital Invoice Delivery</span>
                  <span className="text-[10px] text-emerald-700 font-semibold px-2 py-0.5 rounded-full bg-emerald-50">
                    Billing
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-normal">
                  Confirmation of counter bill, bags dispatched, and ledger entry
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedTemplate('stock_arrival')}
                className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                  selectedTemplate === 'stock_arrival'
                    ? 'border-forest-600 bg-forest-50/40 text-forest-900 font-bold shadow-2xs'
                    : 'border-gray-200 text-slate-600 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-bold">3. New Fertilizer Stock Arrival</span>
                  <span className="text-[10px] text-blue-700 font-semibold px-2 py-0.5 rounded-full bg-blue-50">
                    Marketing
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 font-normal">
                  Alerts farmers when fresh Urea or DAP trucks arrive at godown
                </p>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live Message Preview & 1-Click Dispatch (col-span-7) */}
        <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Live Message Preview
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-md bg-gray-100 text-slate-600 font-mono">
                  {messageText.length} characters
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyText}
                className="text-xs font-semibold text-slate-500 hover:text-forest-800 flex items-center gap-1 transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copied ? 'Copied!' : 'Copy Text'}</span>
              </button>
            </div>

            {/* Chat Bubble Rendering */}
            <div className="my-4 p-4 rounded-2xl bg-[#EFEAE2]/60 border border-[#D1D7DB] relative">
              <div className="bg-white p-4 rounded-xl shadow-xs max-w-lg space-y-2 text-xs text-slate-800 whitespace-pre-line leading-relaxed font-sans border-l-4 border-forest-700">
                {messageText || (
                  <span className="text-slate-400 italic">No recipient selected. Click 'Search Recipients' to choose a farmer.</span>
                )}
                <div className="text-right text-[10px] text-slate-400 pt-1">
                  {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • Verified Kationic Gateway
                </div>
              </div>
            </div>

            {/* Cost & Gateway Protocol Guarantee Box */}
            <div className="p-3 rounded-xl bg-sage-50/70 border border-emerald-200/50 flex items-start gap-2.5 text-xs">
              <Info className="w-4 h-4 text-forest-700 shrink-0 mt-0.5" />
              <div className="text-[11px] text-slate-600 leading-normal">
                <strong className="text-slate-800">Direct Gateway Protocol: </strong>
                Dispatches without paid cloud middleman fees. Uses official <span className="font-mono text-forest-800 font-bold">wa.me</span> protocol or direct cellular <span className="font-mono text-forest-800 font-bold">sms:</span> routing to minimize company operating costs.
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-gray-100 flex items-center gap-3">
            <button
              type="button"
              disabled={!currentCustomer}
              onClick={handleDispatch}
              className={`flex-1 py-3 px-4 rounded-xl font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-2 ${
                currentCustomer
                  ? 'bg-forest-800 hover:bg-forest-900 active:scale-[0.99] text-white cursor-pointer'
                  : 'bg-gray-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Send className="w-4 h-4 text-emerald-300" />
              <span>
                {currentCustomer
                  ? (channelMode === 'sms'
                      ? `Send via Cellular SMS (+${currentCustomer.phone || ''})`
                      : `Send via WhatsApp (+${currentCustomer.phone || ''})`)
                  : 'Select a Customer to Send Message'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Robust Customer Search Modal */}
      <CustomerSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        customers={customers}
        selectedCustomerId={selectedCustomerId}
        onSelectCustomer={(c) => {
          setSelectedCustomerId(c.id);
          setIsSearchModalOpen(false);
        }}
      />
    </div>
  );
};
