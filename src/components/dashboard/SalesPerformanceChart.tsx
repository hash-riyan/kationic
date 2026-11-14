import React, { useState } from 'react';
import {
  TrendingUp,
  Calendar,
  Layers,
  ArrowUpRight,
  Filter,
  BarChart3,
  LineChart as LineChartIcon,
  CircleDollarSign,
  Package
} from 'lucide-react';

interface SalesPerformanceChartProps {
  todaySalesTotal?: number;
  onOpenSalesDetail?: () => void;
}

type TimeFrame = 'today' | '7d' | '30d' | '90d';

export const SalesPerformanceChart: React.FC<SalesPerformanceChartProps> = ({
  todaySalesTotal = 145200,
  onOpenSalesDetail
}) => {
  const [timeframe, setTimeframe] = useState<TimeFrame>('30d');
  const [chartType, setChartType] = useState<'line' | 'bar'>('line');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Timeframe datasets
  const dataSets: Record<TimeFrame, Array<{ label: string; date: string; amount: number; bags: number; cash: number; credit: number }>> = {
    today: [
      { label: '08:00', date: '08:00 AM', amount: 18000, bags: 6, cash: 18000, credit: 0 },
      { label: '10:00', date: '10:00 AM', amount: 32500, bags: 12, cash: 20000, credit: 12500 },
      { label: '12:00', date: '12:00 PM', amount: 28400, bags: 10, cash: 28400, credit: 0 },
      { label: '14:00', date: '02:00 PM', amount: 41000, bags: 15, cash: 15000, credit: 26000 },
      { label: '16:00', date: '04:00 PM', amount: 15300, bags: 5, cash: 15300, credit: 0 },
      { label: '18:00', date: '06:00 PM', amount: 10000, bags: 4, cash: 10000, credit: 0 },
    ],
    '7d': [
      { label: 'Mon', date: '07 Nov', amount: 98000, bags: 34, cash: 65000, credit: 33000 },
      { label: 'Tue', date: '08 Nov', amount: 112000, bags: 39, cash: 75000, credit: 37000 },
      { label: 'Wed', date: '09 Nov', amount: 84000, bags: 29, cash: 52000, credit: 32000 },
      { label: 'Thu', date: '10 Nov', amount: 135000, bags: 48, cash: 90000, credit: 45000 },
      { label: 'Fri', date: '11 Nov', amount: 120000, bags: 42, cash: 85000, credit: 35000 },
      { label: 'Sat', date: '12 Nov', amount: 168000, bags: 60, cash: 115000, credit: 53000 },
      { label: 'Sun', date: '13 Nov', amount: todaySalesTotal, bags: 52, cash: 95000, credit: 50200 },
    ],
    '30d': [
      { label: 'W1', date: '15-21 Oct', amount: 280000, bags: 98, cash: 195000, credit: 85000 },
      { label: 'W2', date: '22-28 Oct', amount: 345000, bags: 122, cash: 230000, credit: 115000 },
      { label: 'W3', date: '29 Oct - 04 Nov', amount: 390000, bags: 138, cash: 260000, credit: 130000 },
      { label: 'W4', date: '05-11 Nov', amount: 467500, bags: 165, cash: 310000, credit: 157500 },
      { label: 'W5', date: '12-13 Nov (Current)', amount: todaySalesTotal + 85000, bags: 81, cash: 150000, credit: 80200 },
    ],
    '90d': [
      { label: 'Sep', date: 'September 2026', amount: 1240000, bags: 440, cash: 820000, credit: 420000 },
      { label: 'Oct', date: 'October 2026', amount: 1485000, bags: 528, cash: 990000, credit: 495000 },
      { label: 'Nov', date: 'November (MTD)', amount: 1712700, bags: 608, cash: 1140000, credit: 572700 },
    ]
  };

  const activeData = dataSets[timeframe];
  const maxAmount = Math.max(...activeData.map(d => d.amount), 1);
  const totalPeriodRevenue = activeData.reduce((acc, curr) => acc + curr.amount, 0);
  const totalPeriodBags = activeData.reduce((acc, curr) => acc + curr.bags, 0);
  const totalCash = activeData.reduce((acc, curr) => acc + curr.cash, 0);
  const totalCredit = activeData.reduce((acc, curr) => acc + curr.credit, 0);
  const cashPercent = Math.round((totalCash / (totalPeriodRevenue || 1)) * 100);

  // SVG Chart dimensions
  const chartWidth = 620;
  const chartHeight = 200;
  const paddingX = 40;
  const paddingY = 25;
  const usableWidth = chartWidth - paddingX * 2;
  const usableHeight = chartHeight - paddingY * 2;

  // Generate coordinates
  const points = activeData.map((d, index) => {
    const x = paddingX + (index / (activeData.length - 1 || 1)) * usableWidth;
    const y = chartHeight - paddingY - (d.amount / maxAmount) * usableHeight;
    return { x, y, ...d };
  });

  // Smooth SVG cubic bezier path
  const linePath = points.reduce((acc, point, i, arr) => {
    if (i === 0) return `M ${point.x} ${point.y}`;
    const prev = arr[i - 1];
    const cpX = (prev.x + point.x) / 2;
    return `${acc} C ${cpX} ${prev.y}, ${cpX} ${point.y}, ${point.x} ${point.y}`;
  }, '');

  // Closed area path for gradient fill
  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`
    : '';

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col h-full overflow-hidden p-5">
      {/* 1. Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-slateText-dark tracking-tight">
              Sales Revenue & Performance Velocity
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100/80 text-forest-800">
              <TrendingUp className="w-3 h-3 text-forest-700" />
              +14.8% Growth
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time fertilizer counter sales, Udhaar distribution, and velocity trend
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Chart Type Toggle */}
          <div className="flex bg-gray-100 p-0.5 rounded-xl text-slate-600">
            <button
              onClick={() => setChartType('line')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                chartType === 'line' ? 'bg-white text-forest-800 font-bold shadow-2xs' : 'hover:text-slate-900'
              }`}
              title="Line Chart"
            >
              <LineChartIcon className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setChartType('bar')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                chartType === 'bar' ? 'bg-white text-forest-800 font-bold shadow-2xs' : 'hover:text-slate-900'
              }`}
              title="Bar Chart"
            >
              <BarChart3 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Timeframe Selector */}
          <div className="flex bg-gray-100/90 p-0.5 rounded-xl text-xs font-semibold text-slate-600">
            {(['today', '7d', '30d', '90d'] as const).map(tf => (
              <button
                key={tf}
                onClick={() => { setTimeframe(tf); setHoveredIndex(null); }}
                className={`px-2.5 py-1 rounded-lg capitalize transition-all ${
                  timeframe === tf
                    ? 'bg-forest-800 text-white shadow-2xs'
                    : 'hover:text-slate-900'
                }`}
              >
                {tf === 'today' ? 'Today' : tf === '7d' ? '7 Days' : tf === '30d' ? '30 Days' : '90 Days'}
              </button>
            ))}
          </div>

          {/* Detailed Backpage Button */}
          {onOpenSalesDetail && (
            <button
              onClick={onOpenSalesDetail}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-forest-50 hover:bg-forest-100 text-forest-800 text-xs font-bold transition-colors border border-forest-200/60"
            >
              <span>Full Analytics</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2. Top High-Impact Metric Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4">
        <div className="bg-sage-50/70 p-3 rounded-xl border border-gray-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Period Revenue
          </span>
          <span className="text-lg font-extrabold text-slate-900 tracking-tight">
            PKR {totalPeriodRevenue.toLocaleString()}
          </span>
        </div>

        <div className="bg-sage-50/70 p-3 rounded-xl border border-gray-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Volume Sold
          </span>
          <span className="text-lg font-extrabold text-forest-800 tracking-tight">
            {totalPeriodBags.toLocaleString()} <span className="text-xs font-medium text-slate-500">bags</span>
          </span>
        </div>

        <div className="bg-sage-50/70 p-3 rounded-xl border border-gray-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Cash Inflow
          </span>
          <span className="text-lg font-extrabold text-emerald-700 tracking-tight">
            {cashPercent}% <span className="text-xs font-semibold text-slate-500 font-mono">(PKR {totalCash.toLocaleString()})</span>
          </span>
        </div>

        <div className="bg-sage-50/70 p-3 rounded-xl border border-gray-100">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Udhaar Extended
          </span>
          <span className="text-lg font-extrabold text-amber-600 tracking-tight">
            {100 - cashPercent}% <span className="text-xs font-semibold text-slate-500 font-mono">(PKR {totalCredit.toLocaleString()})</span>
          </span>
        </div>
      </div>

      {/* 3. Main Visual Interactive SVG Chart */}
      <div className="relative flex-1 min-h-[220px] bg-slate-50/30 rounded-2xl border border-gray-100/90 p-2 flex flex-col justify-end">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="w-full h-full overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="forestEmeraldGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14533C" stopOpacity="0.35" />
              <stop offset="60%" stopColor="#10B981" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#F6F8F7" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14533C" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.75" />
            </linearGradient>
          </defs>

          {/* Horizontal gridlines */}
          {[0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = chartHeight - paddingY - ratio * usableHeight;
            return (
              <g key={i}>
                <line
                  x1={paddingX}
                  y1={y}
                  x2={chartWidth - paddingX}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                  strokeWidth="0.8"
                />
                <text
                  x={paddingX - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fill="#94A3B8"
                  fontFamily="sans-serif"
                >
                  {(Math.round((maxAmount * ratio) / 1000)).toLocaleString()}k
                </text>
              </g>
            );
          })}

          {chartType === 'line' ? (
            <>
              {/* Area Under Curve */}
              <path d={areaPath} fill="url(#forestEmeraldGradient)" />

              {/* Glowing Line */}
              <path
                d={linePath}
                fill="none"
                stroke="#14533C"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Interactive Data Points */}
              {points.map((pt, i) => {
                const isHovered = hoveredIndex === i;
                return (
                  <g
                    key={i}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(i)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  >
                    {isHovered && (
                      <line
                        x1={pt.x}
                        y1={paddingY}
                        x2={pt.x}
                        y2={chartHeight - paddingY}
                        stroke="#14533C"
                        strokeDasharray="2 2"
                        strokeWidth="1.2"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 6 : 4}
                      fill={isHovered ? '#10B981' : '#14533C'}
                      stroke="#FFFFFF"
                      strokeWidth={isHovered ? 2.5 : 2}
                      className="transition-all duration-150"
                    />
                  </g>
                );
              })}
            </>
          ) : (
            // Bar Chart View
            <g>
              {points.map((pt, i) => {
                const barWidth = Math.min(36, (usableWidth / activeData.length) * 0.55);
                const barX = pt.x - barWidth / 2;
                const barHeight = chartHeight - paddingY - pt.y;
                const isHovered = hoveredIndex === i;

                return (
                  <rect
                    key={i}
                    x={barX}
                    y={pt.y}
                    width={barWidth}
                    height={barHeight}
                    rx="4"
                    fill={isHovered ? '#10B981' : 'url(#barGradient)'}
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHoveredIndex(i)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  />
                );
              })}
            </g>
          )}

          {/* X Axis Labels */}
          {points.map((pt, i) => (
            <text
              key={i}
              x={pt.x}
              y={chartHeight - paddingY + 16}
              textAnchor="middle"
              fontSize="10"
              fontWeight={hoveredIndex === i ? '700' : '500'}
              fill={hoveredIndex === i ? '#14533C' : '#64748B'}
              fontFamily="sans-serif"
            >
              {pt.label}
            </text>
          ))}
        </svg>

        {/* Hover Tooltip Box */}
        {hoveredIndex !== null && points[hoveredIndex] && (
          <div
            className="absolute top-3 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white px-3.5 py-2 rounded-xl shadow-xl text-xs z-30 pointer-events-none border border-slate-700 backdrop-blur-xs flex items-center gap-4 animate-in fade-in"
          >
            <div>
              <span className="text-[10px] text-slate-400 block font-semibold">{points[hoveredIndex].date}</span>
              <span className="text-sm font-extrabold text-emerald-400">
                PKR {points[hoveredIndex].amount.toLocaleString()}
              </span>
            </div>
            <div className="border-l border-slate-700 pl-3 space-y-0.5 text-[11px]">
              <div>📦 <strong className="text-slate-200">{points[hoveredIndex].bags} bags</strong></div>
              <div>💵 Cash: <strong className="text-emerald-300">Rs {points[hoveredIndex].cash.toLocaleString()}</strong></div>
              <div>📋 Udhaar: <strong className="text-amber-300">Rs {points[hoveredIndex].credit.toLocaleString()}</strong></div>
            </div>
          </div>
        )}
      </div>

      {/* 4. Bottom Category Share Breakdown Ribbon */}
      <div className="pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span className="font-bold text-slate-700 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-forest-700" />
          Product Share:
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-forest-800 font-semibold border border-emerald-200/50">
            <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
            Urea 46% (52%)
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 font-semibold border border-amber-200/50">
            <span className="w-2 h-2 rounded-full bg-amber-600"></span>
            DAP (31%)
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-900 font-semibold border border-blue-200/50">
            <span className="w-2 h-2 rounded-full bg-blue-600"></span>
            SOP / NP (12%)
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-900 font-semibold border border-purple-200/50">
            <span className="w-2 h-2 rounded-full bg-purple-600"></span>
            Micronutrients (5%)
          </span>
        </div>
      </div>
    </div>
  );
};

