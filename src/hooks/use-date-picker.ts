"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import { usePopoverPosition } from "@/hooks/use-popover-position";

export type PanelView = "days" | "months" | "years";

export type CalendarDay = {
  iso: string;
  day: number;
  inMonth: boolean;
};

export type ParsedValue = {
  year: number;
  month: number | null;
  day: number | null;
};

export const MONTH_NAMES = [
  "Tháng 1",
  "Tháng 2",
  "Tháng 3",
  "Tháng 4",
  "Tháng 5",
  "Tháng 6",
  "Tháng 7",
  "Tháng 8",
  "Tháng 9",
  "Tháng 10",
  "Tháng 11",
  "Tháng 12",
];
export const MONTH_SHORT = MONTH_NAMES.map((_, index) => `Th${index + 1}`);
const YEAR_RANGE = 12;

export function pad(value: number) {
  return String(value).padStart(2, "0");
}

function parseValue(value?: string | null): ParsedValue | null {
  if (!value) return null;

  let match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    const date = new Date(year, month, day);
    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month ||
      date.getDate() !== day
    ) {
      return null;
    }
    return { year, month, day };
  }

  match = /^(\d{4})-(\d{2})$/.exec(value);
  if (match) {
    const month = Number(match[2]) - 1;
    if (month < 0 || month > 11) return null;
    return { year: Number(match[1]), month, day: null };
  }

  match = /^(\d{4})$/.exec(value);
  if (match) {
    return { year: Number(match[1]), month: null, day: null };
  }

  return null;
}

function toISO(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatDisplay(parsed: ParsedValue | null) {
  if (!parsed) return "";
  if (parsed.month !== null) {
    const base = `${pad(parsed.month + 1)}/${parsed.year}`;
    return parsed.day !== null ? `${pad(parsed.day)}/${base}` : base;
  }
  return String(parsed.year);
}

function buildCalendar(year: number, month: number): CalendarDay[] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - offset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + index
    );
    return {
      iso: toISO(date),
      day: date.getDate(),
      inMonth: date.getMonth() === month,
    };
  });
}

function shiftDate(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

interface UseDatePickerProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
}

export function useDatePicker({
  id,
  value,
  onChange,
  min,
  max,
}: UseDatePickerProps) {
  const generatedId = useId();
  const baseId = id ?? `date-${generatedId}`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const parsed = parseValue(value);
  const [panelView, setPanelView] = useState<PanelView>("days");
  const [view, setView] = useState(() => {
    const date = parsed
      ? new Date(parsed.year, parsed.month ?? 0, parsed.day ?? 1)
      : null;
    return date
      ? { year: date.getFullYear(), month: date.getMonth() }
      : { year: 2000, month: 0 };
  });
  const position = usePopoverPosition(open, triggerRef, 300, 440);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const now = open ? new Date() : null;
  const todayISO = now ? toISO(now) : "";
  const days = buildCalendar(view.year, view.month);

  const isDisabled = (iso: string) =>
    Boolean((min && iso < min) || (max && iso > max));

  const todayValue = now ? todayISO : "";

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const openPicker = () => {
    const current = parseValue(value);
    const date = current
      ? new Date(current.year, current.month ?? 0, current.day ?? 1)
      : new Date();
    setView({ year: date.getFullYear(), month: date.getMonth() });
    setPanelView("days");
    setOpen(true);
  };

  const toggleOpen = () => (open ? setOpen(false) : openPicker());

  const choose = (iso: string) => {
    if (isDisabled(iso)) return;
    onChange(iso);
    close();
  };

  const chooseToday = () => choose(todayValue);

  const clearValue = () => {
    onChange("");
    close();
  };

  const yearStart = Math.floor(view.year / YEAR_RANGE) * YEAR_RANGE;
  const years = Array.from(
    { length: YEAR_RANGE },
    (_, index) => yearStart + index
  );

  const goPrev = () => {
    if (panelView === "days") {
      const date = new Date(view.year, view.month - 1, 1);
      setView({ year: date.getFullYear(), month: date.getMonth() });
    } else if (panelView === "months") {
      setView((current) => ({ ...current, year: current.year - 1 }));
    } else {
      setView((current) => ({ ...current, year: current.year - YEAR_RANGE }));
    }
  };

  const goNext = () => {
    if (panelView === "days") {
      const date = new Date(view.year, view.month + 1, 1);
      setView({ year: date.getFullYear(), month: date.getMonth() });
    } else if (panelView === "months") {
      setView((current) => ({ ...current, year: current.year + 1 }));
    } else {
      setView((current) => ({ ...current, year: current.year + YEAR_RANGE }));
    }
  };

  const selectMonth = (month: number) => {
    if (isDisabled(`${view.year}-${pad(month + 1)}`)) return;
    setView((current) => ({ ...current, month }));
    setPanelView("days");
  };

  const selectYear = (year: number) => {
    if (isDisabled(String(year))) return;
    setView((current) => ({ ...current, year }));
    setPanelView("months");
  };

  const togglePanelView = () => {
    setPanelView(panelView === "days" ? "months" : "years");
  };

  const focusDay = (date: Date) => {
    const iso = toISO(date);
    const inCurrentMonth =
      date.getFullYear() === view.year && date.getMonth() === view.month;

    if (!inCurrentMonth) {
      setView({ year: date.getFullYear(), month: date.getMonth() });
    }

    window.requestAnimationFrame(() => {
      document.getElementById(`${baseId}-day-${iso}`)?.focus();
    });
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openPicker();
    }
  };

  const handleGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }

    if (panelView !== "days") return;

    const active = document.activeElement as HTMLElement | null;
    const iso = active?.getAttribute("data-date");
    if (!iso) return;
    const date = parseValue(iso);
    if (!date || date.month === null || date.day === null) return;
    const current = new Date(date.year, date.month, date.day);

    let next: Date | null = null;

    if (event.key === "ArrowLeft") next = shiftDate(current, -1);
    if (event.key === "ArrowRight") next = shiftDate(current, 1);
    if (event.key === "ArrowUp") next = shiftDate(current, -7);
    if (event.key === "ArrowDown") next = shiftDate(current, 7);
    if (event.key === "Home") {
      next = shiftDate(current, -((current.getDay() + 6) % 7));
    }
    if (event.key === "End") {
      next = shiftDate(current, 6 - ((current.getDay() + 6) % 7));
    }
    if (event.key === "PageUp") {
      next = new Date(
        current.getFullYear(),
        current.getMonth() - 1,
        current.getDate()
      );
    }
    if (event.key === "PageDown") {
      next = new Date(
        current.getFullYear(),
        current.getMonth() + 1,
        current.getDate()
      );
    }

    if (next) {
      event.preventDefault();
      focusDay(next);
    }
  };

  const title =
    panelView === "days"
      ? `${MONTH_NAMES[view.month]}, ${view.year}`
      : panelView === "months"
        ? String(view.year)
        : `${yearStart} – ${yearStart + YEAR_RANGE - 1}`;

  return {
    baseId,
    triggerRef,
    panelRef,
    open,
    parsed,
    panelView,
    setPanelView,
    view,
    position,
    todayISO,
    days,
    isDisabled,
    close,
    choose,
    years,
    goPrev,
    goNext,
    selectMonth,
    selectYear,
    handleGridKeyDown,
    handleTriggerKeyDown,
    toggleOpen,
    togglePanelView,
    chooseToday,
    clearValue,
    title,
    now,
  };
}