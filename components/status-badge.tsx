import {
  ORDER_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
  orderStatusTone,
  paymentTone,
} from "@/lib/format";
import type { OrderStatus, PaymentStatus } from "@/lib/types";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`badge ${orderStatusTone(status)}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={`badge ${paymentTone(status)}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {PAYMENT_STATUS_LABEL[status]}
    </span>
  );
}
