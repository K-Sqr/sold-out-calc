import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "../lib/utils";

interface LaunchDateFieldProps {
  label: string;
  /** Number of days from today until the launch. 0 means "not set". */
  days: number;
  onChange: (days: number) => void;
  placeholder?: string;
  helper?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const QUICK_PICKS = [
  { label: "1 week", days: 7 },
  { label: "2 weeks", days: 14 },
  { label: "30 days", days: 30 },
  { label: "60 days", days: 60 },
];

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Whole calendar days between two local dates (DST-safe via rounding). */
function daysBetween(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS);
}

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

const longDate = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});
const monthTitle = new Intl.DateTimeFormat(undefined, {
  month: "long",
  year: "numeric",
});
const ariaDate = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
});

/** Monday-first grid of 6 weeks covering the given month. */
function buildMonthGrid(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const start = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function LaunchDateField({
  label,
  days,
  onChange,
  placeholder,
  helper,
}: LaunchDateFieldProps) {
  const id = useId();
  const popoverId = `${id}-calendar`;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const today = useMemo(() => startOfDay(new Date()), []);
  const selected = days > 0 ? addDays(today, days) : null;

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"days" | "months">("days");
  const [viewMonth, setViewMonth] = useState(() => {
    const base = selected ?? today;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });
  const [focusDate, setFocusDate] = useState<Date>(selected ?? today);

  // Re-sync the visible month to the selection each time the calendar opens.
  useEffect(() => {
    if (!open) return;
    const base = selected ?? addDays(today, 1);
    setViewMonth(new Date(base.getFullYear(), base.getMonth(), 1));
    setFocusDate(base);
    setView("days");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Move keyboard focus to the active day when it changes.
  useEffect(() => {
    if (!open) return;
    const key = focusDate.toDateString();
    const el = gridRef.current?.querySelector<HTMLButtonElement>(
      `[data-date="${key}"]`
    );
    el?.focus({ preventScroll: true });
  }, [open, focusDate, viewMonth]);

  const grid = useMemo(() => buildMonthGrid(viewMonth), [viewMonth]);
  const minDate = addDays(today, 1);
  const atMinMonth =
    viewMonth.getFullYear() === today.getFullYear() &&
    viewMonth.getMonth() === today.getMonth();

  const atMinYear = viewMonth.getFullYear() <= today.getFullYear();

  // Never page back past the current month.
  const shiftMonth = (delta: number) =>
    setViewMonth((m) => {
      const next = new Date(m.getFullYear(), m.getMonth() + delta, 1);
      const floor = new Date(today.getFullYear(), today.getMonth(), 1);
      return next < floor ? floor : next;
    });

  const chooseMonth = (year: number, month: number) => {
    const first = new Date(year, month, 1);
    setViewMonth(first);
    setFocusDate(first < minDate ? minDate : first);
    setView("days");
  };

  const pick = (d: Date) => {
    const n = daysBetween(today, d);
    if (n < 1) return;
    onChange(n);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const moveFocus = (delta: number) => {
    let next = addDays(focusDate, delta);
    if (next < minDate) next = minDate;
    setFocusDate(next);
    if (
      next.getMonth() !== viewMonth.getMonth() ||
      next.getFullYear() !== viewMonth.getFullYear()
    ) {
      setViewMonth(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    if (e.key in map) {
      e.preventDefault();
      moveFocus(map[e.key]);
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      const dir = e.key === "PageUp" ? -1 : 1;
      const target = new Date(
        focusDate.getFullYear(),
        focusDate.getMonth() + dir,
        focusDate.getDate()
      );
      moveFocus(daysBetween(focusDate, target));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(focusDate);
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (raw === "") return onChange(0);
    const n = Number(raw);
    if (Number.isFinite(n)) onChange(Math.max(0, Math.round(n)));
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <label htmlFor={id} className="field-label">
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={days === 0 ? "" : String(days)}
          onChange={handleInput}
          placeholder={placeholder}
          className="input-base pr-[8.5rem]"
        />
        <span className="pointer-events-none absolute right-[7.25rem] top-1/2 -translate-y-1/2 text-[14px] text-ink-400">
          days
        </span>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={popoverId}
          className={cn(
            "absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ink-900/40",
            open
              ? "bg-ink-900 text-cream-50"
              : "bg-cream-100 text-ink-800 hover:bg-cream-200"
          )}
        >
          <CalendarIcon />
          Pick date
        </button>
      </div>

      <p className="field-helper" aria-live="polite">
        {selected ? (
          <>
            Launch day:{" "}
            <span className="font-medium text-ink-800">
              {longDate.format(selected)}
            </span>
          </>
        ) : (
          helper
        )}
      </p>

      <AnimatePresence>
        {open && (
          <motion.div
            id={popoverId}
            role="dialog"
            aria-label="Choose launch date"
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 0.61, 0.36, 1] }}
            className="absolute right-0 z-30 mt-2 w-full max-w-[340px] origin-top-right rounded-2xl border border-ink-100 bg-white p-4 shadow-cardHover"
          >
            <div className="grid grid-cols-4 gap-1.5 pb-3 mb-3 border-b border-ink-100">
              {QUICK_PICKS.map((q) => (
                <button
                  key={q.days}
                  type="button"
                  onClick={() => pick(addDays(today, q.days))}
                  className={cn(
                    "rounded-full border px-1 py-1 text-[12px] whitespace-nowrap font-medium transition-colors duration-150",
                    days === q.days
                      ? "border-ink-900 bg-ink-900 text-cream-50"
                      : "border-ink-100 text-ink-600 hover:border-ink-800"
                  )}
                >
                  {q.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between mb-2">
              <button
                type="button"
                onClick={() =>
                  view === "days" ? shiftMonth(-1) : shiftMonth(-12)
                }
                disabled={view === "days" ? atMinMonth : atMinYear}
                aria-label={view === "days" ? "Previous month" : "Previous year"}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-600 hover:bg-cream-100 disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <Chevron dir="left" />
              </button>
              <button
                type="button"
                onClick={() => setView((v) => (v === "days" ? "months" : "days"))}
                aria-label={
                  view === "days"
                    ? `${monthTitle.format(viewMonth)}. Choose month and year`
                    : `${viewMonth.getFullYear()}. Back to days`
                }
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-serif text-[17px] text-ink-900 tracking-tightish hover:bg-cream-100 transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ink-900/40"
              >
                <span aria-live="polite">
                  {view === "days"
                    ? monthTitle.format(viewMonth)
                    : viewMonth.getFullYear()}
                </span>
                <span
                  className={cn(
                    "text-ink-400 transition-transform duration-150",
                    view === "months" && "rotate-180"
                  )}
                >
                  <Chevron dir="down" />
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  view === "days" ? shiftMonth(1) : shiftMonth(12)
                }
                aria-label={view === "days" ? "Next month" : "Next year"}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-600 hover:bg-cream-100"
              >
                <Chevron dir="right" />
              </button>
            </div>

            {view === "months" ? (
              <div className="grid grid-cols-3 gap-1.5 py-1">
                {MONTHS.map((_, m) => {
                  const year = viewMonth.getFullYear();
                  const disabled =
                    year < today.getFullYear() ||
                    (year === today.getFullYear() && m < today.getMonth());
                  const isCurrent =
                    selected &&
                    selected.getFullYear() === year &&
                    selected.getMonth() === m;
                  const isThisMonth =
                    year === today.getFullYear() && m === today.getMonth();
                  return (
                    <button
                      key={m}
                      type="button"
                      disabled={disabled}
                      onClick={() => chooseMonth(year, m)}
                      aria-label={monthTitle.format(new Date(year, m, 1))}
                      className={cn(
                        "h-12 rounded-xl text-[14px] font-medium transition-colors duration-100 outline-none focus-visible:ring-2 focus-visible:ring-ink-900/40",
                        disabled && "text-ink-200 cursor-not-allowed",
                        !disabled && !isCurrent && "text-ink-800 hover:bg-cream-100",
                        isCurrent && "bg-ink-900 text-cream-50",
                        isThisMonth && !isCurrent && "ring-1 ring-inset ring-accent/50"
                      )}
                    >
                      {MONTHS[m]}
                    </button>
                  );
                })}
              </div>
            ) : (
              <>

              <div className="grid grid-cols-7 text-center text-[11px] uppercase tracking-[0.12em] text-ink-400 mb-1">
                {WEEKDAYS.map((w) => (
                  <div key={w} className="py-1">
                    {w}
                  </div>
                ))}
              </div>

              <div
                ref={gridRef}
                role="grid"
                onKeyDown={onGridKey}
                className="grid grid-cols-7 gap-y-0.5"
              >
                {grid.map((d) => {
                  const inMonth = d.getMonth() === viewMonth.getMonth();
                  const disabled = d < minDate;
                  const isToday = sameDay(d, today);
                  const isSelected = selected ? sameDay(d, selected) : false;
                  const isFocus = sameDay(d, focusDate);
                  return (
                    <button
                      key={d.toDateString()}
                      type="button"
                      role="gridcell"
                      data-date={d.toDateString()}
                      tabIndex={isFocus ? 0 : -1}
                      disabled={disabled}
                      aria-selected={isSelected}
                      aria-label={`${ariaDate.format(d)}${isToday ? ", today" : ""}`}
                      onClick={() => pick(d)}
                      className={cn(
                        "relative mx-auto grid h-9 w-9 place-items-center rounded-full text-[14px] tabular-nums transition-colors duration-100 outline-none",
                        "focus-visible:ring-2 focus-visible:ring-ink-900/40",
                        !inMonth && "text-ink-200",
                        inMonth && !disabled && "text-ink-800",
                        disabled && "text-ink-200 cursor-not-allowed",
                        !disabled && !isSelected && "hover:bg-cream-100",
                        isSelected && "bg-ink-900 text-cream-50 font-medium"
                      )}
                    >
                      {d.getDate()}
                      {isToday && (
                        <span className="absolute bottom-1 h-1 w-1 rounded-full bg-accent" aria-hidden />
                      )}
                    </button>
                  );
                })}
              </div>
              </>
            )}

            <div className="mt-3 pt-3 border-t border-ink-100 flex items-center justify-between text-[12px] text-ink-400">
              <span>
                {selected ? (
                  <>
                    <span className="font-medium text-ink-800">{days}</span> day
                    {days === 1 ? "" : "s"} away
                  </>
                ) : (
                  "Pick your launch day"
                )}
              </span>
              {selected && (
                <button
                  type="button"
                  onClick={() => {
                    onChange(0);
                    setOpen(false);
                  }}
                  className="btn-ghost text-[12px]"
                >
                  Clear
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
      <path d="M3 9.5h18M8 2.5v4M16 2.5v4" />
    </svg>
  );
}

const CHEVRON_PATHS = {
  left: "M15 18l-6-6 6-6",
  right: "M9 6l6 6-6 6",
  down: "M6 9l6 6 6-6",
};

function Chevron({ dir }: { dir: keyof typeof CHEVRON_PATHS }) {
  const size = dir === "down" ? 14 : 16;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={CHEVRON_PATHS[dir]} />
    </svg>
  );
}
