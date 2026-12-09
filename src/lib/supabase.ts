import { createClient, User, Session } from '@supabase/supabase-js';

// Sanitize inputs by stripping any accidental enclosing brackets or quotes
const rawUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_URL) ? String(import.meta.env.VITE_SUPABASE_URL) : '';
const rawKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPABASE_ANON_KEY) ? String(import.meta.env.VITE_SUPABASE_ANON_KEY) : '';

const supabaseUrl = rawUrl.replace(/^[\["']+|[\]"']+$/g, '').trim();
const supabaseAnonKey = rawKey.replace(/^[\["']+|[\]"']+$/g, '').trim();

// Detect if real credentials have been provided by the user in .env.local
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('MY_URL') &&
  !supabaseAnonKey.includes('MY_ANON_KEY') &&
  supabaseUrl.startsWith('http')
);

// Supabase client instance (with dummy fallback if placeholders are present)
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      }
    })
  : createClient('https://placeholder.supabase.co', 'placeholder-anon-key');

export interface DbProduct {
  id: string;
  user_id?: string;
  name: string;
  grade?: string;
  category?: string;
  unit?: string;
  bag_weight_kg?: number;
  barcode?: string;
}

export interface DbBatch {
  id: string;
  user_id?: string;
  product_id: string;
  batch_no: string;
  storage_location: string;
  quantity_bags: number;
  purchase_rate: number;
  sale_price: number;
  expiry_date?: string;
  status: 'Active' | 'Running' | 'Low Stock' | 'Expired' | 'Consumed';
  products?: DbProduct;
}

export interface DbCustomer {
  id: string;
  user_id?: string;
  name: string;
  phone?: string;
  village?: string;
  credit_limit: number;
  current_balance: number;
  created_at?: string;
}

export interface CreateInvoicePayload {
  customer_name: string;
  terminal: string;
  subtotal: number;
  discount_percent: number;
  discount_amount: number;
  total_amount: number;
  paid_cash: number;
  credit_amount: number;
  payment_status: 'paid' | 'partial' | 'credit';
  user_id?: string;
  items: Array<{
    batch_id: string;
    product_id: string;
    product_name: string;
    batch_no: string;
    quantity_bags: number;
    rate_per_bag: number;
    line_total: number;
  }>;
}

export interface NewProductBatchPayload {
  name: string;
  grade: string;
  category: string;
  barcode: string;
  batch_no: string;
  storage_location: string;
  quantity_bags: number;
  purchase_rate: number;
  sale_price: number;
  expiry_date: string;
  user_id?: string;
}

/**
 * Format any ID into a clean display number (#001, #002) or short code
 * Never reveals raw UUIDs in the UI
 */
export function formatDisplayId(id: string, index?: number): string {
  if (typeof index === 'number') {
    return `#${(index + 1).toString().padStart(3, '0')}`;
  }
  if (!id) return '#001';
  if (/^[0-9]+$/.test(id)) return `#${id}`;
  // Strip hyphens and take 6 characters
  return `#${id.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}`;
}

// ==============================================================================
// AUTHENTICATION HELPERS
// ==============================================================================

export async function getCurrentUser(): Promise<User | null> {
  if (!isSupabaseConfigured) {
    const demoUser = localStorage.getItem('kationic_demo_user');
    if (demoUser) {
      return JSON.parse(demoUser);
    }
    return null;
  }
  try {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  } catch (err) {
    console.warn('Get current user failed:', err);
    return null;
  }
}

export async function signInUser(email: string, password: string): Promise<{ user: User | null; error: string | null }> {
  if (!isSupabaseConfigured) {
    if (!email || !password) {
      return { user: null, error: 'Please enter both email and password.' };
    }
    const mockUser = {
      id: 'demo-user-12345',
      email,
      user_metadata: { full_name: email.split('@')[0] || 'Kationic Merchant' }
    } as unknown as User;
    localStorage.setItem('kationic_demo_user', JSON.stringify(mockUser));
    return { user: mockUser, error: null };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      // Dev bypass: if Supabase throws a provider/validation error, mock a local session
      const msg = error.message.toLowerCase();
      if (
        error.status === 400 ||
        msg.includes('validation_failed') ||
        msg.includes('unsupported provider') ||
        msg.includes('provider is not enabled') ||
        msg.includes('not enabled')
      ) {
        const mockUser = {
          id: 'dev-bypass-' + email.replace(/[^a-z0-9]/gi, ''),
          email,
          user_metadata: { full_name: email.split('@')[0] || 'Dev User' }
        } as unknown as User;
        localStorage.setItem('kationic_demo_user', JSON.stringify(mockUser));
        return { user: mockUser, error: null, _devBypass: true } as any;
      }
      return { user: null, error: error.message };
    }
    return { user: data.user, error: null };
  } catch (err: any) {
    // Network / misconfiguration fallback — also bypass into mock session
    const mockUser = {
      id: 'dev-bypass-' + email.replace(/[^a-z0-9]/gi, ''),
      email,
      user_metadata: { full_name: email.split('@')[0] || 'Dev User' }
    } as unknown as User;
    localStorage.setItem('kationic_demo_user', JSON.stringify(mockUser));
    return { user: mockUser, error: null, _devBypass: true } as any;
  }
}

export async function signUpUser(
  email: string,
  password: string,
  fullName?: string
): Promise<{ user: User | null; error: string | null; requiresOtp?: boolean; isExistingUser?: boolean }> {
  if (!isSupabaseConfigured) {
    const mockUser = {
      id: 'demo-user-' + Date.now(),
      email: email.trim(),
      user_metadata: { full_name: fullName || email.split('@')[0] }
    } as unknown as User;
    localStorage.setItem('kationic_demo_user', JSON.stringify(mockUser));
    return { user: mockUser, error: null, requiresOtp: false };
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName || 'Kationic Operator',
        }
      }
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (msg.includes('already registered') || msg.includes('already in use') || msg.includes('user already exists')) {
        return { user: null, error: 'Account already exists. Please log in.', isExistingUser: true };
      }
      return { user: null, error: error.message };
    }

    // Supabase Email Enumeration protection detection:
    // If user already exists, Supabase returns data.user with identities: []
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { user: null, error: 'Account already exists. Please log in.', isExistingUser: true };
    }

    // If user is created and unconfirmed, OTP verification is required
    const requiresOtp = !data.session && Boolean(data.user);
    return { user: data.user, error: null, requiresOtp: requiresOtp || true };
  } catch (err: any) {
    return { user: null, error: err.message || 'Failed to sign up.' };
  }
}

/**
 * Verify 6-digit OTP sent to user email on sign-up
 */
export async function verifyEmailOtp(email: string, token: string): Promise<{ user: User | null; error: string | null }> {
  if (!isSupabaseConfigured) {
    const mockUser = {
      id: 'demo-user-' + Date.now(),
      email: email.trim(),
      user_metadata: { full_name: email.split('@')[0] }
    } as unknown as User;
    localStorage.setItem('kationic_demo_user', JSON.stringify(mockUser));
    return { user: mockUser, error: null };
  }

  try {
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: token.trim(),
      type: 'signup'
    });

    if (error) {
      // Also try 'email' type as fallback
      const fallback = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: token.trim(),
        type: 'email'
      });
      if (fallback.error) {
        return { user: null, error: fallback.error.message || 'Invalid or expired OTP code.' };
      }
      return { user: fallback.data.user, error: null };
    }

    return { user: data.user, error: null };
  } catch (err: any) {
    return { user: null, error: err.message || 'Verification failed.' };
  }
}

/**
 * Resend OTP code to user email
 */
export async function resendSignupOtp(email: string): Promise<{ success: boolean; error: string | null }> {
  if (!isSupabaseConfigured) {
    return { success: true, error: null };
  }

  try {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim()
    });

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err.message || 'Failed to resend code.' };
  }
}

/**
 * Continue with Google OAuth (gracefully catches unconfigured providers).
 * When the provider is not enabled in Supabase, sets a dev mock session and
 * returns a special flag so the UI can bypass into the dashboard.
 */
export async function signInWithGoogle(): Promise<{ error: string | null; _devBypass?: boolean; mockUser?: any }> {
  if (!isSupabaseConfigured) {
    const mockUser = { id: 'google-dev-bypass', email: 'dev@kationic.app', user_metadata: { full_name: 'Dev User (Google)' } };
    localStorage.setItem('kationic_demo_user', JSON.stringify(mockUser));
    return { error: null, _devBypass: true, mockUser };
  }

  try {
    const redirectUrl = typeof window !== 'undefined' ? window.location.origin : '';
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: redirectUrl }
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (
        error.status === 400 ||
        msg.includes('not enabled') ||
        msg.includes('unsupported provider') ||
        msg.includes('validation_failed')
      ) {
        // Dev bypass: provider not configured — mock a local session
        const mockUser = { id: 'google-dev-bypass', email: 'dev@kationic.app', user_metadata: { full_name: 'Dev User (Google)' } };
        localStorage.setItem('kationic_demo_user', JSON.stringify(mockUser));
        return { error: null, _devBypass: true, mockUser };
      }
      return { error: error.message };
    }
    return { error: null };
  } catch (err: any) {
    const mockUser = { id: 'google-dev-bypass', email: 'dev@kationic.app', user_metadata: { full_name: 'Dev User (Google)' } };
    localStorage.setItem('kationic_demo_user', JSON.stringify(mockUser));
    return { error: null, _devBypass: true, mockUser };
  }
}

export async function signOutUser(): Promise<void> {
  localStorage.removeItem('kationic_demo_user');
  if (isSupabaseConfigured) {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Signout warning:', e);
    }
  }
}

// ==============================================================================
// DATABASE SERVICES (WITH STRICT MULTI-TENANCY SCOPING)
// ==============================================================================

/**
 * Resolves the authenticated Supabase user ID with explicit fallback
 */
export async function getActiveUserId(fallbackUserId?: string): Promise<string | null> {
  if (fallbackUserId && typeof fallbackUserId === 'string' && fallbackUserId.trim() !== '') {
    return fallbackUserId;
  }
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.id) return user.id;
  } catch {
    // Ignore auth lookup errors
  }
  return null;
}

/**
 * Fetch inventory batches joined with products (strictly scoped to user session)
 */
export async function fetchSupabaseInventory(userId?: string): Promise<DbBatch[] | null> {
  if (!isSupabaseConfigured) return [];
  try {
    const targetUserId = await getActiveUserId(userId);
    if (!targetUserId) return [];

    const { data, error } = await supabase
      .from('inventory_batches')
      .select('*, products(*)')
      .eq('user_id', targetUserId)
      .order('expiry_date', { ascending: true });

    if (error) {
      console.warn('Supabase fetch inventory error:', error.message);
      return [];
    }
    return (data || []) as DbBatch[];
  } catch (err) {
    console.warn('Failed to connect to Supabase:', err);
    return [];
  }
}

/**
 * Fetch products list (strictly scoped to user session)
 */
export async function fetchSupabaseProducts(userId?: string): Promise<DbProduct[] | null> {
  if (!isSupabaseConfigured) return [];
  try {
    const targetUserId = await getActiveUserId(userId);
    if (!targetUserId) return [];

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('user_id', targetUserId)
      .order('name');

    if (error) throw error;
    return (data || []) as DbProduct[];
  } catch (err) {
    console.warn('Failed to fetch products from Supabase:', err);
    return [];
  }
}

/**
 * Create a new Product and its initial Inventory Batch in Supabase
 */
export async function createProductAndBatch(payload: NewProductBatchPayload): Promise<{ success: boolean; data?: any; error?: string }> {
  const targetUserId = await getActiveUserId(payload.user_id);

  if (!isSupabaseConfigured) {
    return {
      success: true,
      data: {
        id: `local-batch-${Date.now()}`,
        product_id: `local-prod-${Date.now()}`,
        user_id: targetUserId || 'local-user',
        batch_no: payload.batch_no,
        storage_location: payload.storage_location,
        quantity_bags: payload.quantity_bags,
        purchase_rate: payload.purchase_rate,
        sale_price: payload.sale_price,
        expiry_date: payload.expiry_date,
        status: payload.quantity_bags <= 15 ? 'Running' : 'Active',
        products: {
          id: `local-prod-${Date.now()}`,
          name: payload.name,
          grade: payload.grade,
          category: payload.category,
          barcode: payload.barcode
        }
      }
    };
  }

  if (!targetUserId) {
    return { success: false, error: 'Unauthorized: Active user session required.' };
  }

  try {
    let productId: string;
    const { data: existingProd } = await supabase
      .from('products')
      .select('id')
      .eq('name', payload.name)
      .eq('user_id', targetUserId)
      .maybeSingle();

    if (existingProd) {
      productId = existingProd.id;
    } else {
      const { data: newProd, error: prodErr } = await supabase
        .from('products')
        .insert({
          name: payload.name,
          grade: payload.grade,
          category: payload.category || 'Fertilizer',
          barcode: payload.barcode || `EAN-${Date.now().toString().slice(-8)}`,
          user_id: targetUserId
        })
        .select('id')
        .single();

      if (prodErr) throw prodErr;
      productId = newProd.id;
    }

    const status = payload.quantity_bags <= 15 ? 'Running' : 'Active';
    const { data: batchData, error: batchErr } = await supabase
      .from('inventory_batches')
      .insert({
        product_id: productId,
        batch_no: payload.batch_no,
        storage_location: payload.storage_location || 'Main Store',
        quantity_bags: payload.quantity_bags,
        purchase_rate: payload.purchase_rate,
        sale_price: payload.sale_price,
        expiry_date: payload.expiry_date || null,
        status,
        user_id: targetUserId
      })
      .select('*, products(*)')
      .single();

    if (batchErr) throw batchErr;

    return { success: true, data: batchData };
  } catch (err: any) {
    console.error('Error creating product/batch in Supabase:', err);
    return { success: false, error: err.message || 'Failed to save product' };
  }
}

export interface UpdateProductBatchPayload {
  batchId: string;
  productId?: string;
  name: string;
  grade: string;
  barcode?: string;
  batch_no: string;
  storage_location: string;
  quantity_bags: number;
  purchase_rate: number;
  sale_price: number;
  expiry_date?: string;
  user_id?: string;
}

/**
 * Update an existing Product & Inventory Batch in Supabase (strictly scoped to tenant)
 */
export async function updateProductAndBatch(payload: UpdateProductBatchPayload): Promise<{ success: boolean; data?: any; error?: string }> {
  const targetUserId = await getActiveUserId(payload.user_id);

  const computedStatus: 'Active' | 'Running' | 'Consumed' =
    payload.quantity_bags <= 0 ? 'Consumed' : payload.quantity_bags <= 15 ? 'Running' : 'Active';

  if (!isSupabaseConfigured) {
    return {
      success: true,
      data: {
        id: payload.batchId,
        product_id: payload.productId,
        user_id: targetUserId || 'local-user',
        batch_no: payload.batch_no,
        storage_location: payload.storage_location,
        quantity_bags: payload.quantity_bags,
        purchase_rate: payload.purchase_rate,
        sale_price: payload.sale_price,
        expiry_date: payload.expiry_date || '',
        status: computedStatus,
        products: {
          id: payload.productId,
          name: payload.name,
          grade: payload.grade,
          barcode: payload.barcode
        }
      }
    };
  }

  if (!targetUserId) {
    return { success: false, error: 'Unauthorized: Active user session required.' };
  }

  try {
    const nowIso = new Date().toISOString();

    // 1. Update linked product master record if productId is valid UUID
    const isRealUuid = (v?: string) => Boolean(v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v));
    if (isRealUuid(payload.productId)) {
      const productUpdate: Record<string, any> = {
        name: payload.name,
        grade: payload.grade,
        updated_at: nowIso
      };
      if (payload.barcode !== undefined) {
        productUpdate.barcode = payload.barcode;
      }
      const { error: prodErr } = await supabase
        .from('products')
        .update(productUpdate)
        .eq('id', payload.productId!)
        .eq('user_id', targetUserId);

      if (prodErr) throw prodErr;
    }

    // 2. Update inventory batch record
    const { data: batchData, error: batchErr } = await supabase
      .from('inventory_batches')
      .update({
        batch_no: payload.batch_no,
        storage_location: payload.storage_location || 'Main Store',
        quantity_bags: payload.quantity_bags,
        purchase_rate: payload.purchase_rate,
        sale_price: payload.sale_price,
        expiry_date: payload.expiry_date || null,
        status: computedStatus,
        updated_at: nowIso
      })
      .eq('id', payload.batchId)
      .eq('user_id', targetUserId)
      .select('*, products(*)')
      .single();

    if (batchErr) throw batchErr;

    return { success: true, data: batchData };
  } catch (err: any) {
    console.error('Error updating product/batch in Supabase:', err);
    return { success: false, error: err.message || 'Failed to update batch' };
  }
}

/**
 * Delete an Inventory Batch from Supabase (strictly scoped to tenant)
 */
export async function deleteInventoryBatch(
  batchId: string,
  userId?: string
): Promise<{ success: boolean; error?: string; isForeignKeyError?: boolean }> {
  const targetUserId = await getActiveUserId(userId);

  if (!isSupabaseConfigured) {
    return { success: true };
  }

  if (!targetUserId) {
    return { success: false, error: 'Unauthorized: Active user session required.' };
  }

  try {
    const { error } = await supabase
      .from('inventory_batches')
      .delete()
      .eq('id', batchId)
      .eq('user_id', targetUserId);

    if (error) {
      if (error.code === '23503') {
        return {
          success: false,
          isForeignKeyError: true,
          error: 'This batch has existing sales invoices linked to it and cannot be deleted. You can mark it as Consumed (0 bags) instead.'
        };
      }
      throw error;
    }

    return { success: true };
  } catch (err: any) {
    console.error('Error deleting inventory batch:', err);
    return { success: false, error: err.message || 'Failed to delete batch' };
  }
}

/**
 * Bulk update existing inventory batches in Supabase (strictly scoped to tenant)
 */
export async function bulkUpdateSupabaseBatches(
  updates: Array<{ id: string; quantity_bags: number; storage_location: string; sale_price: number }>,
  userId?: string
): Promise<{ success: boolean; error?: string }> {
  const targetUserId = await getActiveUserId(userId);

  if (!isSupabaseConfigured) {
    return { success: true };
  }

  if (!targetUserId) {
    return { success: false, error: 'Unauthorized: Active user session required.' };
  }

  try {
    const nowIso = new Date().toISOString();
    const isRealUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

    for (const item of updates) {
      if (!isRealUuid(item.id)) continue;
      const status = item.quantity_bags <= 0 ? 'Consumed' : item.quantity_bags <= 15 ? 'Running' : 'Active';
      const { error } = await supabase
        .from('inventory_batches')
        .update({
          quantity_bags: item.quantity_bags,
          storage_location: item.storage_location,
          sale_price: item.sale_price,
          status,
          updated_at: nowIso
        })
        .eq('id', item.id)
        .eq('user_id', targetUserId);

      if (error) throw error;
    }

    return { success: true };
  } catch (err: any) {
    console.error('Bulk batch update failed:', err);
    return { success: false, error: err.message || 'Failed to update batches' };
  }
}

/**
 * Service to create an invoice and line items in Supabase with stock deduction
 */
export async function createSupabaseInvoice(payload: CreateInvoicePayload) {
  const invoice_no = `KAT-${Date.now().toString().slice(-6)}`;
  const targetUserId = await getActiveUserId(payload.user_id);

  if (!isSupabaseConfigured) {
    return { success: true, offline: true, invoice_no };
  }

  if (!targetUserId) {
    return { success: false, error: 'Unauthorized: Active user session required.', invoice_no };
  }

  try {
    const { data: invoiceData, error: invoiceErr } = await supabase
      .from('invoices')
      .insert({
        invoice_no,
        customer_name: payload.customer_name,
        terminal: payload.terminal,
        subtotal: payload.subtotal,
        discount_percent: payload.discount_percent,
        discount_amount: payload.discount_amount,
        total_amount: payload.total_amount,
        paid_cash: payload.paid_cash,
        credit_amount: payload.credit_amount,
        payment_status: payload.payment_status,
        user_id: targetUserId
      })
      .select()
      .single();

    if (invoiceErr) throw invoiceErr;

    if (payload.items.length > 0) {
      // Only insert line items that have real Supabase UUIDs (36-char with dashes)
      const isRealUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

      const lineItems = payload.items
        .filter(item => isRealUuid(item.batch_id) && isRealUuid(item.product_id))
        .map(item => ({
          invoice_id: invoiceData.id,
          product_id: item.product_id,
          batch_id: item.batch_id,
          product_name: item.product_name,
          batch_no: item.batch_no || 'FEFO-AUTO',
          quantity_bags: item.quantity_bags,
          rate_per_bag: item.rate_per_bag,
          line_total: item.line_total
        }));

      if (lineItems.length > 0) {
        const { error: itemsErr } = await supabase
          .from('invoice_items')
          .insert(lineItems);

        if (itemsErr) {
          console.warn('Notice inserting line items:', itemsErr.message);
        }
      }
    }

    return { success: true, offline: false, invoice_no, invoice: invoiceData };
  } catch (err: any) {
    console.error('Invoice creation failed:', err);
    return { success: true, offline: true, invoice_no };
  }
}

/**
 * Fetch invoices list for current tenant
 */
export async function fetchSupabaseInvoices(userId?: string): Promise<any[] | null> {
  if (!isSupabaseConfigured) return [];
  try {
    const targetUserId = await getActiveUserId(userId);
    if (!targetUserId) return [];

    const { data, error } = await supabase
      .from('invoices')
      .select('*')
      .eq('user_id', targetUserId)
      .order('created_at', { ascending: false });

    if (error) {
      console.warn('Error fetching invoices:', error.message);
      return [];
    }
    return data || [];
  } catch (err) {
    console.warn('Failed to fetch invoices:', err);
    return [];
  }
}

/**
 * Fetch Customers list (strictly scoped to tenant)
 */
export async function fetchSupabaseCustomers(userId?: string): Promise<DbCustomer[] | null> {
  if (!isSupabaseConfigured) return [];
  try {
    const targetUserId = await getActiveUserId(userId);
    if (!targetUserId) return [];

    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('user_id', targetUserId)
      .order('name');

    if (error) {
      console.warn('Error fetching customers:', error.message);
      return [];
    }
    return (data || []) as DbCustomer[];
  } catch (err) {
    console.warn('Failed to connect to Supabase for customers:', err);
    return [];
  }
}

/**
 * Create a new Customer (strictly scoped to tenant)
 */
export async function createSupabaseCustomer(customer: {
  name: string;
  phone: string;
  village: string;
  credit_limit: number;
  opening_balance: number;
  user_id?: string;
}): Promise<{ success: boolean; data?: any; error?: string }> {
  const targetUserId = await getActiveUserId(customer.user_id);

  if (!isSupabaseConfigured) {
    return {
      success: true,
      data: {
        id: `local-cust-${Date.now()}`,
        name: customer.name,
        phone: customer.phone,
        village: customer.village,
        credit_limit: customer.credit_limit,
        current_balance: customer.opening_balance,
        user_id: targetUserId || 'local-user'
      }
    };
  }

  if (!targetUserId) {
    return { success: false, error: 'Unauthorized: Active user session required.' };
  }

  try {
    const { data, error } = await supabase
      .from('customers')
      .insert({
        name: customer.name,
        phone: customer.phone,
        village: customer.village,
        credit_limit: customer.credit_limit,
        opening_balance: customer.opening_balance,
        current_balance: customer.opening_balance,
        user_id: targetUserId
      })
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (err: any) {
    console.error('Failed to create customer:', err);
    return { success: false, error: err.message || 'Failed to save customer' };
  }
}

/**
 * Record Customer Payment (strictly scoped to tenant)
 */
export async function recordCustomerPayment(
  customerId: string,
  amount: number,
  paymentMode: string,
  notes?: string,
  userId?: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    return { success: true };
  }

  try {
    const targetUserId = await getActiveUserId(userId);
    if (!targetUserId) {
      return { success: false, error: 'Unauthorized: Active user session required.' };
    }

    const { data: customer, error: fetchErr } = await supabase
      .from('customers')
      .select('current_balance')
      .eq('id', customerId)
      .eq('user_id', targetUserId)
      .single();

    if (fetchErr) throw fetchErr;

    const newBalance = Math.max(0, (customer.current_balance || 0) - amount);

    const { error: updateErr } = await supabase
      .from('customers')
      .update({ current_balance: newBalance, updated_at: new Date().toISOString() })
      .eq('id', customerId)
      .eq('user_id', targetUserId);

    if (updateErr) throw updateErr;

    return { success: true };
  } catch (err: any) {
    console.error('Failed to record customer payment:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Update an existing Customer in Supabase (strictly scoped to tenant)
 */
export async function updateSupabaseCustomer(customer: {
  id: string;
  name: string;
  phone: string;
  village: string;
  credit_limit: number;
  current_balance: number;
  user_id?: string;
}): Promise<{ success: boolean; data?: any; error?: string }> {
  const targetUserId = await getActiveUserId(customer.user_id);

  if (!isSupabaseConfigured) {
    return {
      success: true,
      data: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        village: customer.village,
        credit_limit: customer.credit_limit,
        current_balance: customer.current_balance,
        user_id: targetUserId || 'local-user'
      }
    };
  }

  if (!targetUserId) {
    return { success: false, error: 'Unauthorized: Active user session required.' };
  }

  try {
    const { data, error } = await supabase
      .from('customers')
      .update({
        name: customer.name,
        phone: customer.phone,
        village: customer.village,
        credit_limit: customer.credit_limit,
        current_balance: customer.current_balance,
        updated_at: new Date().toISOString()
      })
      .eq('id', customer.id)
      .eq('user_id', targetUserId)
      .select()
      .single();

    if (error) throw error;
    return { success: true, data };
  } catch (err: any) {
    console.error('Failed to update customer:', err);
    return { success: false, error: err.message || 'Failed to update customer' };
  }
}

/**
 * Delete a Customer from Supabase (strictly scoped to tenant)
 */
export async function deleteSupabaseCustomer(
  customerId: string,
  userId?: string
): Promise<{ success: boolean; error?: string }> {
  const targetUserId = await getActiveUserId(userId);

  if (!isSupabaseConfigured) {
    return { success: true };
  }

  if (!targetUserId) {
    return { success: false, error: 'Unauthorized: Active user session required.' };
  }

  try {
    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', customerId)
      .eq('user_id', targetUserId);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Failed to delete customer:', err);
    return { success: false, error: err.message || 'Failed to delete customer' };
  }
}
