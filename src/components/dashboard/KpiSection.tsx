import React from 'react';
import { AlertTriangle, TrendingUp, ArrowUpRight, Package, CreditCard } from 'lucide-react';

interface KpiSectionProps {
  todaySales?: {
    amount: string;
    changePercentage: string;
  };
  stockValue?: {
    amount: string;
    subtext: string;
  };
  lowStockAlerts?: {
    count: number;
  };
  creditKhata?: {
    amount: string;
    subtext: string;
  };
  onCardClick?: (type: 'sales' | 'stock' | 'alerts' | 'khata') => void;
}

export const KpiSection: React.FC<KpiSectionProps> = ({
  todaySales = { amount: "PKR 145,200", changePercentage: "+12.4% vs yesterday" },
  stockValue = { amount: "PKR 2,450,000", subtext: "→ Track Quantity & Batch" },
  lowStockAlerts = { count: 4 },
  creditKhata = { amount: "PKR 89,300", subtext: "Credit sales and customer receivables" },
  onCardClick
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
      {/* 1. Today Sales Card */}
      <div
        onClick={() => onCardClick && onCardClick('sales')}
        className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between cursor-pointer hover:shadow-md hover:border-emerald-200 transition-all duration-200 group active:scale-[0.99]"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider group-hover:text-forest-800 transition-colors">
            Today Sales
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-forest-700 transition-colors" />
        </div>

        <div className="flex items-center justify-between my-2">
          <span className="text-2xl font-bold text-slateText-dark tracking-tight">{todaySales.amount}</span>
          {/* Trend sparkline svg */}
          <div className="text-emerald-500">
            <svg width="44" height="20" viewBox="0 0 44 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M2 15C7.5 15 11 8 16.5 8C22 8 25.5 17 31 17C36.5 17 39 3 42 3"
                stroke="#10B981"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs font-semibold text-emerald-600">
          <span>{todaySales.changePercentage}</span>
          <span className="text-[10px] text-slate-400 group-hover:text-forest-700 font-medium">30D / 90D Analytics →</span>
        </div>
      </div>

      {/* 2. Stock Value Card */}
      <div
        onClick={() => onCardClick && onCardClick('stock')}
        className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between cursor-pointer hover:shadow-md hover:border-emerald-200 transition-all duration-200 group active:scale-[0.99]"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider group-hover:text-forest-800 transition-colors">
            Stock Value
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-forest-700 transition-colors" />
        </div>

        <div className="my-2">
          <span className="text-2xl font-bold text-slateText-dark tracking-tight">{stockValue.amount}</span>
        </div>

        <div className="text-left text-xs font-medium text-slate-500 group-hover:text-forest-800 transition-colors flex items-center justify-between">
          <span>{stockValue.subtext}</span>
          <span className="text-[10px] text-slate-400 group-hover:text-forest-700 font-medium">Valuation Breakdown →</span>
        </div>
      </div>

      {/* 3. Low Stock Alerts Card */}
      <div
        onClick={() => onCardClick && onCardClick('alerts')}
        className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between cursor-pointer hover:shadow-md hover:border-amber-300 transition-all duration-200 group active:scale-[0.99]"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider group-hover:text-amber-800 transition-colors">
            Low Stock Alerts
          </span>
          <div className="w-6 h-6 rounded-md bg-amber-100 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
        </div>

        <div className="my-2 flex items-center justify-between">
          <div className="inline-flex items-center px-4 py-1.5 rounded-lg bg-amber-100/70 border border-amber-200/60 text-amber-800 font-bold text-sm tracking-tight">
            {lowStockAlerts.count} Alerts
          </div>
          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">Action Required</span>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Needs immediate replenishment</span>
          <span className="text-[10px] text-amber-700 font-semibold group-hover:underline">Reorder List →</span>
        </div>
      </div>

      {/* 4. Total Market Credit Card */}
      <div
        onClick={() => onCardClick && onCardClick('khata')}
        className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm flex flex-col justify-between cursor-pointer hover:shadow-md hover:border-purple-200 transition-all duration-200 group active:scale-[0.99]"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider group-hover:text-purple-800 transition-colors">
            Total Market Credit
          </span>
          <ArrowUpRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-purple-700 transition-colors" />
        </div>

        <div className="my-2">
          <span className="text-2xl font-bold text-slateText-dark tracking-tight">{creditKhata.amount}</span>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 leading-tight">
          <span className="truncate max-w-[130px]">{creditKhata.subtext}</span>
          <span className="text-[10px] text-slate-400 group-hover:text-purple-700 font-semibold shrink-0">Debtors Ledger →</span>
        </div>
      </div>
    </div>
  );
};
