import { AnimatePresence } from "framer-motion";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import {
  CalendarPopover,
  PickDateButton,
  addDays,
  daysBetween,
  longDate,
  startOfDay,
} from "./DatePicker";

interface LaunchDateFieldProps {
  label: string;
  /** Number of days from today until the launch. 0 means "not set". */
  days: number;
  onChange: (days: number) => void;
  placeholder?: string;
  helper?: string;
}

/** A "days until" number field with a calendar to pick the day instead. */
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
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  const today = useMemo(() => startOfDay(new Date()), []);
  const selected = days > 0 ? addDays(today, days) : null;

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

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
        <PickDateButton
          ref={triggerRef}
          open={open}
          controls={popoverId}
          onClick={() => setOpen((o) => !o)}
          className="absolute right-2 top-1/2 -translate-y-1/2"
        />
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
          <CalendarPopover
            id={popoverId}
            label="Choose launch date"
            selected={selected}
            containerRef={wrapperRef}
            emptyHint="Pick your launch day"
            onClose={close}
            onPick={(d) => {
              onChange(daysBetween(today, d));
              close();
            }}
            onClear={() => {
              onChange(0);
              close();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
