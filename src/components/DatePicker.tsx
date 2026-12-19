import { AnimatePresence, motion } from "framer-motion";
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "../lib/utils";

/*
 * Shared calendar used by every date / "days until" field:
 * the gap calculator's launch window and the diagnostic's next drop date.
 * Past dates are disabled; `minOffset` sets the first pickable day.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const QUICK_PICKS = [
  { label: "1 week", days: 7 },
  { label: "2 weeks", days: 14 },
  { label: "30 days", days: 30 },
  { label: "60 days", days: 60 },
];

export function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Whole calendar days between two local dates (DST-safe via rounding). */
export function daysBetween(from: Date, to: Date) {
  return Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS);
}

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export const longDate = new Intl.DateTimeFormat(undefined, {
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

interface CalendarPopoverProps {
  id: string;
  /** Accessible name for the dialog, e.g. "Choose launch date". */
  label: string;
  selected: Date | null;
  onPick: (d: Date) => void;
  onClear: () => void;
  /** Called on Escape or a click outside `containerRef`. */
  onClose: () => void;
  /** The field wrapper; clicks inside it don't close the calendar. */
  containerRef: React.RefObject<HTMLElement>;
  emptyHint?: string;
  /** First pickable day, counted from today. 1 = tomorrow (default), 0 = today. */
  minOffset?: number;
}

export function CalendarPopover({
  id,
  label,
  selected,
  onPick,
  onClear,
  onClose,
  containerRef,
  emptyHint = "Pick a date",
  minOffset = 1,
}: CalendarPopoverProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const today = useMemo(() => startOfDay(new Date()), []);
  const minDate = addDays(today, minOffset);
  const initial = selected && selected >= minDate ? selected : minDate;
  const selectedDays = selected ? daysBetween(today, selected) : 0;

  const [view, setView] = useState<"days" | "months">("days");
  const [viewMonth, setViewMonth] = useState(
    () => new Date(initial.getFullYear(), initial.getMonth(), 1)
  );
  const [focusDate, setFocusDate] = useState<Date>(initial);

  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [containerRef, onClose]);

  // Move keyboard focus to the active day when it changes.
  useEffect(() => {
    const key = focusDate.toDateString();
    const el = gridRef.current?.querySelector<HTMLButtonElement>(
      `[data-date="${key}"]`
    );
    el?.focus({ preventScroll: true });
  }, [focusDate, viewMonth]);

  const grid = useMemo(() => buildMonthGrid(viewMonth), [viewMonth]);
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
    if (startOfDay(d) < minDate) return;
    onPick(startOfDay(d));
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

  return (
    <motion.div
      id={id}
      role="dialog"
      aria-label={label}
      initial={{ opacity: 0, y: -4, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -4, scale: 0.98 }}
      transition={{ duration: 0.16, ease: [0.22, 0.61, 0.36, 1] }}
      className="absolute right-0 z-30 mt-2 w-full min-w-[280px] max-w-[340px] origin-top-right rounded-2xl border border-ink-100 bg-white p-4 shadow-cardHover"
    >
        <div className="grid grid-cols-4 gap-1.5 pb-3 mb-3 border-b border-ink-100">
          {QUICK_PICKS.map((q) => (
            <button
              key={q.days}
              type="button"
              onClick={() => pick(addDays(today, q.days))}
              className={cn(
                "rounded-full border px-1 py-1 text-[12px] whitespace-nowrap font-medium transition-colors duration-150",
                selectedDays === q.days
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
            {!selected ? (
              emptyHint
            ) : selectedDays === 0 ? (
              "That's today"
            ) : (
              <>
                <span className="font-medium text-ink-800">{selectedDays}</span> day
                {selectedDays === 1 ? "" : "s"} away
              </>
            )}
          </span>
          {selected && (
            <button
              type="button"
              onClick={onClear}
              className="btn-ghost text-[12px]"
            >
              Clear
            </button>
          )}
        </div>
    </motion.div>
  );
}

export function CalendarIcon() {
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

interface PickDateButtonProps {
  open: boolean;
  controls: string;
  onClick: () => void;
  className?: string;
}

export const PickDateButton = forwardRef<HTMLButtonElement, PickDateButtonProps>(
  function PickDateButton({ open, controls, onClick, className }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={controls}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ink-900/40",
          open
            ? "bg-ink-900 text-cream-50"
            : "bg-cream-100 text-ink-800 hover:bg-cream-200",
          className
        )}
      >
        <CalendarIcon />
        Pick date
      </button>
    );
  }
);

/** "2027-02-13" -> local Date, or null when empty / malformed. */
export function parseISODate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Local Date -> "2027-02-13" (the same format a native date input uses). */
export function toISODate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

interface DateInputProps {
  id: string;
  /** "YYYY-MM-DD", or "" when not set. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Accessible name for the calendar dialog. */
  dialogLabel?: string;
  describedBy?: string;
  invalid?: boolean;
  minOffset?: number;
}

/** A date field that opens the shared calendar; stores YYYY-MM-DD. */
export function DateInput({
  id,
  value,
  onChange,
  placeholder = "Select a date",
  dialogLabel = "Choose a date",
  describedBy,
  invalid,
  minOffset = 0,
}: DateInputProps) {
  const popoverId = `${id}-calendar`;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const selected = parseISODate(value);
  const today = useMemo(() => startOfDay(new Date()), []);
  const away = selected ? daysBetween(today, selected) : null;

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={popoverId}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className={cn(
          "input-base flex items-center justify-between gap-3 text-left",
          open && "border-ink-800 ring-4 ring-ink-900/[0.06]"
        )}
      >
        <span className={cn("truncate", !selected && "text-ink-200")}>
          {selected ? longDate.format(selected) : placeholder}
        </span>
        <span className="flex shrink-0 items-center gap-2 text-[13px] text-ink-400">
          {away !== null && away >= 0 && (
            <span className="hidden sm:inline tabular-nums">
              {away === 0 ? "today" : `in ${away}d`}
            </span>
          )}
          <CalendarIcon />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <CalendarPopover
            id={popoverId}
            label={dialogLabel}
            selected={selected}
            containerRef={wrapperRef}
            minOffset={minOffset}
            onClose={close}
            onPick={(d) => {
              onChange(toISODate(d));
              close();
            }}
            onClear={() => {
              onChange("");
              close();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
