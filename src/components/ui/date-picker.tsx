"use client";

import { createPortal } from "react-dom";

import { Icon } from "@/components/ui/icon";
import {
  formatDisplay,
  MONTH_NAMES,
  MONTH_SHORT,
  pad,
  useDatePicker,
} from "@/hooks/use-date-picker";

type DatePickerProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  min?: string;
  max?: string;
  clearable?: boolean;
  className?: string;
  ariaLabel?: string;
};

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];

const TRIGGER_BASE =
  "inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-surface px-[13px] font-heading text-[13px] font-extrabold tabular-nums tracking-[-0.01em] text-ink transition-colors hover:border-sky-300 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-60";

const PANEL_SHELL =
  "fixed z-[120] overflow-y-auto rounded-2xl border border-line bg-surface p-3 shadow-md animate-[panelIn_0.18s_ease]";

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "Chọn ngày",
  disabled,
  min,
  max,
  clearable = true,
  className,
  ariaLabel,
}: DatePickerProps) {
  const {
    baseId,
    triggerRef,
    panelRef,
    open,
    parsed,
    panelView,
    view,
    position,
    todayISO,
    days,
    isDisabled,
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
  } = useDatePicker({ id, value, onChange, min, max });

  const navButtonClass =
    "grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className={cx("relative min-w-0", className)}>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        disabled={disabled}
        role="combobox"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? `${baseId}-panel` : undefined}
        aria-label={ariaLabel}
        onClick={toggleOpen}
        onKeyDown={handleTriggerKeyDown}
        className={TRIGGER_BASE}
      >
        <Icon name="calendar" className="h-4 w-4 flex-none text-sky-700" />

        <strong
          className={cx(
            "tabular-nums",
            parsed ? "text-ink" : "font-normal text-slate-400"
          )}
        >
          {parsed ? formatDisplay(parsed) : placeholder}
        </strong>

        <Icon
          name="chevron-down"
          className={cx(
            "h-3.5 w-3.5 flex-none text-slate-400 transition-transform duration-200",
            open && "rotate-180"
          )}
        />
      </button>

      {open && position
        ? createPortal(
            <div
              ref={panelRef}
              id={`${baseId}-panel`}
              role="dialog"
              aria-label="Chọn ngày"
              onKeyDown={handleGridKeyDown}
              className={cx(PANEL_SHELL, "w-full p-3")}
              style={{
                left: position.left,
                width: position.width,
                top: position.top,
                bottom: position.bottom,
                maxHeight: position.maxHeight,
              }}
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-label={
                    panelView === "days"
                      ? "Tháng trước"
                      : panelView === "months"
                        ? "Năm trước"
                        : "Khoảng năm trước"
                  }
                  onClick={goPrev}
                  className={navButtonClass}
                >
                  <Icon name="chevron-down" className="h-4 w-4 rotate-90" />
                </button>

                {panelView === "years" ? (
                  <span className="font-heading text-[13.5px] font-extrabold tracking-[-0.01em] text-ink">
                    {title}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={togglePanelView}
                    className="rounded-lg px-2 py-1 font-heading text-[13.5px] font-extrabold tracking-[-0.01em] text-ink transition-colors hover:bg-sky-50 hover:text-sky-700"
                  >
                    {title}
                  </button>
                )}

                <button
                  type="button"
                  aria-label={
                    panelView === "days"
                      ? "Tháng sau"
                      : panelView === "months"
                        ? "Năm sau"
                        : "Khoảng năm sau"
                  }
                  onClick={goNext}
                  className={navButtonClass}
                >
                  <Icon name="chevron-down" className="h-4 w-4 -rotate-90" />
                </button>
              </div>

              {panelView === "days" ? (
                <div className="grid grid-cols-7 gap-0.5">
                  {WEEKDAYS.map((weekday) => (
                    <span
                      key={weekday}
                      className="py-1 text-center text-[10.5px] font-bold uppercase tracking-wide text-slate-400"
                    >
                      {weekday}
                    </span>
                  ))}

                  {days.map((day) => {
                    const dayDisabled = isDisabled(day.iso);
                    const isSelected = day.iso === value;
                    const isToday = day.iso === todayISO;

                    return (
                      <button
                        key={day.iso}
                        type="button"
                        id={`${baseId}-day-${day.iso}`}
                        data-date={day.iso}
                        disabled={dayDisabled}
                        aria-pressed={isSelected}
                        aria-current={isToday ? "date" : undefined}
                        autoFocus={isSelected || (!value && isToday)}
                        onClick={() => choose(day.iso)}
                        className={cx(
                          "grid h-9 w-full place-items-center rounded-lg text-[13px] font-semibold transition-colors",
                          day.inMonth ? "text-ink" : "text-slate-300",
                          !dayDisabled &&
                            !isSelected &&
                            "hover:bg-sky-50 hover:text-sky-700",
                          isToday && !isSelected && "ring-1 ring-sky-300",
                          isSelected &&
                            "bg-sky-700 text-white hover:bg-sky-800 hover:text-white",
                          dayDisabled &&
                            "cursor-not-allowed text-slate-300 opacity-50"
                        )}
                      >
                        {day.day}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {panelView === "months" ? (
                <div className="grid grid-cols-3 gap-1">
                  {MONTH_SHORT.map((label, index) => {
                    const iso = `${view.year}-${pad(index + 1)}`;
                    const monthDisabled = isDisabled(iso);
                    const isSelected =
                      parsed?.year === view.year && parsed?.month === index;
                    const isCurrent = now
                      ? view.year === now.getFullYear() &&
                        index === now.getMonth()
                      : false;

                    return (
                      <button
                        key={label}
                        type="button"
                        disabled={monthDisabled}
                        aria-pressed={isSelected}
                        aria-label={`${MONTH_NAMES[index]} năm ${view.year}`}
                        onClick={() => selectMonth(index)}
                        className={cx(
                          "grid h-9 w-full place-items-center rounded-lg text-[13px] font-semibold text-ink transition-colors",
                          !monthDisabled &&
                            !isSelected &&
                            "hover:bg-sky-50 hover:text-sky-700",
                          isCurrent && !isSelected && "ring-1 ring-sky-300",
                          isSelected &&
                            "bg-sky-700 text-white hover:bg-sky-800 hover:text-white",
                          monthDisabled &&
                            "cursor-not-allowed text-slate-300 opacity-50"
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {panelView === "years" ? (
                <div className="grid grid-cols-3 gap-1">
                  {years.map((year) => {
                    const yearDisabled = isDisabled(String(year));
                    const isSelected = parsed?.year === year;
                    const isCurrent = now ? year === now.getFullYear() : false;

                    return (
                      <button
                        key={year}
                        type="button"
                        disabled={yearDisabled}
                        aria-pressed={isSelected}
                        aria-label={`Năm ${year}`}
                        onClick={() => selectYear(year)}
                        className={cx(
                          "grid h-9 w-full place-items-center rounded-lg text-[13px] font-semibold text-ink transition-colors",
                          !yearDisabled &&
                            !isSelected &&
                            "hover:bg-sky-50 hover:text-sky-700",
                          isCurrent && !isSelected && "ring-1 ring-sky-300",
                          isSelected &&
                            "bg-sky-700 text-white hover:bg-sky-800 hover:text-white",
                          yearDisabled &&
                            "cursor-not-allowed text-slate-300 opacity-50"
                        )}
                      >
                        {year}
                      </button>
                    );
                  })}
                </div>
              ) : null}

              <div className="mt-2 flex items-center justify-between gap-2 border-t border-line-soft pt-2">
                <button
                  type="button"
                  onClick={chooseToday}
                  className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-bold text-sky-700 transition-colors hover:bg-sky-50"
                >
                  Hôm nay
                </button>

                {clearable ? (
                  <button
                    type="button"
                    onClick={clearValue}
                    className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-slate-500 transition-colors hover:bg-canvas hover:text-ink"
                  >
                    Xóa
                  </button>
                ) : null}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}