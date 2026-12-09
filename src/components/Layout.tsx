import { useMemo, useState, type ReactNode } from 'react';
import {
  BarChart3,
  Bell,
  BookOpenText,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  Settings,
  ShoppingCart,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import { cn, fmtMoney, currencySymbol } from '@/lib/utils';
import { useApp } from '@/store/AppContext';
import {
  Badge,
  StatusDot,
  ToastHost,
  useOutsideClick,
} from '@/components/ui';
import type { RouteName } from '@/lib/types';

const NAV: Array<{ name: RouteName; label: string; icon: ReactNode }> = [
  { name: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
  { name: 'inventory', label: 'Inventory', icon: <Package className="h-5 w-5" /> },
  { name: 'pos', label: 'POS Billing', icon: <ShoppingCart className="h-5 w-5" /> },
  { name: 'credit', label: 'Credit (Khata)', icon: <BookOpenText className="h-5 w-5" /> },
  { name: 'customers', label: 'Customers', icon: <Users className="h-5 w-5" /> },
  { name: 'messaging', label: 'Messaging', icon: <MessageSquare className="h-5 w-5" /> },
  { name: 'reports', label: 'Reports', icon: <BarChart3 className="h-5 w-5" /> },
  { name: 'settings', label: 'Company Info & Settings', icon: <Settings className="h-5 w-5" /> },
];

const TITLES: Record<string, string> = {
  dashboard: 'Executive Dashboard',
  'dash-sales': "Today's Sales — Drill-Down",
  'dash-stock': 'Stock Valuation — Drill-Down',
  'dash-lowstock': 'Low Stock Alerts — Drill-Down',
  'dash-credit': 'Receivables Aging — Drill-Down',
  inventory: 'Fertilizer Inventory',
  pos: 'POS Billing — Smart Counter',
  credit: 'Credit (Khata) Ledger',
  customers: 'Customers — Farmers & Parties',
  'customer-detail': 'Customer Ledger',
  messaging: 'Messaging Center',
  reports: 'Daily Day Book & MIS Executive Reports',
  'daily-mis': 'Daily Ledger & MIS',
  settings: 'Company Info & Settings',
};

function initials(email: string): string {
  const p = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
  const parts = p.split(/\s+/).slice(0, 2);
  const s = parts.map((x) => (x[0] ?? '').toUpperCase()).join('');
  return s || 'KO';
}

function SidebarFooter() {
  const { session } = useApp();
  if (!session) return null;
  return (
    <div className="border-t border-brand-800/40 bg-brand-800/50 px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white ring-2 ring-white/10">
          {initials(session.email)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-white">Shop Owner</p>
          <p className="truncate text-[11px] text-brand-200">{session.email}</p>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-black/20 px-2 py-1.5">
        <StatusDot tone={session.live ? 'emerald' : 'amber'} />
        <span className={cn('text-[10px] font-semibold uppercase tracking-wider', session.live ? 'text-emerald-300' : 'text-amber-300')}>
          {session.live ? 'Supabase Live' : 'Local Demo Mode'}
        </span>
      </div>
    </div>
  );
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { route, navigate } = useApp();
  return (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {NAV.map((item) => {
        const active = route.name === item.name || (item.name === 'dashboard' && route.name.startsWith('dash-'));
        return (
          <button
            key={item.name}
            type="button"
            onClick={() => {
              navigate({ name: item.name });
              onNavigate?.();
            }}
            className={cn(
              'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] font-semibold transition',
              active ? 'bg-white text-brand-700 shadow-sm' : 'text-brand-100 hover:bg-white/10 hover:text-white',
            )}
          >
            <span className={active ? 'text-brand-600' : 'text-brand-300'}>{item.icon}</span>
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

function LogoBlock() {
  return (
    <div className="flex items-center gap-3 px-5 pb-2 pt-5">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 shadow-inner">
        <Sprout className="h-6 w-6 text-white" />
      </div>
      <div>
        <p className="text-lg font-extrabold tracking-tight text-white">Kationic</p>
        <p className="text-[10px] font-semibold uppercase tracking-widest text-brand-300">Agri-Retail Suite</p>
      </div>
    </div>
  );
}

// ---------------- Notifications ----------------
interface Notification {
  id: string;
  tone: 'emerald' | 'amber' | 'red';
  title: string;
  desc: string;
  go: () => void;
}

function NotificationsBell() {
  const { batches, customers, settings, navigate, invoices, payments } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useOutsideClick<HTMLDivElement>(() => setOpen(false));

  const items = useMemo<Notification[]>(() => {
    const sym = currencySymbol(settings.currency);
    const list: Notification[] = [];
    for (const b of batches) {
      if (b.quantity <= settings.lowStockThreshold) {
        list.push({
          id: 'ls-' + b.id,
          tone: 'amber',
          title: `Replenish Soon: ${b.itemName} ${b.grade}`,
          desc: `${b.quantity} bags left at ${b.storageLocation}`,
          go: () => navigate({ name: 'inventory' }),
        });
      }
    }
    const overdue = customers
      .filter((c) => c.balance > 0.009)
      .map((c) => {
        const creditInvoices = invoices.filter((i) => i.customerId === c.id && i.creditAmount > 0).sort((a, b2) => a.date.localeCompare(b2.date));
        const paid = payments.filter((p) => p.customerId === c.id).reduce((s, p) => s + p.amount, 0);
        let creditLeft = paid;
        let oldestDays: number | null = null;
        for (const inv of creditInvoices) {
          let unpaid = inv.creditAmount;
          if (creditLeft > 0) {
            const use = Math.min(creditLeft, unpaid);
            creditLeft -= use;
            unpaid -= use;
          }
          if (unpaid > 0.009) {
            const d = Math.floor((Date.now() - new Date(inv.date + 'T00:00:00').getTime()) / 86400000);
            if (oldestDays === null || d > oldestDays) oldestDays = d;
          }
        }
        return { c, oldestDays };
      })
      .filter((x) => x.oldestDays !== null && x.oldestDays > settings.overdueGraceDays);
    for (const o of overdue) {
      list.push({
        id: 'od-' + o.c.id,
        tone: 'red',
        title: `Overdue credit: ${o.c.fullName}`,
        desc: `Unpaid beyond ${settings.overdueGraceDays}-day grace — ${fmtMoney(o.c.balance, sym)}`,
        go: () => navigate({ name: 'dash-credit' }),
      });
    }
    const mult = settings.seasonalMultiplier;
    for (const c of customers) {
      const cap = (c.creditLimit ?? settings.creditDefaultCap) * mult;
      if (cap <= 0 || c.balance <= 0) continue;
      const pct = Math.round((c.balance / cap) * 100);
      if (pct >= settings.riskThresholdPct && pct < 100) {
        list.push({
          id: 'cap-' + c.id,
          tone: 'amber',
          title: `Near credit cap: ${c.fullName}`,
          desc: `${pct}% of the effective limit utilized`,
          go: () => navigate({ name: 'customer-detail', customerId: c.id }),
        });
      }
    }
    return list;
  }, [batches, customers, settings, invoices, payments, navigate]);

  const signature = items.map((i) => i.id).join('|');
  const readSig = localStorage.getItem('kationic.notif.read') ?? '';
  const unread = signature !== '' && signature !== readSig ? items.length : 0;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
            {unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-[360px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-pop animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-bold text-slate-800">Notifications</p>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem('kationic.notif.read', signature);
                setOpen(false);
              }}
              className="text-[11px] font-semibold text-brand-600 hover:underline"
            >
              Mark all as read
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-500">All clear — no low stock, overdue credit, or cap warnings.</p>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    n.go();
                    setOpen(false);
                  }}
                  className="flex w-full items-start gap-3 border-b border-slate-50 px-4 py-3 text-left transition hover:bg-slate-50"
                >
                  <StatusDot tone={n.tone} />
                  <span>
                    <span className="block text-xs font-bold text-slate-800">{n.title}</span>
                    <span className="block text-[11px] text-slate-500">{n.desc}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ---------------- Profile dropdown ----------------
function ProfileMenu() {
  const { session, logout, navigate } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useOutsideClick<HTMLDivElement>(() => setOpen(false));
  if (!session) return null;
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-lg p-1.5 pr-2 transition hover:bg-slate-100"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
          {initials(session.email)}
        </span>
        <span className="hidden text-xs font-semibold text-slate-700 md:block">Shop Owner</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-pop animate-fade-in">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-bold text-slate-800">Shop Owner</p>
            <p className="truncate text-xs text-slate-500">{session.email}</p>
            <Badge tone="brand" className="mt-1.5">Shop Owner • Kationic Store</Badge>
          </div>
          <div className="py-1">
            <button
              type="button"
              onClick={() => { navigate({ name: 'settings' }); setOpen(false); }}
              className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Settings className="h-4 w-4 text-slate-400" /> Store Settings
            </button>
            <button
              type="button"
              onClick={() => { navigate({ name: 'daily-mis' }); setOpen(false); }}
              className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <BookOpenText className="h-4 w-4 text-slate-400" /> Daily Ledger &amp; MIS
            </button>
          </div>
          <div className="border-t border-slate-100 py-1">
            <button
              type="button"
              onClick={() => { void logout(); setOpen(false); }}
              className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" /> Log Out of Kationic
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

// ---------------- Layout ----------------
export function Layout({ children }: { children: ReactNode }) {
  const { route, navigate } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const title = TITLES[route.name] ?? 'Kationic';

  return (
    <div className="min-h-screen bg-sage">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col bg-brand-600 lg:flex print:hidden">
        <LogoBlock />
        <SidebarNav />
        <SidebarFooter />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden print:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[264px] flex-col bg-brand-600 shadow-pop">
            <div className="flex items-center justify-between pr-3">
              <LogoBlock />
              <button type="button" onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-brand-100 hover:bg-white/10" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
            <SidebarFooter />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/85 backdrop-blur print:hidden">
          <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-3 px-4 md:px-6">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-bold text-slate-900 md:text-base">{title}</h2>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 sm:inline-flex">
              <StatusDot tone="emerald" /> Supabase Connected
            </span>
            <button
              type="button"
              onClick={() => navigate({ name: 'messaging' })}
              className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              aria-label="Open Messaging Center"
            >
              <MessageSquare className="h-5 w-5" />
            </button>
            <NotificationsBell />
            <ProfileMenu />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-5 md:px-6 md:py-6">{children}</main>
        <footer className="pb-6 text-center text-[11px] text-slate-400 print:hidden">
          Kationic — Fertilizer &amp; Agri-Retail Suite · multi-tenant data isolation via Row-Level Security
        </footer>
      </div>
      <ToastHost />
    </div>
  );
}
