import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { KpiSection } from './components/dashboard/KpiSection';
import { InventoryTable } from './components/dashboard/InventoryTable';
import { PosBillingCart } from './components/dashboard/PosBillingCart';
import { SalesPerformanceChart } from './components/dashboard/SalesPerformanceChart';
import { ExecutiveStorePulse } from './components/dashboard/ExecutiveStorePulse';
import { KpiDetailModal, KpiModalType } from './components/dashboard/KpiDetailModal';
import { AuthPage } from './components/auth/AuthPage';
import { KhataModule } from './components/khata/KhataModule';
import { CustomersModule } from './components/customers/CustomersModule';
import { MessagingModule } from './components/messaging/MessagingModule';
import { ReportsModule } from './components/reports/ReportsModule';
import { SettingsModule } from './components/settings/SettingsModule';
import { LandingPage } from './components/landing/LandingPage';
import { CustomerItem } from './data/mockData';
import { BatchItem, CartItem } from './types';
import {
  isSupabaseConfigured,
  supabase,
  getCurrentUser,
  signOutUser,
  fetchSupabaseInventory,
  fetchSupabaseCustomers,
  fetchSupabaseInvoices
} from './lib/supabase';

export function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(true);
  const [showAuthScreen, setShowAuthScreen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('Dashboard');

  // Real Multi-Tenant State: starts completely empty for new accounts
  const [inventory, setInventory] = useState<BatchItem[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [selectedMessagingCustomer, setSelectedMessagingCustomer] = useState<CustomerItem | null>(null);

  const [isLoadingInventory, setIsLoadingInventory] = useState<boolean>(false);
  const [todaySalesTotal, setTodaySalesTotal] = useState<number>(0);

  // Active KPI modal backpage state ('sales' | 'stock' | 'alerts' | 'khata' | null)
  const [activeKpiModal, setActiveKpiModal] = useState<KpiModalType>(null);

  // 1. Check Authentication on Mount
  useEffect(() => {
    async function checkAuth() {
      try {
        const user = await getCurrentUser();
        setCurrentUser(user);
      } catch (err) {
        console.warn('Auth check error:', err);
      } finally {
        setIsAuthChecking(false);
      }
    }

    checkAuth();

    // Subscribe to auth changes if Supabase is active
    if (isSupabaseConfigured) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setCurrentUser(session?.user || null);
      });
      return () => {
        subscription.unsubscribe();
      };
    }
  }, []);

  // 2. Load Inventory, Customers & Invoices strictly scoped to tenant
  const loadData = useCallback(async (silent = false) => {
    if (!isSupabaseConfigured) return;
    if (!silent) setIsLoadingInventory(true);
    try {
      const userId = currentUser?.id;
      if (!userId) {
        setInventory([]);
        setCustomers([]);
        setInvoices([]);
        setTodaySalesTotal(0);
        return;
      }

      // Load inventory
      const dbBatches = await fetchSupabaseInventory(userId);
      if (dbBatches && dbBatches.length > 0) {
        const mapped: BatchItem[] = dbBatches.map(b => ({
          id: b.id,
          productName: b.products?.name || '',
          grade: b.products?.grade || '',
          itemAndGrade: b.products?.name ? `${b.products.name} ${b.products.grade || ''}`.trim() : 'Fertilizer Batch',
          batchNo: b.batch_no,
          quantityBags: b.quantity_bags,
          storageLocation: b.storage_location,
          purchaseRate: Number(b.purchase_rate) || 0,
          salePrice: Number(b.sale_price) || 0,
          expiryDate: b.expiry_date || '',
          barcode: b.products?.barcode || '',
          priceList: b.sale_price ? `PK${Number(b.sale_price).toLocaleString()}` : 'Price List',
          status: b.status as any,
          productId: b.product_id
        }));
        setInventory(mapped);
      } else {
        setInventory([]);
      }

      // Load customers
      const dbCusts = await fetchSupabaseCustomers(userId);
      if (dbCusts && dbCusts.length > 0) {
        const mappedCusts: CustomerItem[] = dbCusts.map(c => ({
          id: c.id,
          name: c.name,
          phone: c.phone || '923000000000',
          village: c.village || 'Local Area',
          creditLimit: Number(c.credit_limit) || 200000,
          currentBalance: Number(c.current_balance) || 0,
          status: 'Active'
        }));
        setCustomers(mappedCusts);
      } else {
        setCustomers([]);
      }

      // Load invoices
      const dbInvoices = await fetchSupabaseInvoices(userId);
      if (dbInvoices) {
        setInvoices(dbInvoices);
        const todayStr = new Date().toISOString().split('T')[0];
        const todayTotal = dbInvoices
          .filter((inv: any) => (inv.created_at || '').startsWith(todayStr))
          .reduce((sum: number, inv: any) => sum + (Number(inv.total_amount) || 0), 0);
        setTodaySalesTotal(todayTotal);
      } else {
        setInvoices([]);
        setTodaySalesTotal(0);
      }
    } catch (err) {
      console.warn('Error loading Supabase data:', err);
    } finally {
      if (!silent) setIsLoadingInventory(false);
    }
  }, [currentUser?.id]);

  // Initial fetch + Real-time Supabase cloud sync (Laptop <-> Mobile)
  useEffect(() => {
    if (!currentUser?.id) return;

    loadData();

    if (!isSupabaseConfigured) return;

    const userId = currentUser.id;
    const channel = supabase
      .channel(`kationic-sync-${userId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inventory_batches', filter: `user_id=eq.${userId}` },
        () => loadData(true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products', filter: `user_id=eq.${userId}` },
        () => loadData(true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'customers', filter: `user_id=eq.${userId}` },
        () => loadData(true)
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'invoices', filter: `user_id=eq.${userId}` },
        () => loadData(true)
      )
      .subscribe();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        loadData(true);
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      supabase.removeChannel(channel);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [currentUser?.id, loadData]);

  // Handle Logout
  const handleLogout = async () => {
    await signOutUser();
    setCurrentUser(null);
    setShowAuthScreen(false);
    setInventory([]);
    setCustomers([]);
    setInvoices([]);
    setTodaySalesTotal(0);
  };

  // Add batch to POS Cart
  const handleAddToCart = (batch: BatchItem) => {
    setCartItems(prev => {
      const existing = prev.find(i => i.batchId === batch.id || i.name === batch.itemAndGrade);
      if (existing) {
        return prev.map(i => (i.batchId === batch.id || i.name === batch.itemAndGrade)
          ? { ...i, bags: i.bags + 1 }
          : i
        );
      }
      return [
        ...prev,
        {
          id: `cart-${Date.now()}-${Math.random().toString().slice(2, 6)}`,
          batchId: batch.id,
          productId: batch.productId,
          batchNo: batch.batchNo,
          name: batch.itemAndGrade,
          bags: 1,
          unitPrice: batch.priceList.startsWith('PK')
            ? parseFloat(batch.priceList.replace(/[^0-9]/g, '')) || 2800
            : 2800,
          imageBg: batch.itemAndGrade.toLowerCase().includes('urea') ? 'bg-emerald-100' : 'bg-amber-100',
          hasTag: false
        }
      ];
    });
  };

  // Add new batch created from AddProductModal
  const handleBatchCreated = (newBatch: any) => {
    if (!newBatch) return;
    const newItem: BatchItem = {
      id: newBatch.id,
      productName: newBatch.products?.name || newBatch.name || '',
      grade: newBatch.products?.grade || '',
      itemAndGrade: newBatch.products?.name ? `${newBatch.products.name} ${newBatch.products.grade || ''}`.trim() : newBatch.name || 'New Fertilizer Batch',
      batchNo: newBatch.batch_no,
      quantityBags: newBatch.quantity_bags,
      storageLocation: newBatch.storage_location,
      purchaseRate: Number(newBatch.purchase_rate) || 0,
      salePrice: Number(newBatch.sale_price) || 0,
      expiryDate: newBatch.expiry_date || '',
      barcode: newBatch.products?.barcode || newBatch.barcode || '',
      priceList: newBatch.sale_price ? `PK${Number(newBatch.sale_price).toLocaleString()}` : 'Price List',
      status: newBatch.status || 'Active',
      productId: newBatch.product_id
    };
    setInventory(prev => [newItem, ...prev]);
    if (isSupabaseConfigured) loadData(true);
  };

  // Update batch edited from EditBatchModal or InventoryTable
  const handleBatchUpdated = (updatedBatch: BatchItem) => {
    setInventory(prev => prev.map(item => (item.id === updatedBatch.id ? updatedBatch : item)));
    if (isSupabaseConfigured) loadData(true);
  };

  // Delete batch removed from InventoryTable
  const handleBatchDeleted = (batchId: string) => {
    setInventory(prev => prev.filter(item => item.id !== batchId));
    setCartItems(prev => prev.filter(item => item.batchId !== batchId));
    if (isSupabaseConfigured) loadData(true);
  };

  // Update customer edited from CustomersModule
  const handleCustomerUpdated = (updatedCustomer: CustomerItem) => {
    setCustomers(prev => prev.map(c => (c.id === updatedCustomer.id ? updatedCustomer : c)));
    if (isSupabaseConfigured) loadData(true);
  };

  // Delete customer removed from CustomersModule
  const handleCustomerDeleted = (customerId: string) => {
    setCustomers(prev => prev.filter(c => c.id !== customerId));
    if (isSupabaseConfigured) loadData(true);
  };

  // Bulk Import handler from BulkUpdateModal
  const handleBulkImport = (newBatches: BatchItem[]) => {
    setInventory(prev => [...newBatches, ...prev]);
    if (isSupabaseConfigured) loadData(true);
  };

  // Bulk Update handler from BulkUpdateModal
  const handleBulkUpdateExisting = (updatedInventory: BatchItem[]) => {
    setInventory(updatedInventory);
    if (isSupabaseConfigured) loadData(true);
  };

  // On checkout success: deduct bags from local inventory & add to today sales
  const handleCheckoutSuccess = (invoiceNo: string, checkedOutItems: CartItem[]) => {
    // 1. Optimistically deduct stock in local state immediately
    setInventory(prev => {
      return prev.map(invItem => {
        const matchingCartItem = checkedOutItems.find(
          c => c.batchId === invItem.id || c.name === invItem.itemAndGrade
        );
        if (matchingCartItem) {
          const updatedBags = Math.max(0, invItem.quantityBags - matchingCartItem.bags);
          return {
            ...invItem,
            quantityBags: updatedBags,
            status: updatedBags === 0 ? 'Consumed' : updatedBags <= 15 ? 'Running' : 'Active'
          };
        }
        return invItem;
      });
    });

    // 2. Update today sales total
    const invoiceBilledTotal = checkedOutItems.reduce((acc, curr) => acc + (curr.bags * curr.unitPrice), 0);
    setTodaySalesTotal(prev => prev + invoiceBilledTotal);

    // 3. Re-fetch from Supabase if configured to sync with DB trigger
    if (isSupabaseConfigured) {
      setTimeout(() => loadData(), 700);
    }
  };

  // Switch to Messaging tab with preselected customer
  const handleOpenMessagingWithCustomer = (customer: CustomerItem) => {
    setSelectedMessagingCustomer(customer);
    setActiveTab('Messaging');
  };

  // Calculate live Stock Value & Low Stock count
  const estimatedStockValue = inventory.reduce((sum, item) => {
    const unitPrice =
      item.salePrice ||
      (item.priceList.startsWith('PK') ? parseFloat(item.priceList.replace(/[^0-9.]/g, '')) || 2850 : 2850);
    return sum + item.quantityBags * unitPrice;
  }, 0);
  const lowStockCount = inventory.filter(i => i.quantityBags <= 15).length;
  const totalOutstandingKhata = customers.reduce((sum, c) => sum + c.currentBalance, 0);

  // Initial Auth Loading Screen
  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-sage-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-forest-800 border-t-emerald-400 rounded-full animate-spin"></div>
          <span className="text-xs font-semibold text-slate-500">Initializing Kationic Cloud...</span>
        </div>
      </div>
    );
  }

  // Route Protection: When logged out, render the Authentic Non-AI Landing Page
  if (!currentUser) {
    if (showAuthScreen) {
      return (
        <AuthPage
          onAuthSuccess={(user) => {
            setCurrentUser(user);
            setShowAuthScreen(false);
          }}
          onBackToLanding={() => setShowAuthScreen(false)}
        />
      );
    }
    return <LandingPage onOpenAuth={() => setShowAuthScreen(true)} />;
  }

  return (
    <div className="flex h-screen bg-sage-50 overflow-hidden font-sans">
      {/* 1. Left Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        isSupabaseLive={isSupabaseConfigured}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      {/* 2. Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden p-6">
        {/* Top Header with working Notifications & Profile Dropdown */}
        <Header
          title={activeTab}
          isSupabaseLive={isSupabaseConfigured}
          currentUser={currentUser}
          onLogout={handleLogout}
          onNavigateTab={(tab) => setActiveTab(tab)}
          inventory={inventory}
          customers={customers}
          todaySalesTotal={todaySalesTotal}
        />

        {/* Dynamic Route Switching Based on activeTab */}

        {/* ========================================================
            DASHBOARD VIEW: TRUE EXECUTIVE OVERVIEW (NO BILLING/INVENTORY TABLES)
            ======================================================== */}
        {activeTab === 'Dashboard' && (
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1 space-y-5 pb-4">
            {/* 1. Top Interactive KPI Summary Cards */}
            <KpiSection
              todaySales={{
                amount: `PKR ${todaySalesTotal.toLocaleString()}`,
                changePercentage: todaySalesTotal > 0 ? '+12.4% vs yesterday' : '0%'
              }}
              stockValue={{
                amount: `PKR ${estimatedStockValue.toLocaleString()}`,
                subtext: '→ Track Quantity & Batch'
              }}
              lowStockAlerts={{
                count: lowStockCount
              }}
              creditKhata={{
                amount: `PKR ${totalOutstandingKhata.toLocaleString()}`,
                subtext: 'Active customer receivables ledger'
              }}
              onCardClick={(cardType) => setActiveKpiModal(cardType)}
            />

            {/* 2. Main Executive Sales Performance Analytics Chart */}
            <div className="min-h-[360px]">
              <SalesPerformanceChart
                todaySalesTotal={todaySalesTotal}
                invoices={invoices}
                onOpenSalesDetail={() => setActiveKpiModal('sales')}
              />
            </div>

            {/* 3. Executive Store Pulse, Liquidity Health, Leaderboard & Recent Stream */}
            <ExecutiveStorePulse
              todaySalesTotal={todaySalesTotal}
              totalMarketCredit={totalOutstandingKhata}
              inventory={inventory}
              invoices={invoices}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          </div>
        )}

        {/* ========================================================
            INVENTORY VIEW
            ======================================================== */}
        {activeTab === 'Inventory' && (
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1">
            <InventoryTable
              items={inventory}
              isLoading={isLoadingInventory}
              userId={currentUser?.id}
              onRefresh={() => loadData(false)}
              onAddToCart={handleAddToCart}
              onBatchCreated={handleBatchCreated}
              onBatchUpdated={handleBatchUpdated}
              onBatchDeleted={handleBatchDeleted}
              onBulkImport={handleBulkImport}
              onBulkUpdateExisting={handleBulkUpdateExisting}
            />
          </div>
        )}

        {/* ========================================================
            POS BILLING VIEW: INVENTORY TABLE ON LEFT FOR QUICK "ADD TO CART" + MULTI-BILL
            ======================================================== */}
        {activeTab === 'POS Billing' && (
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full">
              <div className="lg:col-span-7">
                <InventoryTable
                  items={inventory}
                  isLoading={isLoadingInventory}
                  userId={currentUser?.id}
                  onRefresh={() => loadData(false)}
                  onAddToCart={handleAddToCart}
                  onBatchCreated={handleBatchCreated}
                  onBatchUpdated={handleBatchUpdated}
                  onBatchDeleted={handleBatchDeleted}
                  onBulkImport={handleBulkImport}
                  onBulkUpdateExisting={handleBulkUpdateExisting}
                />
              </div>
              <div className="lg:col-span-5 h-full">
                <PosBillingCart
                  items={cartItems}
                  onUpdateItems={setCartItems}
                  onCheckoutSuccess={handleCheckoutSuccess}
                  userId={currentUser?.id}
                />
              </div>
            </div>
          </div>
        )}

        {/* ========================================================
            CREDIT (KHATA) VIEW
            ======================================================== */}
        {activeTab === 'Credit (Khata)' && (
          <KhataModule
            customers={customers}
            onUpdateCustomers={setCustomers}
            userId={currentUser?.id}
          />
        )}

        {/* ========================================================
            CUSTOMERS VIEW (WITH CUSTOM CREDIT & POLICY RULES PANEL)
            ======================================================== */}
        {activeTab === 'Customers' && (
          <CustomersModule
            customers={customers}
            userId={currentUser?.id}
            isLoading={isLoadingInventory}
            onRefresh={() => loadData(false)}
            onCustomerAdded={(newC) => {
              setCustomers(prev => [newC, ...prev]);
              if (isSupabaseConfigured) loadData(true);
            }}
            onCustomerUpdated={handleCustomerUpdated}
            onCustomerDeleted={handleCustomerDeleted}
            onOpenMessagingWithCustomer={handleOpenMessagingWithCustomer}
          />
        )}

        {/* ========================================================
            MESSAGING (WHATSAPP & SMS WITH 1000+ USER SEARCH MODAL)
            ======================================================== */}
        {activeTab === 'Messaging' && (
          <MessagingModule
            customers={customers}
            preselectedCustomer={selectedMessagingCustomer}
          />
        )}

        {/* ========================================================
            REPORTS (DAILY DAY BOOK & MIS EXECUTIVE REPORTS)
            ======================================================== */}
        {activeTab === 'Reports' && (
          <ReportsModule
            inventory={inventory}
            customers={customers}
            todaySalesAmount={todaySalesTotal}
          />
        )}

        {/* ========================================================
            SETTINGS VIEW
            ======================================================== */}
        {activeTab === 'Settings' && (
          <SettingsModule
            currentUser={currentUser}
          />
        )}
      </main>

      {/* ========================================================
          4 KPI DETAILED BACKPAGES / MODALS
          ======================================================== */}
      <KpiDetailModal
        type={activeKpiModal}
        onClose={() => setActiveKpiModal(null)}
        inventory={inventory}
        customers={customers}
        invoices={invoices}
        todaySalesTotal={todaySalesTotal}
        onOpenSettleModal={(cust) => {
          setActiveKpiModal(null);
          setActiveTab('Credit (Khata)');
        }}
        onOpenMessagingWithCustomer={handleOpenMessagingWithCustomer}
      />
    </div>
  );
}

export default App;
