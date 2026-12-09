import React, { useState } from 'react';
import {
  Monitor,
  Laptop,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Receipt,
  BookOpen,
  Boxes,
  Cloud,
  Download,
  Zap,
  Printer,
  ChevronRight,
  Layers,
  Calendar,
  Lock,
  Smartphone,
  ExternalLink,
  Users,
  CreditCard,
  BarChart3,
  TrendingUp,
  FileText
} from 'lucide-react';
import { usePwaInstall } from '../../lib/usePwaInstall';
import { DesktopInstallModal } from './DesktopInstallModal';

interface LandingPageProps {
  onOpenAuth: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onOpenAuth }) => {
  const { isInstallable, isInstalled, platform, promptInstall } = usePwaInstall();
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);

  // Handle clicking Install Desktop App
  const handleInstallClick = async () => {
    if (isInstallable) {
      const installed = await promptInstall();
      if (!installed) {
        setIsInstallModalOpen(true);
      }
    } else {
      setIsInstallModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAF9] text-slate-800 font-sans selection:bg-emerald-100 selection:text-[#113E2C]">
      {/* ========================================================
          1. STICKY MINIMAL NAVBAR
          ======================================================== */}
      <header className="sticky top-0 z-40 bg-[#F8FAF9]/95 backdrop-blur-md border-b border-gray-200/80 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#113E2C] text-emerald-300 flex items-center justify-center shadow-xs">
              <Zap className="w-5 h-5 fill-emerald-400 text-emerald-400" />
            </div>
            <div>
              <span className="text-lg font-black tracking-tight text-slate-900 block leading-tight">
                Kationic
              </span>
              <span className="text-[10px] font-bold tracking-wider text-emerald-800 uppercase block -mt-0.5">
                Fertilizer POS & Credit Ledger
              </span>
            </div>
          </div>

          {/* Center Navigation Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
            <a
              href="#features"
              className="hover:text-[#113E2C] transition-colors py-1"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#113E2C] transition-colors py-1"
            >
              How It Works
            </a>
            <a
              href="#desktop-app"
              className="hover:text-[#113E2C] transition-colors py-1 flex items-center gap-1.5"
            >
              <span>Desktop App</span>
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-100 text-[#113E2C]">
                Windows / Mac
              </span>
            </a>
            <a
              href="#security"
              className="hover:text-[#113E2C] transition-colors py-1"
            >
              Enterprise Security
            </a>
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Install Desktop App Mini Button */}
            <button
              type="button"
              onClick={handleInstallClick}
              title="Install Kationic Desktop App"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200/90 hover:border-emerald-700/60 bg-white text-slate-700 hover:text-[#113E2C] text-xs font-semibold transition-all shadow-2xs"
            >
              <Monitor className="w-3.5 h-3.5 text-[#113E2C]" />
              <span>{isInstalled ? 'App Installed' : 'Install Desktop App'}</span>
            </button>

            {/* Sign In Button */}
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-gray-100 transition-colors"
            >
              Sign In
            </button>

            {/* Primary Get Started Button */}
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#113E2C] hover:bg-[#0c3626] active:scale-[0.98] text-white text-xs font-bold transition-all shadow-xs"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5 text-emerald-300" />
            </button>
          </div>
        </div>
      </header>

      {/* ========================================================
          2. ASYMMETRIC HERO SECTION
          ======================================================== */}
      <section className="relative pt-12 pb-20 sm:pt-16 sm:pb-28 overflow-hidden border-b border-gray-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Authoritative Copy & Direct Actions (col-span-6) */}
            <div className="lg:col-span-6 space-y-6">
              {/* Eyebrow Pill */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/70 text-xs font-bold text-[#113E2C]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                <span>Enterprise Agri-Input Retail & Distribution Platform</span>
              </div>

              {/* Main Headline */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-[1.15]">
                Point of Sale, Batch Inventory & Customer Credit Ledger for Agri-Input Retailers.
              </h1>

              {/* Concise Subheadline */}
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                Engineered specifically for fertilizer dealers and agricultural stockists.
                Track 50&nbsp;kg bag inventory by lot and expiry date, issue counter invoices in seconds,
                and maintain transparent customer credit balances with real-time cloud synchronization.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-6 py-3.5 rounded-2xl bg-[#113E2C] hover:bg-[#0c3626] active:scale-[0.98] text-white text-xs sm:text-sm font-bold transition-all shadow-md flex items-center gap-2 group"
                >
                  <span>Create Free Account</span>
                  <ArrowRight className="w-4 h-4 text-emerald-300 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="px-5 py-3.5 rounded-2xl border border-gray-300/80 hover:border-[#113E2C] bg-white text-slate-800 hover:text-[#113E2C] text-xs sm:text-sm font-bold transition-all shadow-2xs flex items-center gap-2"
                >
                  <Monitor className="w-4 h-4 text-[#113E2C]" />
                  <span>Install Desktop App</span>
                </button>
              </div>

              {/* Trust Badges / Specification Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-gray-200/80 text-xs text-slate-600">
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-900 block font-mono">100% Isolated</span>
                  <span className="text-[11px] text-slate-500">Row-Level Security</span>
                </div>
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-900 block font-mono">Windows & Mac</span>
                  <span className="text-[11px] text-slate-500">Standalone PWA</span>
                </div>
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-900 block font-mono">FEFO Lot Control</span>
                  <span className="text-[11px] text-slate-500">Expiry Tracking</span>
                </div>
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-900 block font-mono">Split Billing</span>
                  <span className="text-[11px] text-slate-500">Cash & Credit Split</span>
                </div>
              </div>
            </div>

            {/* Right Column: Crisp Static UI Showcase Card (col-span-6) */}
            <div className="lg:col-span-6">
              <div className="relative">
                {/* Visual Frame */}
                <div className="bg-white rounded-3xl border border-gray-200/90 shadow-xl overflow-hidden text-xs">
                  {/* Mock Window Top Bar */}
                  <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block"></span>
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block"></span>
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block"></span>
                      </div>
                      <span className="text-slate-400 text-[11px] font-mono ml-2 border-l border-slate-700 pl-3">
                        Terminal 01 • Counter POS
                      </span>
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950 text-emerald-300 border border-emerald-800/80 font-mono">
                      Sample Product Preview
                    </span>
                  </div>

                  {/* Terminal Header & Dealer Info */}
                  <div className="p-4 bg-slate-50/70 border-b border-gray-100 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 text-xs block">
                        Al-Hafiz Agri Distribution & Seed Counter
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono">
                        Session: Morning Shift • Verified Audit Mode
                      </span>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#113E2C] bg-emerald-100/70 px-2.5 py-1 rounded-lg">
                      85 Bags in Order
                    </span>
                  </div>

                  {/* Realistic Counter Cart Items */}
                  <div className="divide-y divide-gray-100 p-2">
                    {/* Item 1 */}
                    <div className="p-3 hover:bg-slate-50/50 transition-colors flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 text-xs block truncate">
                          Sona Urea (46% Prilled)
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono block">
                          Lot #2026101 • Exp: Dec 2028 • Godown A
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-slate-900 font-mono text-xs block">
                          PKR 147,500
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono">
                          50 Bags × PKR 2,950
                        </span>
                      </div>
                    </div>

                    {/* Item 2 */}
                    <div className="p-3 hover:bg-slate-50/50 transition-colors flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 text-xs block truncate">
                          Engro DAP (18:46:0 Granular)
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono block">
                          Lot #2026202 • Exp: Oct 2028 • Godown B
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-slate-900 font-mono text-xs block">
                          PKR 256,000
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono">
                          20 Bags × PKR 12,800
                        </span>
                      </div>
                    </div>

                    {/* Item 3 */}
                    <div className="p-3 hover:bg-slate-50/50 transition-colors flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 text-xs block truncate">
                          Sarsabz Nitrophos (22:20:0)
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono block">
                          Lot #2026303 • Exp: Sep 2028 • Godown A
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-bold text-slate-900 font-mono text-xs block">
                          PKR 104,250
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono">
                          15 Bags × PKR 6,950
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Calculations & Settlement Box */}
                  <div className="p-4 bg-gray-50/90 border-t border-gray-200/80 space-y-3">
                    <div className="space-y-1 text-slate-600 text-xs">
                      <div className="flex justify-between">
                        <span>Total 85 Bags Subtotal:</span>
                        <span className="font-mono font-semibold">PKR 507,750</span>
                      </div>
                      <div className="flex justify-between text-emerald-700">
                        <span>Trade Sowing Discount:</span>
                        <span className="font-mono font-semibold">- PKR 2,750</span>
                      </div>
                      <div className="flex justify-between text-slate-900 font-bold pt-1 border-t border-gray-200 text-sm">
                        <span>Net Payable:</span>
                        <span className="font-mono text-[#113E2C]">PKR 505,000</span>
                      </div>
                    </div>

                    {/* Split Payment Allocation Snapshot */}
                    <div className="p-3 bg-white rounded-2xl border border-gray-200/90 grid grid-cols-2 gap-3 text-xs">
                      <div className="border-r border-gray-100 pr-2">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                          Cash Collected
                        </span>
                        <span className="font-mono font-black text-emerald-700 text-sm">
                          PKR 305,000
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Physical Counter Cash</span>
                      </div>
                      <div className="pl-1">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                          Credit Extended
                        </span>
                        <span className="font-mono font-black text-amber-700 text-sm">
                          PKR 200,000
                        </span>
                        <span className="text-[10px] text-slate-500 block truncate mt-0.5">
                          Farmer: Ch. Munir Ahmad
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          3. CORE SYSTEM MODULES (CLEAN 2x2 BENTO GRID)
          ======================================================== */}
      <section id="features" className="py-20 sm:py-28 bg-white border-b border-gray-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="max-w-3xl mb-14">
            <span className="text-xs font-bold text-[#113E2C] uppercase tracking-wider block mb-2">
              Core System Architecture
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
              Engineered for Counter Speed, Accurate Stock & Zero Debt Leakage.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
              Every feature is built around the day-to-day realities of agricultural retail—handling bulk bag volumes,
              managing customer debt across crop cycles, and auditing warehouse inventory with zero discrepancies.
            </p>
          </div>

          {/* 2x2 Bento Grid with crisp 1px borders */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Module 1: Counter POS & Billing */}
            <div className="p-8 rounded-3xl bg-[#F8FAF9] border border-gray-200/90 shadow-2xs hover:border-gray-300 transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#113E2C] text-emerald-300 flex items-center justify-center shadow-xs">
                  <Receipt className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                    Counter POS & Multi-Bill Invoicing
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    Designed for peak seasonal rush hours. Manage multiple customer bills simultaneously with instant tab switching.
                    Automatically calculate total bags and rate-per-bag line totals with flexible trade discount controls.
                  </p>
                </div>
              </div>

              {/* Module Feature List */}
              <div className="pt-4 border-t border-gray-200/80 space-y-2 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Instant split billing: allocate cash paid vs customer credit extended</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Thermal receipt and clean A4 official tax invoice generation</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Simultaneous multi-tab counter counters to handle parallel walk-in farmers</span>
                </div>
              </div>
            </div>

            {/* Module 2: Customer Credit Ledger */}
            <div className="p-8 rounded-3xl bg-[#F8FAF9] border border-gray-200/90 shadow-2xs hover:border-gray-300 transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-600 text-amber-50 flex items-center justify-center shadow-xs">
                  <BookOpen className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                    Customer Credit Ledger & Receivables
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    Eliminate dispute risks with transparent, account-wise customer ledgers.
                    Enforce credit limits, record partial settlement receipts on the spot, and generate itemized statement histories.
                  </p>
                </div>
              </div>

              {/* Module Feature List */}
              <div className="pt-4 border-t border-gray-200/80 space-y-2 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Real-time running balances updated immediately upon invoice creation</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Credit threshold alarms prevent extending credit beyond authorized caps</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>1-Click payment settlement modal for counter cash and bank transfers</span>
                </div>
              </div>
            </div>

            {/* Module 3: Batch & Stock Control */}
            <div className="p-8 rounded-3xl bg-[#F8FAF9] border border-gray-200/90 shadow-2xs hover:border-gray-300 transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-slate-900 text-emerald-400 flex items-center justify-center shadow-xs">
                  <Boxes className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                    Batch & FEFO Stock Management
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    Track every fertilizer batch from warehouse intake to final farm dispatch.
                    First-Expired-First-Out (FEFO) engine prioritizes older lots to prevent expiry losses,
                    while automatic alarms flag stock dipping below safe operating thresholds.
                  </p>
                </div>
              </div>

              {/* Module Feature List */}
              <div className="pt-4 border-t border-gray-200/80 space-y-2 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Itemized lot numbers, manufacturer expiry dates, and godown storage zones</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Automated stock deduction triggered instantly upon checkout completion</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>CSV bulk import and inline multi-batch price updates in one click</span>
                </div>
              </div>
            </div>

            {/* Module 4: Real-Time Cloud Sync */}
            <div className="p-8 rounded-3xl bg-[#F8FAF9] border border-gray-200/90 shadow-2xs hover:border-gray-300 transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-800 text-white flex items-center justify-center shadow-xs">
                  <Cloud className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                    Real-Time Cloud Sync & Multi-Device Access
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    Operate seamlessly from your counter laptop during daytime trading, and monitor daily revenue,
                    inventory balances, and credit recoveries from your smartphone or tablet from anywhere in the world.
                  </p>
                </div>
              </div>

              {/* Module Feature List */}
              <div className="pt-4 border-t border-gray-200/80 space-y-2 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Built on Supabase PostgreSQL with strict Row-Level Security</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Continuous automated cloud backups eliminate on-premise hardware failure risks</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>Instant synchronization between counter PCs and mobile owner dashboards</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          4. HOW IT WORKS (3 NUMBERED HORIZONTAL STEPS)
          ======================================================== */}
      <section id="how-it-works" className="py-20 sm:py-28 bg-[#F8FAF9] border-b border-gray-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="max-w-2xl mb-16">
            <span className="text-xs font-bold text-[#113E2C] uppercase tracking-wider block mb-2">
              Implementation Flow
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
              Operational in 3 Simple Steps.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-3">
              No lengthy enterprise installations or complex server configurations. Start running counter sales immediately.
            </p>
          </div>

          {/* 3 Horizontal Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Step 1 */}
            <div className="bg-white p-7 rounded-3xl border border-gray-200/90 shadow-2xs relative space-y-4">
              <span className="text-3xl font-black font-mono text-[#113E2C] block">
                01
              </span>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Sign in with Google or Email
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Authenticate in seconds using Google OAuth or your store email.
                Your isolated multi-tenant database is provisioned instantly with zero server setup.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-white p-7 rounded-3xl border border-gray-200/90 shadow-2xs relative space-y-4">
              <span className="text-3xl font-black font-mono text-[#113E2C] block">
                02
              </span>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Configure Stock & Pricing
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Add incoming fertilizer batches (Urea, DAP, NP, SOP), standard bag counts, purchase costs, and customer credit caps.
                Upload existing stock in seconds via CSV.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-white p-7 rounded-3xl border border-gray-200/90 shadow-2xs relative space-y-4">
              <span className="text-3xl font-black font-mono text-[#113E2C] block">
                03
              </span>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                Process Sales & Credit
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Scan barcodes or select items from inventory, split payment between cash and credit ledger,
                print formal invoices, and track live receivables turnover.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          5. LAPTOP & PC DESKTOP APP SECTION (PWA WINDOWS & MAC)
          ======================================================== */}
      <section id="desktop-app" className="py-20 sm:py-28 bg-white border-b border-gray-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-[#113E2C] rounded-3xl p-8 sm:p-12 text-white relative overflow-hidden shadow-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Copy (col-span-7) */}
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-900/60 border border-emerald-600/40 text-xs font-bold text-emerald-300">
                  <Monitor className="w-3.5 h-3.5" />
                  <span>Desktop Application Mode</span>
                </div>

                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
                  Install Kationic Directly onto Your Counter Laptop or Store PC.
                </h2>

                <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed max-w-xl">
                  Run Kationic as a clean, standalone desktop application on Windows 10/11 or macOS.
                  Enjoy full-screen counter billing without browser URL bars, accidental tab closures, or distracting navigation controls.
                </p>

                {/* Highlights Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-emerald-100">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Pins to Windows Taskbar & Mac Dock</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>USB / Bluetooth Barcode Scanner Ready</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Instant Launch with Cached Shell</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Continuous Real-Time Cloud Sync</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-4 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="px-6 py-3.5 rounded-2xl bg-white hover:bg-emerald-50 active:scale-[0.98] text-[#113E2C] text-xs sm:text-sm font-black transition-all shadow-md flex items-center gap-2.5"
                  >
                    <Download className="w-4 h-4 text-[#113E2C]" />
                    <span>{isInstalled ? 'Desktop App Installed' : 'Install Desktop App (PWA)'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsInstallModalOpen(true)}
                    className="px-4 py-3 rounded-2xl text-xs font-bold text-emerald-200 hover:text-white underline-offset-4 hover:underline transition-colors"
                  >
                    View Installation Guide →
                  </button>
                </div>
              </div>

              {/* Right Mini Graphic (col-span-5) */}
              <div className="lg:col-span-5">
                <div className="bg-slate-900/90 rounded-2xl border border-emerald-500/30 p-5 text-xs font-mono space-y-3 shadow-inner">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800 pb-2">
                    <span className="flex items-center gap-1.5 text-emerald-400">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                      Desktop Service Worker
                    </span>
                    <span>Ready</span>
                  </div>

                  <div className="space-y-1.5 text-[11px] text-slate-300">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Manifest:</span>
                      <span className="text-emerald-300">standalone (Windows / macOS)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Cache Strategy:</span>
                      <span className="text-slate-200">Static Shell Cache</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Database Layer:</span>
                      <span className="text-amber-300">Live Network (Zero Stale Data)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Hardware Access:</span>
                      <span className="text-slate-200">Thermal Printer & Scanner</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800 text-[10px] text-slate-400 text-center">
                    Compatible with Chrome 90+, Edge 90+, and macOS Sonoma+
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          6. ENTERPRISE SECURITY & ISOLATION SECTION
          ======================================================== */}
      <section id="security" className="py-20 sm:py-24 bg-[#F8FAF9] border-b border-gray-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-white rounded-3xl border border-gray-200/90 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-[#113E2C] flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                Row-Level Security (RLS)
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Database-level policies ensure your business records, inventory lots, and customer ledger balances
                can never be queried or altered by any other dealer or account.
              </p>
            </div>

            <div className="p-6 bg-white rounded-3xl border border-gray-200/90 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                Financial Audit Trail
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Every counter invoice, stock adjustment, and customer repayment is logged with timestamped integrity
                so your physical cash matches your ledger daily.
              </p>
            </div>

            <div className="p-6 bg-white rounded-3xl border border-gray-200/90 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center">
                <Smartphone className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                WhatsApp & SMS Reminders
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Send professional credit balance summaries and seasonal fresh fertilizer arrival notices
                directly to farmers via standard messaging protocols.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================
          7. CLEAN MINIMAL FOOTER
          ======================================================== */}
      <footer className="bg-white py-14 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 pb-10 border-b border-gray-100">
            {/* Brand Summary */}
            <div className="space-y-2 max-w-sm">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#113E2C] text-emerald-400 flex items-center justify-center">
                  <Zap className="w-4 h-4 fill-emerald-400 text-emerald-400" />
                </div>
                <span className="text-base font-black tracking-tight text-slate-900">
                  Kationic
                </span>
              </div>
              <p className="text-slate-500 text-xs leading-relaxed">
                The dedicated point of sale, batch inventory control, and customer credit ledger platform
                built for agricultural retailers and fertilizer stockists.
              </p>
            </div>

            {/* Quick Links */}
            <div className="flex flex-wrap items-center gap-6 font-semibold text-slate-600 text-xs">
              <a href="#features" className="hover:text-[#113E2C] transition-colors">
                Features
              </a>
              <a href="#how-it-works" className="hover:text-[#113E2C] transition-colors">
                How It Works
              </a>
              <a href="#desktop-app" className="hover:text-[#113E2C] transition-colors">
                Desktop App
              </a>
              <a href="#security" className="hover:text-[#113E2C] transition-colors">
                Security
              </a>
              <button
                type="button"
                onClick={onOpenAuth}
                className="text-[#113E2C] hover:underline font-bold"
              >
                Sign In
              </button>
            </div>
          </div>

          {/* Bottom Copyright & Tech Note */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-400">
            <span>
              © {new Date().getFullYear()} Kationic. Standard International Commercial Agri-ERP. All rights reserved.
            </span>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Multi-Tenant Architecture Active</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Desktop App Step-by-Step Installation Modal */}
      <DesktopInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        defaultPlatform={platform}
      />
    </div>
  );
};
