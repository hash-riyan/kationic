import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createRepo, type DataRepo } from '@/lib/db/repo';
import { isSupabaseConfigured, sbSignIn, sbSignOut, sbSignUp, supabase } from '@/lib/supabaseClient';
import { buildSampleDataset } from '@/lib/sampleData';
import {
  DEFAULT_SETTINGS,
  type Customer,
  type InventoryBatch,
  type Invoice,
  type MessageLog,
  type Payment,
  type Route,
  type SessionInfo,
  type StoreSettings,
  type ToastItem,
  type ToastVariant,
} from '@/lib/types';
import { uuid } from '@/lib/utils';

export const DEMO_USER_ID = 'demo-owner';
export const DEMO_EMAIL = 'owner@kationic.store';
const DEMO_SESSION_KEY = 'kationic.demo.session';

interface AppContextValue {
  session: SessionInfo | null;
  authReady: boolean;
  loading: boolean;
  supabaseConfigured: boolean;
  settings: StoreSettings;
  batches: InventoryBatch[];
  customers: Customer[];
  invoices: Invoice[];
  payments: Payment[];
  messages: MessageLog[];
  route: Route;
  toasts: ToastItem[];
  navigate(route: Route): void;
  back(): void;
  toast(message: string, variant?: ToastVariant): void;
  dismissToast(id: string): void;
  signIn(email: string, password: string): Promise<string | null>;
  signUp(email: string, password: string): Promise<string | null>;
  loginDemo(): void;
  logout(): Promise<void>;
  saveSettings(s: StoreSettings): Promise<void>;
  addBatch(b: InventoryBatch): Promise<void>;
  updateBatch(b: InventoryBatch): Promise<void>;
  deleteBatch(id: string): Promise<void>;
  adjustAllPrices(delta: number): Promise<number>;
  addCustomer(c: Customer): Promise<void>;
  updateCustomer(c: Customer): Promise<void>;
  deleteCustomer(id: string): Promise<void>;
  completeSale(inv: Invoice, deltas: Array<{ id: string; newQty: number }>, customerId: string | null, newBalance: number | undefined): Promise<void>;
  settlePayment(p: Payment, customerId: string, newBalance: number): Promise<void>;
  logMessage(m: MessageLog): Promise<void>;
  importSampleData(): Promise<void>;
  canImportSample: boolean;
  customerById(id: string): Customer | undefined;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<StoreSettings>({ ...DEFAULT_SETTINGS });
  const [batches, setBatches] = useState<InventoryBatch[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [messages, setMessages] = useState<MessageLog[]>([]);
  const [route, setRoute] = useState<Route>({ name: 'dashboard' });
  const historyRef = useRef<Route[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const loadedFor = useRef<string | null>(null);

  const repo = useMemo<DataRepo | null>(() => {
    if (!session) return null;
    return createRepo(session.userId, session.live);
  }, [session?.userId, session?.live]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Auth bootstrap ----------
  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getSession().then(({ data }) => {
        const u = data.session?.user;
        if (u && u.email) {
          setSession({ userId: u.id, email: u.email, live: true });
        } else {
          setSession(null);
        }
        setAuthReady(true);
      });
      const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
        const u = s?.user;
        setSession(u && u.email ? { userId: u.id, email: u.email, live: true } : null);
      });
      return () => {
        sub.subscription.unsubscribe();
      };
    }
    // Offline / not configured: resume local demo if previously opened.
    if (localStorage.getItem(DEMO_SESSION_KEY) === '1') {
      setSession({ userId: DEMO_USER_ID, email: DEMO_EMAIL, live: false });
    }
    setAuthReady(true);
    return undefined;
  }, []);

  // ---------- Data bootstrap ----------
  const refreshAll = useCallback(
    async (r: DataRepo) => {
      try {
        const [s, b, c, i, p, m] = await Promise.all([
          r.getSettings(),
          r.listBatches(),
          r.listCustomers(),
          r.listInvoices(),
          r.listPayments(),
          r.listMessages(),
        ]);
        setSettings(s);
        setBatches(b);
        setCustomers(c);
        setInvoices(i);
        setPayments(p);
        setMessages(m);
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Failed to load data.';
        setToasts((prev) => [...prev, { id: uuid(), message: msg, variant: 'error' }]);
      }
    },
    [],
  );

  useEffect(() => {
    if (!repo || !session) return;
    if (loadedFor.current === session.userId + (session.live ? ':live' : ':local')) return;
    loadedFor.current = session.userId + (session.live ? ':live' : ':local');
    setLoading(true);
    refreshAll(repo).finally(() => setLoading(false));
  }, [repo, session, refreshAll]);

  // Reset data on sign-out
  useEffect(() => {
    if (!session) {
      setSettings({ ...DEFAULT_SETTINGS });
      setBatches([]);
      setCustomers([]);
      setInvoices([]);
      setPayments([]);
      setMessages([]);
      setRoute({ name: 'dashboard' });
      historyRef.current = [];
      loadedFor.current = null;
    }
  }, [session]);

  // ---------- Navigation & toasts ----------
  const navigate = useCallback((r: Route) => {
    setRoute((prev) => {
      historyRef.current = [...historyRef.current.slice(-20), prev];
      return r;
    });
    window.scrollTo({ top: 0 });
  }, []);

  const back = useCallback(() => {
    const prev = historyRef.current.pop();
    setRoute(prev ?? { name: 'dashboard' });
    window.scrollTo({ top: 0 });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback((message: string, variant: ToastVariant = 'success') => {
    const id = uuid();
    setToasts((prev) => [...prev, { id, message, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  // ---------- Auth actions ----------
  const signIn = useCallback(async (email: string, password: string) => sbSignIn(email, password), []);
  const signUp = useCallback(async (email: string, password: string) => sbSignUp(email, password), []);

  const loginDemo = useCallback(() => {
    localStorage.setItem(DEMO_SESSION_KEY, '1');
    setSession({ userId: DEMO_USER_ID, email: DEMO_EMAIL, live: false });
  }, []);

  const logout = useCallback(async () => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    if (session?.live) await sbSignOut();
    setSession(null);
  }, [session]);

  // ---------- Mutators ----------
  const saveSettings = useCallback(
    async (s: StoreSettings) => {
      if (!repo) return;
      setSettings(s);
      await repo.saveSettings(s);
    },
    [repo],
  );

  const addBatch = useCallback(
    async (b: InventoryBatch) => {
      if (!repo) return;
      await repo.upsertBatch(b);
      setBatches((prev) => [b, ...prev]);
    },
    [repo],
  );

  const updateBatch = useCallback(
    async (b: InventoryBatch) => {
      if (!repo) return;
      await repo.upsertBatch(b);
      setBatches((prev) => prev.map((x) => (x.id === b.id ? b : x)));
    },
    [repo],
  );

  const deleteBatch = useCallback(
    async (id: string) => {
      if (!repo) return;
      await repo.deleteBatch(id);
      setBatches((prev) => prev.filter((x) => x.id !== id));
    },
    [repo],
  );

  const adjustAllPrices = useCallback(
    async (delta: number) => {
      if (!repo) return 0;
      const count = await repo.adjustAllPrices(delta);
      setBatches(await repo.listBatches());
      return count;
    },
    [repo],
  );

  const addCustomer = useCallback(
    async (c: Customer) => {
      if (!repo) return;
      await repo.upsertCustomer(c);
      setCustomers((prev) => [c, ...prev]);
    },
    [repo],
  );

  const updateCustomer = useCallback(
    async (c: Customer) => {
      if (!repo) return;
      await repo.upsertCustomer(c);
      setCustomers((prev) => prev.map((x) => (x.id === c.id ? c : x)));
    },
    [repo],
  );

  const deleteCustomer = useCallback(
    async (id: string) => {
      if (!repo) return;
      await repo.deleteCustomer(id);
      setCustomers((prev) => prev.filter((x) => x.id !== id));
    },
    [repo],
  );

  const completeSale = useCallback(
    async (inv: Invoice, deltas: Array<{ id: string; newQty: number }>, customerId: string | null, newBalance: number | undefined) => {
      if (!repo) return;
      await repo.createInvoice(inv, deltas, customerId, newBalance);
      setInvoices((prev) => [inv, ...prev]);
      setBatches((prev) => prev.map((b) => {
        const d = deltas.find((x) => x.id === b.id);
        return d ? { ...b, quantity: Math.max(0, d.newQty) } : b;
      }));
      if (customerId && newBalance !== undefined) {
        setCustomers((prev) => prev.map((c) => (c.id === customerId ? { ...c, balance: newBalance } : c)));
      }
    },
    [repo],
  );

  const settlePayment = useCallback(
    async (p: Payment, customerId: string, newBalance: number) => {
      if (!repo) return;
      await repo.createPayment(p, customerId, newBalance);
      setPayments((prev) => [p, ...prev]);
      setCustomers((prev) => prev.map((c) => (c.id === customerId ? { ...c, balance: newBalance } : c)));
    },
    [repo],
  );

  const logMessage = useCallback(
    async (m: MessageLog) => {
      if (!repo) return;
      await repo.createMessage(m);
      setMessages((prev) => [m, ...prev]);
    },
    [repo],
  );

  const canImportSample = !loading && batches.length === 0 && customers.length === 0;

  const importSampleData = useCallback(async () => {
    if (!repo) return;
    const ds = buildSampleDataset();
    await repo.importDataset(ds);
    await refreshAll(repo);
  }, [repo, refreshAll]);

  const customerById = useCallback((id: string) => customers.find((c) => c.id === id), [customers]);

  const value: AppContextValue = {
    session,
    authReady,
    loading,
    supabaseConfigured: isSupabaseConfigured,
    settings,
    batches,
    customers,
    invoices,
    payments,
    messages,
    route,
    toasts,
    navigate,
    back,
    toast,
    dismissToast,
    signIn,
    signUp,
    loginDemo,
    logout,
    saveSettings,
    addBatch,
    updateBatch,
    deleteBatch,
    adjustAllPrices,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    completeSale,
    settlePayment,
    logMessage,
    importSampleData,
    canImportSample,
    customerById,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
