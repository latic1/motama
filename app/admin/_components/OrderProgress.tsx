import type { Order, OrderStage, PaymentStatus } from "../_lib/types";
import { Badge } from "./ui";

// An order's progress drawn as strips of cloth: each finished step is a
// strip "woven" in narrow black-and-white stripes, like the strip-woven cloth
// the garments are cut from. Unfinished steps are plain undyed strips.

export const STAGES: { id: Exclude<OrderStage, "new">; label: string; action: string }[] = [
  { id: "confirmed", label: "Confirmed", action: "Confirm order" },
  { id: "packed", label: "Packed", action: "Mark as packed" },
  { id: "shipped", label: "Shipped", action: "Mark as shipped" },
  { id: "delivered", label: "Delivered", action: "Mark as delivered" },
];

const order: OrderStage[] = ["new", "confirmed", "packed", "shipped", "delivered"];
export const stageIndex = (s: OrderStage) => order.indexOf(s);

export const nextStage = (o: Order) =>
  o.cancelled ? undefined : STAGES.find((s) => stageIndex(s.id) === stageIndex(o.stage) + 1);

export function stageLabel(o: Order) {
  if (o.cancelled) return "Cancelled";
  if (o.stage === "new") return "To confirm";
  if (o.stage === "confirmed") return "To pack";
  if (o.stage === "packed") return "To ship";
  return o.stage === "shipped" ? "Shipped" : "Delivered";
}

const woven =
  "bg-[repeating-linear-gradient(90deg,#000_0_3px,#fff_3px_4px,#000_4px_6px,#ede735_6px_7px)]";

export function OrderProgress({ o, size = "small" }: { o: Order; size?: "small" | "large" }) {
  const done = stageIndex(o.stage);
  const big = size === "large";
  return (
    <div
      role="img"
      aria-label={o.cancelled ? "Cancelled" : `${done} of 4 steps done: ${stageLabel(o)}`}
      className={`flex ${big ? "gap-1.5" : "gap-[3px]"}`}
    >
      {STAGES.map((s, i) => {
        const filled = !o.cancelled && i < done;
        return (
          <div key={s.id} className={`flex flex-col gap-1.5 ${big ? "flex-1" : ""}`}>
            <span
              className={`block rounded-[1px] ${big ? "h-3" : "h-2.5 w-6"} ${
                o.cancelled ? "bg-sale/20" : filled ? woven : "bg-muted ring-1 ring-black/10 ring-inset"
              }`}
            />
            {big && (
              <span className={`text-[12px] font-medium ${filled ? "text-black" : "text-muted-foreground"}`}>{s.label}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  awaiting: "Waiting for MoMo",
  paid: "Paid",
  "partly-refunded": "Partly refunded",
  refunded: "Refunded",
  unpaid: "Not paid",
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  const tone = status === "paid" ? "good" : status === "awaiting" || status === "unpaid" ? "action" : "quiet";
  return <Badge tone={tone}>{PAYMENT_LABEL[status]}</Badge>;
}
