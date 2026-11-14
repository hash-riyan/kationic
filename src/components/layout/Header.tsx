import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Bell,
  User,
  Database,
  LogOut,
  Settings,
  Shield,
  Check,
  AlertTriangle,
  CreditCard,
  Package,
  ExternalLink
} from 'lucide-react';

interface HeaderProps {
  title?: string;
  isSupabaseLive?: boolean;
  currentUser?: any;
  onLogout?: () => void;
  onNavigateTab?: (tab: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  title = 'Dashboard',
  isSupabaseLive = false,
  currentUser,
  onLogout,
  onNavigateTab
}) => {
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3);

  const notificationRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const notifications = [
    {
      id: 1,
      title: 'Low Stock Alert',
      message: 'Sona Urea 46% (Batch 2020001) has only 20 bags left in Godown A.',
      time: '12m ago',
      type: 'warning',
      actionTab: 'Inventory'
    },
    {
      id: 2,
      title: 'Credit Limit Alert',
      message: 'Chaudhry Tariq outstanding balance is PKR 120,000 (80% of limit).',
      time: '1h ago',
      type: 'credit',
      actionTab: 'Credit (Khata)'
    },
    {
      id: 3,
      title: 'Daily Summary Ready',
      message: 'Today sales reached PKR 145,200. Daily Ledger & MIS ready for review.',
      time: '2h ago',
      type: 'info',
      actionTab: 'Reports'
    }
  ];

  const handleMarkAllRead = () => {
    setUnreadCount(0);
  };

  const userDisplayName = currentUser?.user_metadata?.full_name || currentUser?.email?.split('@')[0] || 'Shop Owner';
  const userEmail = currentUser?.email || 'owner@kationic.pk';

  return (
    <header className="flex items-center justify-between pb-5 pt-1 relative z-30">
      <div className="flex items-center gap-3">
        <h2 className="text-2xl font-bold text-slateText-dark tracking-tight">{title}</h2>
        {isSupabaseLive ? (
          <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100/80 text-forest-800 border border-emerald-300/60">
            <Database className="w-3.5 h-3.5 text-forest-700" />
            Supabase Connected
          </span>
        ) : (
          <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200/60">
            <span>Local Mock Mode (Add keys in .env.local)</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        {/* Messages / Support Quick Link */}
        <button
          onClick={() => onNavigateTab && onNavigateTab('Messaging')}
          title="WhatsApp Reminders & Messages"
          className="w-9 h-9 rounded-full bg-white border border-gray-200/80 flex items-center justify-center text-slate-600 hover:text-forest-800 hover:border-forest-600 transition-colors shadow-xs"
        >
          <MessageSquare className="w-4 h-4" />
        </button>

        {/* ========================================================
            NOTIFICATION (BELL) BUTTON & DROPDOWN
            ======================================================== */}
        <div className="relative" ref={notificationRef}>
          <button
            onClick={() => {
              setIsNotificationOpen(!isNotificationOpen);
              setIsProfileOpen(false);
            }}
            title="Notifications & Alerts"
            className={`relative w-9 h-9 rounded-full border flex items-center justify-center transition-colors shadow-xs ${
              isNotificationOpen
                ? 'bg-forest-50 border-forest-600 text-forest-800'
                : 'bg-white border-gray-200/80 text-slate-600 hover:text-forest-800 hover:border-forest-600'
            }`}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 text-white rounded-full text-[9px] font-black flex items-center justify-center ring-2 ring-white">
                {unreadCount}
              </span>
            )}
          </button>

          {isNotificationOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-gray-100 py-3 z-50 animate-in fade-in zoom-in-95">
              <div className="px-4 pb-2.5 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Notifications
                  </h4>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] font-semibold text-forest-700 hover:text-forest-900 transition-colors"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
                {notifications.map(n => (
                  <div
                    key={n.id}
                    onClick={() => {
                      if (onNavigateTab) onNavigateTab(n.actionTab);
                      setIsNotificationOpen(false);
                    }}
                    className="p-3.5 hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-3 text-xs"
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      n.type === 'warning'
                        ? 'bg-amber-100 text-amber-700'
                        : n.type === 'credit'
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-emerald-100 text-forest-800'
                    }`}>
                      {n.type === 'warning' && <AlertTriangle className="w-3.5 h-3.5" />}
                      {n.type === 'credit' && <CreditCard className="w-3.5 h-3.5" />}
                      {n.type === 'info' && <Package className="w-3.5 h-3.5" />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{n.title}</span>
                        <span className="text-[10px] text-slate-400">{n.time}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                        {n.message}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-2 border-t border-gray-100 text-center">
                <button
                  onClick={() => {
                    if (onNavigateTab) onNavigateTab('Reports');
                    setIsNotificationOpen(false);
                  }}
                  className="text-xs font-bold text-forest-700 hover:text-forest-900 transition-colors"
                >
                  View All Activity & Reports →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ========================================================
            USER PROFILE AVATAR & WORKING LOGOUT DROPDOWN
            ======================================================== */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => {
              setIsProfileOpen(!isProfileOpen);
              setIsNotificationOpen(false);
            }}
            title={userDisplayName}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all shadow-xs border ${
              isProfileOpen
                ? 'bg-forest-800 text-white border-forest-800 ring-2 ring-emerald-200'
                : 'bg-emerald-50 border-emerald-300/60 text-forest-800 hover:bg-emerald-100'
            }`}
          >
            <User className="w-4.5 h-4.5" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 py-2.5 z-50 animate-in fade-in zoom-in-95 text-xs">
              {/* User Header Info */}
              <div className="px-4 py-2 border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-forest-800 text-white font-bold flex items-center justify-center text-sm">
                    {userDisplayName.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-slate-900 truncate block">
                      {userDisplayName}
                    </span>
                    <span className="text-[11px] text-slate-400 truncate block">
                      {userEmail}
                    </span>
                  </div>
                </div>

                <div className="mt-2.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-forest-800 text-[10px] font-semibold border border-emerald-200/50">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Shop Owner • Kationic Store
                </div>
              </div>

              {/* Menu Links */}
              <div className="py-1">
                <button
                  onClick={() => {
                    if (onNavigateTab) onNavigateTab('Settings');
                    setIsProfileOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-2.5 text-slate-700 font-medium"
                >
                  <Settings className="w-4 h-4 text-slate-400" />
                  <span>Store Settings</span>
                </button>

                <button
                  onClick={() => {
                    if (onNavigateTab) onNavigateTab('Reports');
                    setIsProfileOpen(false);
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-2.5 text-slate-700 font-medium"
                >
                  <Shield className="w-4 h-4 text-slate-400" />
                  <span>Daily Ledger & MIS</span>
                </button>
              </div>

              {/* Working Logout Button */}
              <div className="pt-1 border-t border-gray-100">
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    if (onLogout) onLogout();
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-rose-50 text-rose-600 hover:text-rose-700 flex items-center gap-2.5 font-bold transition-colors"
                >
                  <LogOut className="w-4 h-4 text-rose-500" />
                  <span>Log Out of Kationic</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
