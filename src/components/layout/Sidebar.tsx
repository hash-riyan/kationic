import React from 'react';
import {
  LayoutDashboard,
  Boxes,
  Receipt,
  BookOpen,
  Users,
  MessageSquare,
  BarChart3,
  Settings,
  Zap,
  LogOut,
  User as UserIcon,
  Monitor
} from 'lucide-react';

interface SidebarProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  isSupabaseLive?: boolean;
  currentUser?: any;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab = 'Dashboard',
  onTabChange,
  isSupabaseLive = false,
  currentUser,
  onLogout
}) => {
  // Detect if running as installed Desktop PWA
  const isDesktopApp = typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true);
  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Inventory', icon: Boxes },
    { name: 'POS Billing', icon: Receipt },
    { name: 'Credit (Khata)', icon: BookOpen },
    { name: 'Customers', icon: Users },
    { name: 'Messaging', icon: MessageSquare },
    { name: 'Reports', icon: BarChart3 },
    { name: 'Settings', icon: Settings },
  ];

  const userDisplayName = currentUser?.user_metadata?.full_name || currentUser?.email?.split('@')[0] || 'Kationic Operator';
  const userEmail = currentUser?.email || 'admin@kationic.pk';

  return (
    <aside className="w-60 min-w-[240px] bg-forest-800 text-white flex flex-col min-h-screen select-none">
      {/* Brand Logo Header */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-forest-700/50">
        <div className="w-9 h-9 rounded-xl bg-emerald-400/20 flex items-center justify-center text-emerald-300 shadow-inner">
          <Zap className="w-5 h-5 fill-emerald-400 text-emerald-400" />
        </div>
        <div className="leading-tight">
          <h1 className="text-lg font-extrabold tracking-tight text-white flex items-center gap-1">
            Kationic
          </h1>
          <p className="text-[11px] text-emerald-300/80 font-medium tracking-wide">
            Fertilizer POS & Ledger
          </p>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-5 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.name;

          return (
            <button
              key={item.name}
              onClick={() => onTabChange && onTabChange(item.name)}
              className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-forest-700 text-white shadow-sm'
                  : 'text-emerald-100/75 hover:text-white hover:bg-forest-700/40'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-emerald-300/70'}`} />
              <span>{item.name}</span>
            </button>
          );
        })}
      </nav>

      {/* User Info & Working Logout Button */}
      <div className="px-4 py-4 border-t border-forest-700/40 bg-forest-900/40">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0 border border-emerald-400/30">
              <UserIcon className="w-4 h-4" />
            </div>
            <div className="overflow-hidden leading-tight">
              <div className="text-xs font-bold text-white truncate">{userDisplayName}</div>
              <div className="text-[10px] text-emerald-300/70 truncate">{userEmail}</div>
            </div>
          </div>

          {/* Working Logout Button */}
          {onLogout && (
            <button
              onClick={onLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-emerald-300/80 hover:text-rose-300 hover:bg-rose-950/40 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Database Status Tag */}
        <div className="flex items-center justify-between text-[10px] pt-2 border-t border-forest-700/30">
          <span className="text-emerald-400/70 font-medium">Status:</span>
          {isSupabaseLive ? (
            <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Supabase Live
            </span>
          ) : (
            <span className="text-amber-300/90 font-medium">
              Demo / Local
            </span>
          )}
        </div>

        {/* Desktop App Badge — only visible when installed as PWA */}
        {isDesktopApp && (
          <div className="flex items-center gap-1.5 mt-2 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-400/20">
            <Monitor className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="text-[10px] text-emerald-300 font-semibold tracking-wide">Desktop App</span>
            <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          </div>
        )}
      </div>
    </aside>
  );
};
