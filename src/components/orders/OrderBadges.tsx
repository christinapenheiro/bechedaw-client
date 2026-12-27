import type { ReactNode } from "react";
import {
  Ban,
  CheckCircle2,
  Clock,
  Package,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  Truck,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  EscrowStatus,
  OrderStatus,
  PaymentStatus,
  RefundRequestStatus,
} from "@/types";

const ORDER_STATUS_STYLES: Record<
  OrderStatus,
  { label: string; className: string; icon: typeof Clock }
> = {
  confirmed: {
    label: "Confirmed",
    className: "bg-sky-50 text-sky-800 ring-sky-200",
    icon: CheckCircle2,
  },
  shipped: {
    label: "Shipped",
    className: "bg-indigo-50 text-indigo-800 ring-indigo-200",
    icon: Truck,
  },
  delivered: {
    label: "Delivered — awaiting confirmation",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
    icon: PackageCheck,
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    icon: CheckCircle2,
  },
  refunded: {
    label: "Refunded",
    className: "bg-stone-100 text-stone-700 ring-stone-200",
    icon: RotateCcw,
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-stone-100 text-stone-700 ring-stone-200",
    icon: Ban,
  },
};

const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus,
  { label: string; className: string; icon: typeof Clock }
> = {
  pending: {
    label: "Pending",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
    icon: Clock,
  },
  paid: {
    label: "Paid",
    className: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    icon: CheckCircle2,
  },
  failed: {
    label: "Failed",
    className: "bg-red-50 text-red-800 ring-red-200",
    icon: XCircle,
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-stone-100 text-stone-700 ring-stone-200",
    icon: Ban,
  },
  refunded: {
    label: "Refunded",
    className: "bg-stone-100 text-stone-700 ring-stone-200",
    icon: RotateCcw,
  },
};

const ESCROW_STATUS_STYLES: Record<
  EscrowStatus,
  { label: string; className: string; icon: typeof Clock }
> = {
  held: {
    label: "Escrow held",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
    icon: ShieldCheck,
  },
  released: {
    label: "Escrow released",
    className: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    icon: ShieldCheck,
  },
  refunded: {
    label: "Escrow refunded",
    className: "bg-stone-100 text-stone-700 ring-stone-200",
    icon: RotateCcw,
  },
};

const REFUND_STATUS_STYLES: Record<
  Exclude<RefundRequestStatus, "none">,
  { label: string; className: string; icon: typeof Clock }
> = {
  pending: {
    label: "Refund request pending",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
    icon: Clock,
  },
  approved: {
    label: "Refund approved",
    className: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Refund request rejected",
    className: "bg-red-50 text-red-800 ring-red-200",
    icon: XCircle,
  },
};

function BadgeShell({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
        className
      )}
    >
      {children}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const config = ORDER_STATUS_STYLES[status];
  const Icon = config.icon;
  return (
    <BadgeShell className={config.className}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {config.label}
    </BadgeShell>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const config = PAYMENT_STATUS_STYLES[status];
  const Icon = config.icon;
  return (
    <BadgeShell className={config.className}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Payment: {config.label}
    </BadgeShell>
  );
}

export function EscrowStatusBadge({ status }: { status: EscrowStatus }) {
  const config = ESCROW_STATUS_STYLES[status];
  const Icon = config.icon;
  return (
    <BadgeShell className={config.className}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {config.label}
    </BadgeShell>
  );
}

export function RefundStatusBadge({
  status,
}: {
  status: RefundRequestStatus;
}) {
  if (status === "none") return null;
  const config = REFUND_STATUS_STYLES[status];
  const Icon = config.icon;
  return (
    <BadgeShell className={config.className}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {config.label}
    </BadgeShell>
  );
}

export function ItemPlaceholder({ className }: { className?: string }) {
  return <Package className={className} aria-hidden="true" />;
}
