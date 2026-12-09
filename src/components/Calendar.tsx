import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, fmtDate, isoDay, todayISO } from '@/lib/utils';
import { useOutsideClick } from '@/components/ui';

export interface DateSelection {
  start: string; // yyyy-mm-dd
  end: string; // yyyy-mm-dd
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export function selectionLabel(sel: DateSelection): string {
  if (sel.start === sel.end) return fmtDate(sel.start);
  return `${fmtDate(sel.start)} — ${fmtDate(sel.end)}`;
}

function CalendarGrid({
  view,
  sel,
  hover,
  onPick,
  onHover,
}: {
  view: { y: number; m: number };
  sel: DateSelection;
  hover: string | null;
  onPick: (day: string) => void;
  onHover: (day: string | null) => void;
}) {
  const today = todayISO();
  const cells = useMemo(() => {
    const first = new Date(view.y, view.m, 1);
    const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
    const lead = first.getDay();
    const out: Array<string | null> = [];
    for (let i = 0; i < lead; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) out.push(isoDay(new Date(view.y, view.m, d)));
    return out;
  }, [view]);

  const rangeEnd = sel.start !== sel.end || hover ? (sel.start !== sel.end ? sel.end : hover) : null;
  const lo = rangeEnd && rangeEnd < sel.start ? rangeEnd : sel.start;
  const hi = rangeEnd && rangeEnd < sel.start ? sel.start : rangeEnd;

  return (
    <div>
      <div className="mb-2 grid grid-cols-7 gap-1 text-center">
        {WEEK.map((w) => (
          <span key={w} className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{w}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, idx) => {
          if (!day) return <span key={`b${idx}`} />;
          const isStart = day === sel.start;
          const isEnd = day === hi && day !== sel.start;
          const inRange = Boolean(lo && hi && day > lo && day < hi);
          const isToday = day === today;
          return (
            <button
              key={day}
              type="button"
              onClick={() => onPick(day)}
              onMouseEnter={() => onHover(day)}
              onMouseLeave={() => onHover(null)}
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition',
                isStart || isEnd ? 'bg-brand-600 text-white shadow-sm' : '',
                !isStart && !isEnd && inRange ? 'bg-brand-100 text-brand-700' : '',
                !isStart && !isEnd && !inRange ? 'text-slate-600 hover:bg-brand-50' : '',
                isToday && !isStart && !isEnd ? 'ring-1 ring-brand-400' : '',
              )}
            >
              {Number(day.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const QUICK: Array<{ label: string; days: number }> = [
  { label: 'Today', days: 0 },
  { label: 'Yesterday', days: 1 },
  { label: 'Last 7 Days', days: 6 },
  { label: 'Last 30 Days', days: 29 },
];

function shift(days: number): DateSelection {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const day = isoDay(d);
  return { start: day, end: isoDay(new Date()) };
}

export function DatePickerPopover({
  mode,
  value,
  onChange,
  allowModeToggle = true,
}: {
  mode: 'single' | 'range';
  value: DateSelection;
  onChange: (sel: DateSelection, m: 'single' | 'range') => void;
  allowModeToggle?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [internalMode, setInternalMode] = useState<'single' | 'range'>(mode);
  const [hover, setHover] = useState<string | null>(null);
  const ref = useOutsideClick<HTMLDivElement>(() => setOpen(false));
  const init = value.start.slice(0, 10).split('-');
  const [view, setView] = useState({ y: Number(init[0]), m: Number(init[1]) - 1 });

  // Keep the popover's internal mode in sync when the parent toggles it externally.
  useEffect(() => {
    setInternalMode(mode);
  }, [mode]);

  function openPicker() {
    const s = value.start.slice(0, 10).split('-');
    setView({ y: Number(s[0]), m: Number(s[1]) - 1 });
    setHover(null);
    setOpen(true);
  }

  function pick(day: string) {
    if (internalMode === 'single') {
      onChange({ start: day, end: day }, 'single');
      return;
    }
    // Range mode: first click sets start, second click completes (or restarts).
    if (value.start === value.end && hover === null) {
      // No anchor yet — set anchor.
      onChange({ start: day, end: day }, 'range');
      return;
    }
    if (value.start === value.end) {
      const anchor = value.start;
      if (day < anchor) onChange({ start: day, end: anchor }, 'range');
      else if (day > anchor) onChange({ start: anchor, end: day }, 'range');
      else onChange({ start: day, end: day }, 'range');
      return;
    }
    onChange({ start: day, end: day }, 'range');
  }

  function prevMonth() {
    setView((v) => (v.m === 0 ? { y: v.y - 1, m: 11 } : { y: v.y, m: v.m - 1 }));
  }
  function nextMonth() {
    setView((v) => (v.m === 11 ? { y: v.y + 1, m: 0 } : { y: v.y, m: v.m + 1 }));
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => (open ? setOpen(false) : openPicker())}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500/25"
      >
        <CalendarDays className="h-4 w-4 text-brand-600" />
        {selectionLabel(value)}
        <ChevronDownInline open={open} />
      </button>
      {open ? (
        <div className="absolute left-0 top-full z-40 mt-2 w-[300px] rounded-xl border border-slate-200 bg-white p-4 shadow-pop animate-fade-in">
          {allowModeToggle ? (
            <div className="mb-3 flex rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => { setInternalMode('single'); onChange({ start: value.start, end: value.start }, 'single'); }}
                className={cn('flex-1 rounded-md px-2 py-1 text-[11px] font-bold transition', internalMode === 'single' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500')}
              >
                Single Day
              </button>
              <button
                type="button"
                onClick={() => setInternalMode('range')}
                className={cn('flex-1 rounded-md px-2 py-1 text-[11px] font-bold transition', internalMode === 'range' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-500')}
              >
                Date Range
              </button>
            </div>
          ) : null}
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={prevMonth} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Previous month">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-bold text-slate-800">{MONTH_NAMES[view.m]} {view.y}</span>
            <button type="button" onClick={nextMonth} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Next month">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <CalendarGrid view={view} sel={value} hover={hover} onPick={pick} onHover={setHover} />
          {internalMode === 'range' ? (
            <p className="mt-2 text-center text-[11px] text-slate-400">
              {value.start === value.end ? 'Select the end date…' : selectionLabel(value)}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3">
            {QUICK.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => {
                  const sel = shift(q.days);
                  onChange(sel, internalMode);
                }}
                className="rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ChevronDownInline({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn('h-4 w-4 text-slate-400 transition-transform', open && 'rotate-180')}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
