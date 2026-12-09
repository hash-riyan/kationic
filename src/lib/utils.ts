import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Invoice, PartyAging, Payment, Customer } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
}

// ---------- Dates ----------
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Local calendar day as yyyy-mm-dd */
export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayISO(): string {
  return isoDay(new Date());
}

/** yyyy-mm-dd -> "14 Nov 2026" */
export function fmtDate(iso: string): string {
  if (!iso) return '—';
  const parts = iso.slice(0, 10).split('-');
  if (parts.length !== 3) return iso;
  const [y, m, d] = parts;
  const mi = Number(m) - 1;
  if (mi < 0 || mi > 11) return iso;
  return `${Number(d)} ${MONTHS[mi]} ${y}`;
}

/** Full ISO datetime -> "14 Nov 2026, 03:45 PM" */
export function fmtDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  let h = d.getHours();
  const mm = pad(d.getMinutes());
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${h}:${mm} ${ap}`;
}

/** Full ISO datetime -> "03:45 PM" */
export function fmtTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  let h = d.getHours();
  const mm = pad(d.getMinutes());
  const ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${mm} ${ap}`;
}

/** yyyy-mm-dd -> "Mon 10" */
export function shortDay(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return `${DAYS[d.getDay()]} ${d.getDate()}`;
}

export function lastNDayKeys(n: number): string[] {
  const out: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    out.push(isoDay(d));
  }
  return out;
}

export function daysBetween(fromISO: string): number {
  const from = new Date(fromISO + 'T00:00:00').getTime();
  if (Number.isNaN(from)) return 0;
  const today = new Date(todayISO() + 'T00:00:00').getTime();
  return Math.max(0, Math.floor((today - from) / 86400000));
}

export function inRange(dayISO: string, start: string, end: string): boolean {
  return dayISO >= start && dayISO <= end;
}

// ---------- Money ----------
export function currencySymbol(currency: string): string {
  const m = /\(([^)]+)\)/.exec(currency);
  if (m && m[1].trim()) return m[1].trim();
  const t = currency.trim();
  return t || 'Rs';
}

export function fmtMoney(v: number, symbol: string): string {
  const n = Number.isFinite(v) ? v : 0;
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  const str = abs.toLocaleString('en-US', {
    maximumFractionDigits: abs % 1 === 0 ? 0 : 2,
    minimumFractionDigits: 0,
  });
  return `${sign}${symbol} ${str}`;
}

export function fmtNum(v: number): string {
  return (Number.isFinite(v) ? v : 0).toLocaleString('en-US');
}

export function fmtPct(v: number): string {
  const n = Number.isFinite(v) ? v : 0;
  return `${n % 1 === 0 ? n : n.toFixed(1)}%`;
}

/** Simple wa.me phone normalization: digits only, strip leading zeros, assume local numbers need no prefix change */
export function waPhone(phone: string): string {
  let digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  return digits;
}

// ---------- Receivables aging (FIFO settlement of credit invoices) ----------
export function computePartyAging(
  customers: Customer[],
  invoices: Invoice[],
  payments: Payment[],
  graceDays: number,
): PartyAging[] {
  const now = Date.now();
  const result = new Map<string, PartyAging>();
  for (const c of customers) {
    result.set(c.id, {
      customerId: c.id,
      name: c.fullName,
      phone: c.phone,
      village: c.village,
      balance: c.balance,
      current: 0,
      overdue1_30: 0,
      overdue31_60: 0,
      overdue60plus: 0,
      oldestUnpaidDays: null,
    });
  }

  interface OpenCredit {
    date: string;
    amount: number;
  }
  const open = new Map<string, OpenCredit[]>();
  for (const inv of invoices) {
    if (!inv.customerId || inv.creditAmount <= 0) continue;
    const arr = open.get(inv.customerId) ?? [];
    arr.push({ date: inv.date, amount: inv.creditAmount });
    open.set(inv.customerId, arr);
  }

  const paidByCustomer = new Map<string, number>();
  for (const p of payments) {
    paidByCustomer.set(p.customerId, (paidByCustomer.get(p.customerId) ?? 0) + p.amount);
  }

  for (const [cid, arr] of open) {
    arr.sort((a, b) => a.date.localeCompare(b.date));
    let creditLeft = paidByCustomer.get(cid) ?? 0;
    for (const o of arr) {
      let unpaid = o.amount;
      if (creditLeft > 0) {
        const use = Math.min(creditLeft, unpaid);
        creditLeft -= use;
        unpaid -= use;
      }
      if (unpaid <= 0.009) continue;
      const r = result.get(cid);
      if (!r) continue;
      const age = daysBetween(o.date);
      if (age <= graceDays) r.current += unpaid;
      else if (age <= graceDays + 30) r.overdue1_30 += unpaid;
      else if (age <= graceDays + 60) r.overdue31_60 += unpaid;
      else r.overdue60plus += unpaid;
      if (r.oldestUnpaidDays === null || age > r.oldestUnpaidDays) r.oldestUnpaidDays = age;
    }
  }
  void now;
  return Array.from(result.values()).filter((r) => r.balance > 0.009 || r.current > 0 || r.overdue1_30 > 0 || r.overdue31_60 > 0 || r.overdue60plus > 0);
}
