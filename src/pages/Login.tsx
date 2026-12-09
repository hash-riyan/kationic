import { useState } from 'react';
import { Sprout, ShieldCheck } from 'lucide-react';
import { useApp } from '@/store/AppContext';
import { Button, Field, Input, StatusDot } from '@/components/ui';
import { cn } from '@/lib/utils';

export function LoginPage() {
  const { signIn, signUp, loginDemo, supabaseConfigured, toast } = useApp();
  const [tab, setTab] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password to continue.');
      return;
    }
    setBusy(true);
    const err = tab === 'in' ? await signIn(email.trim(), password) : await signUp(email.trim(), password);
    setBusy(false);
    if (err === 'CONFIRM_EMAIL') {
      toast('Account created — check your inbox to confirm the email, then sign in.', 'info');
      setTab('in');
      return;
    }
    if (err) setError(err);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-sage px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 shadow-card">
            <Sprout className="h-9 w-9 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Kationic</h1>
          <p className="mt-1 text-sm text-slate-500">Fertilizer &amp; Agri-Retail POS, Inventory &amp; Credit Ledger Suite</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          {supabaseConfigured ? (
            <>
              <div className="mb-4 flex rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => { setTab('in'); setError(null); }}
                  className={cn('flex-1 rounded-md px-3 py-1.5 text-xs font-bold transition', tab === 'in' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500')}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setTab('up'); setError(null); }}
                  className={cn('flex-1 rounded-md px-3 py-1.5 text-xs font-bold transition', tab === 'up' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500')}
                >
                  Create Tenant Account
                </button>
              </div>
              <div className="space-y-3">
                <Field label="Email">
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@yourstore.com"
                    autoComplete="email"
                  />
                </Field>
                <Field label="Password">
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={tab === 'in' ? 'current-password' : 'new-password'}
                    onKeyDown={(e) => { if (e.key === 'Enter') void submit(); }}
                  />
                </Field>
                {error ? (
                  <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-xs font-medium text-red-600">{error}</p>
                ) : null}
                <Button className="w-full" onClick={() => void submit()} disabled={busy}>
                  {busy ? 'Connecting…' : tab === 'in' ? 'Sign In to Kationic' : 'Create Account'}
                </Button>
              </div>
            </>
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
              <p className="font-bold">Supabase is not configured on this device.</p>
              <p className="mt-1">
                To enable cloud sign-in with Row-Level Security, copy <code className="font-mono">.env.local.example</code> to
                <code className="font-mono"> .env.local</code>, add your project URL + anon key, and restart the app.
                Until then, continue in Local Demo mode below.
              </p>
            </div>
          )}

          <div className="my-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">or</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <Button variant="outline" className="w-full" onClick={loginDemo}>
            Continue in Local Demo Mode
          </Button>
          <p className="mt-3 text-center text-[11px] text-slate-400">
            Local Demo runs a fully seeded sample store on this device — inventory, POS, credit ledger and reports all work.
          </p>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-slate-400">
          <StatusDot tone={supabaseConfigured ? 'emerald' : 'amber'} />
          {supabaseConfigured ? 'Supabase project detected — multi-tenant RLS active' : 'Local mode — data stays on this device'}
          <ShieldCheck className="h-3.5 w-3.5 text-brand-500" />
        </div>
      </div>
    </div>
  );
}
