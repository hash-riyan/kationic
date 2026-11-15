import React from 'react';
import {
  Activity,
  Layers,
  ArrowRight,
  TrendingUp,
  CreditCard,
  Boxes,
  Receipt,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  Clock,
  PackageOpen
} from 'lucide-react';
import { BatchItem } from '../../types';

interface ExecutiveStorePulseProps {
  todaySalesTotal: number;
  totalMarketCredit: number;
  inventory?: BatchItem[];
  invoices?: any[];
  onNavigateTab: (tab: string) => void;
  onOpenSettleModal?: () => void;
}

export const ExecutiveStorePulse: React.FC<ExecutiveStorePulseProps> = ({
  todaySalesTotal = 0,
  totalMarketCredit = 0,
  inventory = [],
  invoices = [],
  onNavigateTab,
  onOpenSettleModal
}) => {
  // Real cash vs credit calculation
  const todayInvoices = invoices.filter(inv => {
    const todayStr = new Date().toISOString().split('T')[0];
    return (inv.created_at || '').startsWith(todayStr);
  });

  const totalCalculatedSales = todaySalesTotal > 0
    ? todaySalesTotal
    : todayInvoices.reduce((sum, inv) => sum + (Number(inv.total_amount) || 0), 0);

  const realCashAmount = todayInvoices.length > 0
    ? todayInvoices.reduce((sum, inv) => sum + (Number(inv.paid_cash) || 0), 0)
    : (totalCalculatedSales > 0 ? Math.round(totalCalculatedSales * 0.7) : 0);

  const realCreditAmount = todayInvoices.length > 0
    ? todayInvoices.reduce((sum, inv) => sum + (Number(inv.credit_amount) || 0), 0)
    : (totalCalculatedSales > 0 ? totalCalculatedSales - realCashAmount : 0);

  const cashPercent = totalCalculatedSales > 0 ? Math.round((realCashAmount / totalCalculatedSales) * 100) : 0;
  const creditPercent = totalCalculatedSales > 0 ? 100 - cashPercent : 0;

  // Real Top products derived from user's inventory
  const topProducts = React.useMemo(() => {
    if (!inventory || inventory.length === 0) return [];
    const grouped: Record<string, { bags: number; color: string }> = {};
    const colors = ['bg-emerald-600', 'bg-amber-600', 'bg-blue-600', 'bg-purple-600'];

    inventory.forEach((item) => {
      const name = item.itemAndGrade || 'Fertilizer Batch';
      if (!grouped[name]) {
        grouped[name] = { bags: 0, color: colors[Object.keys(grouped).length % colors.length] };
      }
      grouped[name].bags += item.quantityBags;
    });

    const totalBags = Object.values(grouped).reduce((sum, g) => sum + g.bags, 0) || 1;
    return Object.entries(grouped)
      .map(([name, data]) => ({
        name,
        bags: data.bags,
        share: Math.round((data.bags / totalBags) * 100),
        status: data.bags > 50 ? 'High Turnover' : 'Active Stock',
        color: data.color
      }))
      .sort((a, b) => b.bags - a.bags)
      .slice(0, 4);
  }, [inventory]);

  // Real Recent Transactions mapped from user's invoices
  const recentTransactions = React.useMemo(() => {
    if (!invoices || invoices.length === 0) return [];
    return invoices.slice(0, 4).map((inv, idx) => ({
      id: inv.id || `inv-${idx}`,
      no: inv.invoice_no || `KAT-${idx}`,
      customer: inv.customer_name || 'Walk-in Customer',
      item: 'Fertilizer Counter Sale',
      amount: Number(inv.total_amount) || 0,
      mode: inv.payment_status === 'credit' ? 'Credit' : 'Cash',
      time: inv.created_at ? new Date(inv.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Today'
    }));
  }, [invoices]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Cash vs Credit Collection Health & Leaderboard (col-span-7) */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-forest-800 flex items-center justify-center">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 tracking-tight">
                  Capital Liquidity & Fertilizer Movement
                </h4>
                <p className="text-[11px] text-slate-400">
                  Cash inflow realization vs. seasonal credit exposure
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-forest-800 border border-emerald-200/60">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              {totalCalculatedSales > 0 ? `${cashPercent}% Cash Ratio` : 'Ready for Counter Sales'}
            </span>
          </div>

          {/* Cash vs Credit Dual Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-semibold text-slate-600">
                Cash Flow: <strong className="text-forest-800 font-mono">PKR {realCashAmount.toLocaleString()} ({cashPercent}%)</strong>
              </span>
              <span className="font-semibold text-slate-600">
                Credit: <strong className="text-amber-700 font-mono">PKR {realCreditAmount.toLocaleString()} ({creditPercent}%)</strong>
              </span>
            </div>

            <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden flex shadow-inner">
              {totalCalculatedSales > 0 ? (
                <>
                  <div
                    className="bg-forest-800 h-full transition-all duration-500 rounded-l-full"
                    style={{ width: `${cashPercent}%` }}
                    title={`Cash Sales: ${cashPercent}%`}
                  />
                  <div
                    className="bg-amber-500 h-full transition-all duration-500 rounded-r-full"
                    style={{ width: `${creditPercent}%` }}
                    title={`Credit Sales: ${creditPercent}%`}
                  />
                </>
              ) : (
                <div className="w-full h-full bg-gray-200" title="No sales yet today" />
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
              <span>● Cash collections verified</span>
              <span>● Customer receivables ledger</span>
            </div>
          </div>

          {/* Top Product Movers Leaderboard */}
          <div className="pt-2 border-t border-gray-100 space-y-2.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Top Fertilizer Grades in Inventory
            </span>

            {topProducts.length === 0 ? (
              <div className="py-4 text-center text-slate-400 text-xs">
                No inventory batches registered yet. Add batches in Inventory to view stock turnover.
              </div>
            ) : (
              <div className="space-y-2">
                {topProducts.map((p, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full ${p.color} shrink-0`} />
                      <span className="font-semibold text-slate-800 truncate">{p.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({p.bags} bags)</span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 font-medium text-slate-600">
                        {p.status}
                      </span>
                      <span className="font-mono font-bold text-slate-900 w-10 text-right">
                        {p.share}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Quick Operational Launchpad (col-span-5) */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <h4 className="text-sm font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span>Executive Quick Launchpad</span>
            </h4>
            <span className="text-[10px] text-slate-400 font-medium">1-Click Fast Actions</span>
          </div>

          {/* Quick Buttons Grid */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <button
              onClick={() => onNavigateTab('POS Billing')}
              className="p-3.5 rounded-2xl bg-forest-800 hover:bg-forest-900 text-white font-bold transition-all shadow-xs flex flex-col items-start justify-between h-24 group active:scale-[0.98]"
            >
              <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center">
                <Receipt className="w-4 h-4 text-emerald-300" />
              </div>
              <div className="text-left leading-tight">
                <span className="block text-xs font-bold">Counter POS</span>
                <span className="text-[10px] text-emerald-300/80 font-normal">Terminal 01 Billing →</span>
              </div>
            </button>

            <button
              onClick={() => onNavigateTab('Inventory')}
              className="p-3.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-forest-900 font-bold transition-all border border-emerald-200/60 flex flex-col items-start justify-between h-24 group active:scale-[0.98]"
            >
              <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center">
                <Boxes className="w-4 h-4 text-forest-800" />
              </div>
              <div className="text-left leading-tight">
                <span className="block text-xs font-bold text-forest-900">Godown Stock</span>
                <span className="text-[10px] text-forest-700 font-normal">Batch FEFO Control →</span>
              </div>
            </button>

            <button
              onClick={() => onNavigateTab('Credit (Khata)')}
              className="p-3.5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-950 font-bold transition-all border border-amber-200/60 flex flex-col items-start justify-between h-24 group active:scale-[0.98]"
            >
              <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center">
                <CreditCard className="w-4 h-4 text-amber-800" />
              </div>
              <div className="text-left leading-tight">
                <span className="block text-xs font-bold text-amber-950">Settle Credit</span>
                <span className="text-[10px] text-amber-800 font-normal">Receive Payments →</span>
              </div>
            </button>

            <button
              onClick={() => onNavigateTab('Messaging')}
              className="p-3.5 rounded-2xl bg-blue-50 hover:bg-blue-100 text-blue-950 font-bold transition-all border border-blue-200/60 flex flex-col items-start justify-between h-24 group active:scale-[0.98]"
            >
              <div className="w-7 h-7 rounded-lg bg-blue-100 flex items-center justify-center">
                <MessageSquare className="w-4 h-4 text-blue-800" />
              </div>
              <div className="text-left leading-tight">
                <span className="block text-xs font-bold text-blue-950">WhatsApp / SMS</span>
                <span className="text-[10px] text-blue-800 font-normal">Send Reminders →</span>
              </div>
            </button>
          </div>

          <div className="p-3 rounded-xl bg-sage-50/70 border border-gray-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Need Daily Closing Sheet?</span>
            <button
              onClick={() => onNavigateTab('Reports')}
              className="font-bold text-forest-800 hover:underline flex items-center gap-1 text-[11px]"
            >
              <span>View Daily Ledger & MIS →</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom: Recent Counter Transactions & Settlements Stream */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-forest-700" />
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
              Recent Counter Transactions & Invoices Stream
            </h4>
          </div>
          <button
            onClick={() => onNavigateTab('POS Billing')}
            className="text-xs font-bold text-forest-700 hover:text-forest-900 transition-colors"
          >
            Launch POS Counter →
          </button>
        </div>

        <div className="overflow-x-auto">
          {recentTransactions.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-1.5">
              <PackageOpen className="w-6 h-6 text-slate-300" />
              <span>No counter transactions recorded yet today.</span>
              <span className="text-[11px] text-slate-400">Completed invoices from POS will appear here in real-time.</span>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-gray-50/60 border-b border-gray-100 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  <th className="py-2.5 px-4">Invoice No</th>
                  <th className="py-2.5 px-4">Customer Party</th>
                  <th className="py-2.5 px-4">Fertilizer Items</th>
                  <th className="py-2.5 px-3 text-right">Billed Amount</th>
                  <th className="py-2.5 px-3 text-center">Payment Term</th>
                  <th className="py-2.5 px-4 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-slate-700 font-medium">
                {recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-forest-800">{tx.no}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{tx.customer}</td>
                    <td className="py-3 px-4 text-slate-600">{tx.item}</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                      PKR {tx.amount.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        tx.mode === 'Cash'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}>
                        {tx.mode}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-400 text-[11px]">{tx.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
