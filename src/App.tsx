import { AppProvider, useApp } from '@/store/AppContext';
import { Layout } from '@/components/Layout';
import { Spinner } from '@/components/ui';
import { LoginPage } from '@/pages/Login';
import { DashboardPage } from '@/pages/Dashboard';
import { SalesBackpage, StockBackpage, LowStockBackpage, CreditBackpage } from '@/pages/dash/Backpages';
import { InventoryPage } from '@/pages/Inventory';
import { POSPage } from '@/pages/POS';
import { CreditPage } from '@/pages/Credit';
import { CustomersPage, CustomerDetailPage } from '@/pages/Customers';
import { MessagingPage } from '@/pages/Messaging';
import { ReportsPage } from '@/pages/Reports';
import { DailyMisPage } from '@/pages/DailyMis';
import { SettingsPage } from '@/pages/Settings';
import { useEffect } from 'react';

function Splash() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-sage">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-2xl font-extrabold text-white">
          K
        </div>
        <p className="text-sm font-bold text-slate-700">Kationic — Fertilizer &amp; Agri-Retail Suite</p>
        <Spinner className="py-6" />
      </div>
    </div>
  );
}

function RouteView() {
  const { route } = useApp();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route.name, route.customerId]);

  switch (route.name) {
    case 'dashboard':
      return <DashboardPage />;
    case 'dash-sales':
      return <SalesBackpage />;
    case 'dash-stock':
      return <StockBackpage />;
    case 'dash-lowstock':
      return <LowStockBackpage />;
    case 'dash-credit':
      return <CreditBackpage />;
    case 'inventory':
      return <InventoryPage />;
    case 'pos':
      return <POSPage />;
    case 'credit':
      return <CreditPage />;
    case 'customers':
      return <CustomersPage />;
    case 'customer-detail':
      return <CustomerDetailPage />;
    case 'messaging':
      return <MessagingPage />;
    case 'reports':
      return <ReportsPage />;
    case 'daily-mis':
      return <DailyMisPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <DashboardPage />;
  }
}

function Shell() {
  const { authReady, session } = useApp();
  if (!authReady) return <Splash />;
  if (!session) return <LoginPage />;
  return (
    <Layout>
      <RouteView />
    </Layout>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
