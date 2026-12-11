"use client";

import { useEffect, useState } from "react";

import { Icon } from "@/components/ui/icon";
import type { Passenger, PassengerStatus } from "@/types";

const PANEL =
  "rounded-[20px] border border-line bg-surface p-[clamp(20px,2.6vw,28px)] shadow-xs";
const PANEL_TITLE =
  "font-heading text-[clamp(1.1rem,1.7vw,1.3rem)] font-extrabold leading-tight tracking-[-0.02em] text-ink";

const STAGE: Record<
  PassengerStatus,
  { label: string; className: string }
> = {
  "cho-don": { label: "Chờ đón", className: "bg-sky-100 text-sky-700" },
  "da-don": { label: "Đã lên xe", className: "bg-emerald-100 text-emerald-700" },
  "da-tra": { label: "Hoàn thành", className: "bg-emerald-100 text-emerald-700" },
};

const BADGE =
  "inline-flex items-center rounded-full px-2.5 py-[5px] text-[11px] font-bold tracking-[0.02em] whitespace-nowrap";
const ACTION =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-bold transition-colors max-[640px]:w-full";
const ACTION_DONE =
  "bg-emerald-50 text-emerald-700 shadow-[inset_0_0_0_1px_#d1fae5] hover:bg-emerald-100";

interface PassengerCardProps {
  passenger: Passenger;
  onPickUp: (ticketId: string) => void;
  onDropOff: (ticketId: string) => void;
  onCollectPayment: (ticketId: string, collectedAmount: number) => void;
  isMutating: (action: string) => boolean;
}

function PassengerCard({
  passenger,
  onPickUp,
  onDropOff,
  onCollectPayment,
  isMutating,
}: PassengerCardProps) {
  const stage = STAGE[passenger.status];
  const completed = passenger.status === "da-tra";
  const isPickingUp = isMutating(`pickup-${passenger.id}`);
  const isDroppingOff = isMutating(`dropoff-${passenger.id}`);
  const isCollecting = isMutating(`payment-${passenger.id}`);
  const [copied, setCopied] = useState(false);
  const canCollect =
    Number.isFinite(passenger.fareAmount) && passenger.fareAmount > 0;

  useEffect(() => {
    if (!copied) return;

    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  /*
   * Thu tiền theo giá vé của hành khách (một vé = một ghế). Bấm là gửi luôn,
   * không hỏi lại số tiền. Giá vé không hợp lệ (0/âm/NaN) → khoá nút để tài xế
   * biết không thu được, thay vì bấm mà không có phản hồi.
   */
  const handleCollectPayment = () => {
    if (!canCollect) return;

    onCollectPayment(passenger.id, passenger.fareAmount);
  };

  /*
   * Sao chép số điện thoại thật (chưa che). Trình duyệt có thể chặn clipboard
   * (không HTTPS / thiếu quyền) → báo lỗi, không nuốt im lặng. Thiếu SĐT thì
   * không copy chuỗi rỗng.
   */
  const handleCopyPhone = async () => {
    const phone = passenger.phone.trim();

    if (!phone) {
      alert("Hành khách chưa có số điện thoại để sao chép.");
      return;
    }

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard không khả dụng");
      }

      await navigator.clipboard.writeText(phone);
      setCopied(true);
    } catch {
      alert("Không sao chép được số điện thoại. Vui lòng thử lại.");
    }
  };

  return (
    <article
      className={`rounded-[14px] border px-4 py-3.5 ${
        completed
          ? "border-emerald-100 bg-emerald-50"
          : "border-line-soft bg-canvas"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 flex-none place-items-center rounded-full bg-navy-800 font-heading text-sm font-extrabold text-white"
          >
            {passenger.initial}
          </span>
          <div>
            <strong className="block font-heading text-sm font-bold leading-[1.3] text-ink">
              {passenger.name}
            </strong>
            <span className="mt-0.5 block text-xs font-medium text-slate-500">
              {passenger.phoneMasked}
            </span>
          </div>
        </div>

        <div className="inline-flex flex-none flex-wrap justify-end gap-1">
          <span
            className={`${BADGE} ${
              passenger.paid
                ? "bg-emerald-100 text-emerald-700"
                : "bg-[#fff1e7] text-[#9a3412]"
            }`}
          >
            {passenger.paid ? "Đã trả tiền" : "Chưa trả tiền"}
          </span>
          <span className={`${BADGE} ${stage.className}`}>{stage.label}</span>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-slate-600">
        <span className="inline-flex items-center gap-[5px]">
          <Icon name="wallet" className="h-3.5 w-3.5 text-sky-700" />
          <strong className="font-heading text-[13px] font-extrabold text-ink">
            {passenger.fare}
          </strong>
          <span>· {passenger.paymentMethod}</span>
        </span>
        <span className="inline-flex items-center gap-[5px]">
          <Icon name="pin" className="h-3.5 w-3.5 text-sky-700" />
          Đón: {passenger.pickup}
        </span>
        <span className="inline-flex items-center gap-[5px]">
          <Icon name="map" className="h-3.5 w-3.5 text-sky-700" />
          Trả: {passenger.dropoff}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 border-t border-dashed border-line pt-3 max-[640px]:flex-col">
        <button
          type="button"
          onClick={() => void handleCopyPhone()}
          className={`${ACTION} bg-sky-50 text-sky-700 hover:bg-sky-100 hover:text-sky-800`}
        >
          <Icon name="copy" className="h-[15px] w-[15px]" />
          <span>{copied ? "Đã copy" : "Copy SĐT"}</span>
        </button>

        {!passenger.paid ? (
          <button
            type="button"
            onClick={handleCollectPayment}
            disabled={isCollecting || !canCollect}
            title={canCollect ? undefined : "Giá vé không hợp lệ nên không thu được"}
            className={`${ACTION} bg-[#fff1e7] text-[#9a3412] hover:bg-orange-100 hover:text-orange-600 disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <Icon name="wallet" className="h-[15px] w-[15px]" />
            Thu tiền
          </button>
        ) : (
          <button
            type="button"
            aria-pressed={passenger.paid}
            className={`${ACTION} ${ACTION_DONE}`}
          >
            <Icon name="wallet" className="h-[15px] w-[15px]" />
            Đã trả tiền
          </button>
        )}

        {passenger.status === "cho-don" ? (
          <button
            type="button"
            onClick={() => onPickUp(passenger.id)}
            disabled={isPickingUp}
            className={`${ACTION} bg-sky-700 text-white hover:bg-sky-800 disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <Icon name="check" className="h-[15px] w-[15px]" />
            Đã lên xe
          </button>
        ) : null}

        {passenger.status === "da-don" ? (
          <button
            type="button"
            onClick={() => onDropOff(passenger.id)}
            disabled={isDroppingOff}
            aria-pressed={false}
            className={`${ACTION} bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <Icon name="check-circle" className="h-[15px] w-[15px]" />
            Đã trả khách
          </button>
        ) : null}
      </div>
    </article>
  );
}

interface PassengersPanelProps {
  passengers: Passenger[];
  vehicle: string;
  onPickUp: (ticketId: string) => void;
  onDropOff: (ticketId: string) => void;
  onCollectPayment: (ticketId: string, collectedAmount: number) => void;
  isMutating: (action: string) => boolean;
}

export function PassengersPanel({
  passengers,
  vehicle,
  onPickUp,
  onDropOff,
  onCollectPayment,
  isMutating,
}: PassengersPanelProps) {
  return (
    <section aria-labelledby="tdh-passengers-title" className={PANEL}>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3.5 gap-y-1.5">
        <h2 id="tdh-passengers-title" className={PANEL_TITLE}>
          Hành khách trên chuyến
        </h2>
        <span className="text-[11.5px] font-semibold text-slate-500">
          {passengers.length} khách · {vehicle}
        </span>
      </div>

      <div className="grid gap-3">
        {passengers.map((passenger) => (
          <PassengerCard
            key={passenger.id}
            passenger={passenger}
            onPickUp={onPickUp}
            onDropOff={onDropOff}
            onCollectPayment={onCollectPayment}
            isMutating={isMutating}
          />
        ))}
      </div>
    </section>
  );
}
