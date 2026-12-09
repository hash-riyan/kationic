import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Layers, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui';
import { fmtMoney, fmtNum } from '@/lib/utils';

export type TrendPoint = { day: string; Cash: number; Credit: number };
export type DistPoint = { name: string; value: number };

const PIE_COLORS = ['#14533C', '#2C7A57', '#4E9C7C', '#8AC2A9', '#B8DCC9', '#0F3F2E', '#DDEDE5'];

export function DashboardCharts({
  trend,
  distribution,
  sym,
}: {
  trend: TrendPoint[];
  distribution: DistPoint[];
  sym: string;
}) {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-5">
      <Card className="xl:col-span-3">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Daily Sales vs. Credit Extended</h3>
            <p className="text-xs text-slate-500">Cash and Credit (Khata) portions — last 7 days</p>
          </div>
          <TrendingUp className="h-4 w-4 text-brand-600" />
        </div>
        <div className="h-72 px-3 py-4">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE7" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                width={70}
                tickFormatter={(v: number) => fmtNum(Math.round(v))}
              />
              <RTooltip
                formatter={(v: number | string, name: string) => [fmtMoney(Number(v), sym), name]}
                contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Cash" fill="#14533C" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="Credit" fill="#B8DCC9" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Line type="monotone" dataKey="Credit" stroke="#4E9C7C" strokeWidth={2} dot={false} legendType="none" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="xl:col-span-2">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-slate-800">Top Fertilizer Stock Distribution</h3>
            <p className="text-xs text-slate-500">Share of stock value by item &amp; grade</p>
          </div>
          <Layers className="h-4 w-4 text-brand-600" />
        </div>
        <div className="h-72 px-3 py-4">
          {distribution.length === 0 ? (
            <p className="flex h-full items-center justify-center text-xs text-slate-400">No stock recorded yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={2}
                >
                  {distribution.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <RTooltip
                  formatter={(v: number | string, name: string) => [fmtMoney(Number(v), sym), name]}
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    </div>
  );
}
