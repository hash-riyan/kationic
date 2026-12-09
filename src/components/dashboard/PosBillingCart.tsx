import React, { useState, useEffect } from 'react';
import {
  Search,
  ScanBarcode,
  X,
  FileText,
  ChevronDown,
  ChevronUp,
  Tag,
  Plus,
  Minus,
  CheckCircle,
  Printer,
  Download,
  Receipt,
  Layers
} from 'lucide-react';
import { CartItem } from '../../types';
import { generateInvoicePdf, InvoicePrintData } from '../../lib/invoicePdf';
import { createSupabaseInvoice } from '../../lib/supabase';

export interface PosBillingTab {
  id: string;
  title: string;
  customerName: string;
  items: CartItem[];
  cashHandover: string;
  isCashCredit: boolean;
  discountPercent: number;
}

interface PosBillingCartProps {
  items: CartItem[];
  onUpdateItems: (items: CartItem[]) => void;
  onCheckoutSuccess?: (invoiceNo: string, checkedOutItems: CartItem[]) => void;
  userId?: string;
}

export const PosBillingCart: React.FC<PosBillingCartProps> = ({
  items,
  onUpdateItems,
  onCheckoutSuccess,
  userId
}) => {
  // Multi-bill / Tab Counter Billing State
  const [tabs, setTabs] = useState<PosBillingTab[]>([
    {
      id: 'tab-1',
      title: 'Counter 01',
      customerName: 'Walk-in Customer',
      items: items,
      cashHandover: '0',
      isCashCredit: true,
      discountPercent: 0
    }
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('tab-1');

  // Active tab convenience pointers
  const currentTab = tabs.find(t => t.id === activeTabId) || tabs[0];
  const [cashHandover, setCashHandover] = useState<string>(currentTab.cashHandover);
  const [isCashCredit, setIsCashCredit] = useState<boolean>(currentTab.isCashCredit);
  const [isDiscountOpen, setIsDiscountOpen] = useState<boolean>(false);
  const [discountPercent, setDiscountPercent] = useState<number>(currentTab.discountPercent);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>(currentTab.customerName);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [lastInvoiceData, setLastInvoiceData] = useState<InvoicePrintData | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState<boolean>(false);
  const [downloadToast, setDownloadToast] = useState<string | null>(null);

  // Sync incoming `items` from Inventory quick-add into the active tab
  useEffect(() => {
    setTabs(prev =>
      prev.map(t => t.id === activeTabId ? { ...t, items } : t)
    );
  }, [items, activeTabId]);

  // When switching tabs, update local input fields and notify parent of new cart items
  const handleSwitchTab = (tabId: string) => {
    // 1. Save current active tab's ephemeral state before switching
    setTabs(prev =>
      prev.map(t =>
        t.id === activeTabId
          ? {
              ...t,
              customerName,
              cashHandover,
              isCashCredit,
              discountPercent,
              items
            }
          : t
      )
    );

    // 2. Load target tab state
    const target = tabs.find(t => t.id === tabId);
    if (target) {
      setActiveTabId(tabId);
      setCustomerName(target.customerName);
      setCashHandover(target.cashHandover);
      setIsCashCredit(target.isCashCredit);
      setDiscountPercent(target.discountPercent);
      onUpdateItems(target.items);
    }
  };

  // Add a new Tab
  const handleCreateNewTab = () => {
    const nextTabNum = tabs.length + 1;
    const newTabId = `tab-${Date.now()}`;
    const newTab: PosBillingTab = {
      id: newTabId,
      title: `Bill ${nextTabNum}`,
      customerName: `Customer #${nextTabNum}`,
      items: [],
      cashHandover: '0',
      isCashCredit: true,
      discountPercent: 0
    };

    // Persist current active tab state before switching to the newly created tab
    setTabs(prev => [
      ...prev.map(t =>
        t.id === activeTabId
          ? {
              ...t,
              customerName,
              cashHandover,
              isCashCredit,
              discountPercent,
              items
            }
          : t
      ),
      newTab
    ]);
    setActiveTabId(newTabId);
    setCustomerName(newTab.customerName);
    setCashHandover(newTab.cashHandover);
    setIsCashCredit(newTab.isCashCredit);
    setDiscountPercent(newTab.discountPercent);
    onUpdateItems([]);
  };

  // Close a tab
  const handleCloseTab = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    if (tabs.length === 1) {
      // Don't delete only tab, just clear it
      onUpdateItems([]);
      setCustomerName('Walk-in Customer');
      setCashHandover('0');
      return;
    }

    const remaining = tabs.filter(t => t.id !== tabId);
    setTabs(remaining);

    if (activeTabId === tabId) {
      const nextTab = remaining[0];
      setActiveTabId(nextTab.id);
      setCustomerName(nextTab.customerName);
      setCashHandover(nextTab.cashHandover);
      setIsCashCredit(nextTab.isCashCredit);
      setDiscountPercent(nextTab.discountPercent);
      onUpdateItems(nextTab.items);
    }
  };

  // Subtotal, Discount & Total calculations for active tab
  const subtotal = items.reduce((sum, item) => sum + (item.bags * item.unitPrice), 0);
  const discountAmount = (subtotal * discountPercent) / 100;
  const total = Math.max(0, subtotal - discountAmount);
  const handedCashNumber = parseFloat(cashHandover) || 0;
  const changeDue = Math.max(0, handedCashNumber - total);

  const removeItem = (id: string) => {
    onUpdateItems(items.filter(item => item.id !== id));
  };

  const updateBags = (id: string, delta: number) => {
    onUpdateItems(items.map(item => {
      if (item.id === id) {
        const newBags = Math.max(1, item.bags + delta);
        return { ...item, bags: newBags };
      }
      return item;
    }));
  };

  // Build current invoice payload
  const buildInvoiceData = (mode: 'Cash' | 'Credit' | 'Split', invoiceNo?: string): InvoicePrintData => {
    const prefix = localStorage.getItem('kationic_invoice_prefix') || 'KAT';
    return {
      invoiceNo: invoiceNo || `${prefix}-${Date.now().toString().slice(-6)}`,
      customerName: customerName || 'Walk-in Customer',
      terminal: 'Terminal 01',
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      items: items.map(i => ({
        name: i.name,
        batchNo: i.batchNo || 'FEFO-AUTO',
        bags: i.bags,
        unitPrice: i.unitPrice,
        lineTotal: i.bags * i.unitPrice,
      })),
      subtotal,
      discount: discountAmount,
      total,
      paidCash: mode === 'Credit' ? 0 : (handedCashNumber > 0 ? Math.min(total, handedCashNumber) : total),
      creditAmount: mode === 'Credit' ? total : 0,
      paymentMode: mode,
    };
  };

  // Handle Checkout (Receive Cash or Bill to Credit)
  const handleCheckout = async (mode: 'Cash' | 'Credit') => {
    if (items.length === 0) {
      alert('Cart is empty. Please add items to checkout.');
      return;
    }

    setIsProcessing(true);
    try {
      const invData = buildInvoiceData(mode);

      // Save to Supabase (and trigger automated stock deduction)
      const res = await createSupabaseInvoice({
        customer_name: customerName,
        terminal: 'Terminal 01',
        subtotal,
        discount_percent: discountPercent,
        discount_amount: discountAmount,
        total_amount: total,
        paid_cash: mode === 'Cash' ? total : 0,
        credit_amount: mode === 'Credit' ? total : 0,
        payment_status: mode === 'Cash' ? 'paid' : 'credit',
        user_id: userId,
        items: items.map(i => ({
          batch_id: i.batchId || '',
          product_id: i.productId || '',
          product_name: i.name,
          batch_no: i.batchNo || 'FEFO-2026',
          quantity_bags: i.bags,
          rate_per_bag: i.unitPrice,
          line_total: i.bags * i.unitPrice,
        }))
      });

      const finalInvoiceData = { ...invData, invoiceNo: res.invoice_no };
      setLastInvoiceData(finalInvoiceData);
      setShowInvoiceModal(true);

      const completedItems = [...items];

      // Auto download PDF receipt on successful checkout (if enabled in settings)
      const autoDownload = localStorage.getItem('kationic_auto_download') !== 'false';
      if (autoDownload) {
        const doc = generateInvoicePdf(finalInvoiceData);
        doc.save(`Kationic_Invoice_${finalInvoiceData.invoiceNo}.pdf`);
      }

      // Reset active tab cart
      onUpdateItems([]);
      setCashHandover('0');

      if (onCheckoutSuccess) {
        onCheckoutSuccess(res.invoice_no, completedItems);
      }
    } catch (err: any) {
      console.error(err);
      alert(`Checkout failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  // Digital Invoice PDF Action: Immediately generates and downloads professional PDF receipt
  const handleDigitalInvoiceAction = () => {
    if (items.length === 0 && !lastInvoiceData) {
      alert('Cart is empty. Please add products to generate an invoice.');
      return;
    }
    const dataToPrint = lastInvoiceData || buildInvoiceData(isCashCredit ? 'Credit' : 'Cash');
    setLastInvoiceData(dataToPrint);

    // 1. Generate & trigger PDF download
    const doc = generateInvoicePdf(dataToPrint);
    doc.save(`Kationic_Invoice_${dataToPrint.invoiceNo}.pdf`);

    // 2. Show toast & open preview modal
    setDownloadToast(`Invoice ${dataToPrint.invoiceNo} PDF downloaded!`);
    setTimeout(() => setDownloadToast(null), 3000);
    setShowInvoiceModal(true);
  };

  const handleDownloadPdf = () => {
    if (!lastInvoiceData) return;
    const doc = generateInvoicePdf(lastInvoiceData);
    doc.save(`Kationic_Invoice_${lastInvoiceData.invoiceNo}.pdf`);
  };

  const handleBrowserPrint = () => {
    window.print();
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full overflow-hidden">
        {/* ========================================================
            1. MULTI-BILL / TAB BAR
            ======================================================== */}
        <div className="px-3 pt-3 pb-2 border-b border-gray-100 bg-gray-50/60">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-xs font-bold text-slateText-dark flex items-center gap-1.5 uppercase tracking-wider">
              <span>POS Billing (Terminal 01)</span>
            </h3>

            <button
              onClick={handleCreateNewTab}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-forest-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-lg border border-emerald-200/50 transition-colors shadow-2xs"
            >
              <Plus className="w-3 h-3 text-forest-700" />
              <span>+ New Bill Tab</span>
            </button>
          </div>

          {/* Interactive Multi-Bill Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {tabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              const tabBags = (tab.id === activeTabId ? items : tab.items).reduce((s, i) => s + i.bags, 0);

              return (
                <div
                  key={tab.id}
                  onClick={() => handleSwitchTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all shrink-0 ${
                    isActive
                      ? 'bg-forest-800 text-white shadow-2xs ring-1 ring-forest-800'
                      : 'bg-white border border-gray-200 text-slate-600 hover:bg-gray-100 hover:text-slate-900'
                  }`}
                >
                  <span className="truncate max-w-[90px]">{tab.customerName || tab.title}</span>
                  {tabBags > 0 && (
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                      isActive ? 'bg-emerald-400 text-forest-950 font-black' : 'bg-gray-100 text-slate-700'
                    }`}>
                      {tabBags}
                    </span>
                  )}
                  {tabs.length > 1 && (
                    <button
                      onClick={(e) => handleCloseTab(e, tab.id)}
                      className={`p-0.5 rounded hover:bg-black/10 transition-colors ${
                        isActive ? 'text-white/80 hover:text-white' : 'text-slate-400 hover:text-rose-600'
                      }`}
                      title="Close tab"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Download Success Banner */}
        {downloadToast && (
          <div className="mx-3 mt-2 p-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center justify-between animate-in fade-in">
            <span className="flex items-center gap-1.5">
              <CheckCircle className="w-4 h-4 text-emerald-600" />
              {downloadToast}
            </span>
          </div>
        )}

        {/* ========================================================
            2. CART BODY
            ======================================================== */}
        <div className="p-4 flex-1 flex flex-col justify-between overflow-y-auto space-y-3.5">
          {/* Customer Selection Quick Field */}
          <div className="flex items-center justify-between text-xs pb-1 border-b border-gray-100">
            <span className="text-slate-500 font-medium">Customer:</span>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="text-right font-semibold text-slate-800 border-b border-dashed border-gray-300 focus:outline-none focus:border-forest-600 bg-transparent px-1"
              placeholder="Walk-in Customer"
            />
          </div>

          {/* Quick Search & Barcode Lookup */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search or scan barcode..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-forest-600/30 focus:border-forest-600 transition-all bg-gray-50/50"
              />
            </div>

            {/* Barcode Scanner Button */}
            <button
              onClick={() => alert('Barcode camera scanner ready for EAN-13 & Code128 bags.')}
              title="Scan Barcode (EAN-13 / Code128)"
              className="flex flex-col items-center justify-center px-2.5 py-1 rounded-xl border border-gray-200 hover:border-forest-600 hover:bg-forest-50/50 text-slate-600 hover:text-forest-800 transition-colors"
            >
              <ScanBarcode className="w-4 h-4 text-slate-700" />
              <span className="text-[9px] font-semibold tracking-tight text-slate-500">Barcode</span>
            </button>
          </div>

          {/* 3. Cart Items List */}
          <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1">
            {items.length === 0 ? (
              <div className="py-7 text-center text-xs text-slate-400 bg-gray-50/40 rounded-xl border border-dashed border-gray-200">
                Cart is empty. Click the cart icon on any batch to add.
              </div>
            ) : (
              items.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="flex items-center justify-between p-2 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-gray-50 transition-colors group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-9 rounded-lg ${item.imageBg} flex flex-col items-center justify-center p-1 border border-black/5 shrink-0`}>
                      <span className="text-[7px] font-bold text-slate-700">BAG</span>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-slate-800 leading-snug">
                        {item.name}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-slate-500 font-medium">
                          {item.bags} bags
                        </span>
                        <span className="text-[10px] text-slate-400">
                          @ Rs {item.unitPrice.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Quantity controls */}
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateBags(item.id, -1)}
                        className="w-5 h-5 rounded bg-white border border-gray-200 flex items-center justify-center text-slate-600 hover:bg-gray-100"
                      >
                        <Minus className="w-2.5 h-2.5" />
                      </button>
                      <span className="text-xs font-semibold px-1 min-w-[16px] text-center">
                        {item.bags}
                      </span>
                      <button
                        onClick={() => updateBags(item.id, 1)}
                        className="w-5 h-5 rounded bg-white border border-gray-200 flex items-center justify-center text-slate-600 hover:bg-gray-100"
                      >
                        <Plus className="w-2.5 h-2.5" />
                      </button>
                    </div>

                    {item.hasTag && (
                      <div className="w-4.5 h-4.5 rounded-full bg-amber-500 text-white flex items-center justify-center">
                        <Tag className="w-2.5 h-2.5 fill-white" />
                      </div>
                    )}

                    <button
                      onClick={() => removeItem(item.id)}
                      className="w-5 h-5 rounded-md hover:bg-rose-50 text-slate-400 hover:text-rose-500 flex items-center justify-center transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* 4. Cash Hand-over Input & Change Calculation */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center rounded-xl border border-gray-200 px-3 py-1.5 bg-white">
                <input
                  type="number"
                  value={cashHandover}
                  onChange={(e) => setCashHandover(e.target.value)}
                  className="w-full text-xs font-bold text-slate-800 focus:outline-none"
                  placeholder="0"
                />
                <span className="text-[11px] font-semibold text-slate-400 ml-1">PKR</span>
              </div>

              <button
                onClick={() => setCashHandover(total.toString())}
                className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-slate-700 text-xs font-semibold transition-colors shrink-0"
              >
                Exact Cash
              </button>
            </div>
            {changeDue > 0 && (
              <div className="text-right text-[11px] text-emerald-600 font-semibold px-1">
                Change to Return: PKR {changeDue.toLocaleString()}
              </div>
            )}
          </div>

          {/* 5. Handle Cash / Credit Sales Switch */}
          <div className="flex items-center justify-between py-1 px-1">
            <span className="text-xs font-semibold text-slate-700">
              Handle Cash / Credit Sales
            </span>
            <button
              onClick={() => setIsCashCredit(!isCashCredit)}
              className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ease-in-out ${
                isCashCredit ? 'bg-forest-600' : 'bg-gray-300'
              }`}
            >
              <div
                className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                  isCashCredit ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* 6. Discount & Coupons Collapsible */}
          <div className="border-t border-gray-100 pt-2">
            <button
              onClick={() => setIsDiscountOpen(!isDiscountOpen)}
              className="w-full flex items-center justify-between text-xs font-semibold text-slate-600 hover:text-slate-800 py-0.5"
            >
              <span>Discount & Coupons</span>
              {isDiscountOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>

            {isDiscountOpen && (
              <div className="mt-2 p-2 rounded-xl bg-gray-50 border border-gray-100 flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="100"
                  placeholder="Discount %"
                  value={discountPercent || ''}
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                  className="w-24 px-2 py-1 text-xs rounded-lg border border-gray-200 focus:outline-none focus:ring-1 focus:ring-forest-600"
                />
                <span className="text-[11px] text-slate-500">
                  Less: PKR {discountAmount.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          {/* 7. Total & Digital Invoice Button */}
          <div className="border-t border-gray-100 pt-2.5 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-semibold text-slate-400 block uppercase tracking-wider">
                Total Amount
              </span>
              <span className="text-base font-extrabold text-slate-900 tracking-tight">
                Total: PKR {total.toLocaleString()}
              </span>
            </div>

            {/* "Digital Invoice" Button: Generates & Downloads PDF Receipt */}
            <button
              onClick={handleDigitalInvoiceAction}
              title="Generate & Download Digital Invoice PDF"
              className="flex items-center gap-1.5 text-xs font-bold text-forest-800 hover:text-white hover:bg-forest-800 transition-all bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-300/60 shadow-2xs active:scale-[0.98]"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Digital Invoice</span>
            </button>
          </div>

          {/* 8. Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={() => handleCheckout('Cash')}
              disabled={isProcessing || items.length === 0}
              className="w-full py-2.5 px-2 rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-[0.98] disabled:opacity-50 text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
            >
              {isProcessing ? 'Processing...' : 'Receive Cash'}
            </button>

            <button
              onClick={() => handleCheckout('Credit')}
              disabled={isProcessing || items.length === 0}
              className="w-full py-2.5 px-2 rounded-xl bg-forest-800 hover:bg-forest-900 active:scale-[0.98] disabled:opacity-50 text-white text-xs font-bold transition-all shadow-sm flex items-center justify-center gap-1.5"
            >
              {isProcessing ? 'Processing...' : 'Bill to Credit'}
            </button>
          </div>
        </div>
      </div>

      {/* Invoice Modal for Preview & Printing */}
      {showInvoiceModal && lastInvoiceData && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowInvoiceModal(false);
          }}
        >
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 border border-gray-100 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
                <h4 className="text-base font-bold text-slate-800">
                  Digital Invoice Created & Downloaded
                </h4>
              </div>
              <button
                onClick={() => setShowInvoiceModal(false)}
                className="p-1 rounded-lg hover:bg-gray-100 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="my-4 p-4 bg-gray-50 rounded-2xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice No:</span>
                <span className="font-mono font-bold text-slate-800">{lastInvoiceData.invoiceNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <span className="font-semibold text-slate-800">{lastInvoiceData.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Mode:</span>
                <span className="font-semibold text-forest-700">{lastInvoiceData.paymentMode}</span>
              </div>
              <div className="flex justify-between border-t border-gray-200 pt-2 text-sm">
                <span className="font-bold text-slate-700">Total Billed:</span>
                <span className="font-extrabold text-forest-800">PKR {lastInvoiceData.total.toLocaleString()}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={handleDownloadPdf}
                className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-forest-800 text-white text-xs font-semibold hover:bg-forest-900 transition-colors shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download Again</span>
              </button>

              <button
                onClick={handleBrowserPrint}
                className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-gray-200 hover:bg-gray-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Print Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
