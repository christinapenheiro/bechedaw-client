"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Ban,
  CircleCheck,
  CircleX,
  PackageCheck,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import {
  CheckoutResultCard,
  RESULT_PRIMARY_ACTION,
  RESULT_SECONDARY_ACTION,
} from "@/components/checkout/CheckoutResultCard";

const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

function readParam(value: string | null, maxLength = 120): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function readListingId(value: string | null): string | null {
  const candidate = readParam(value, 24);
  return candidate && OBJECT_ID_PATTERN.test(candidate) ? candidate : null;
}

function ResultDetails({ rows }: { rows: Array<{ label: string; value: string }> }) {
  if (rows.length === 0) return null;
  return (
    <dl className="space-y-2.5 rounded-2xl border border-border bg-card-muted/60 p-4 text-sm">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
        >
          <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
            {row.label}
          </dt>
          <dd className="break-all font-semibold text-foreground sm:text-right">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function CheckoutSuccessView() {
  const searchParams = useSearchParams();
  const orderId = readListingId(searchParams.get("orderId"));
  const rawOrderId = readParam(searchParams.get("orderId"), 80);
  const transactionId = readParam(searchParams.get("transactionId"), 120);

  if (!orderId) {
    return (
      <CheckoutResultCard
        tone="warning"
        icon={<TriangleAlert className="h-8 w-8" aria-hidden="true" />}
        eyebrow="Payment status"
        title="We couldn't find an order reference"
        description="If you just completed a payment, your order may still be processing. Check My Orders in a moment, or contact support with your transaction reference if it doesn't appear."
        actions={
          <>
            <Link href="/dashboard/user/orders" className={RESULT_PRIMARY_ACTION}>
              View my orders
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/browse" className={RESULT_SECONDARY_ACTION}>
              Browse listings
            </Link>
          </>
        }
      >
        <ResultDetails
          rows={[
            ...(transactionId
              ? [{ label: "Transaction reference", value: transactionId }]
              : []),
            ...(rawOrderId
              ? [{ label: "Order reference", value: rawOrderId }]
              : []),
          ]}
        />
      </CheckoutResultCard>
    );
  }

  const shortOrderRef = `#${orderId.slice(-8).toUpperCase()}`;

  return (
    <CheckoutResultCard
      tone="success"
      icon={<CircleCheck className="h-8 w-8" aria-hidden="true" />}
      eyebrow="Payment successful"
      title="Your order is confirmed"
      description="We verified your BDT payment with SSLCommerz and created your order. The item is now marked sold to other buyers."
      actions={
        <>
          <Link
            href={`/dashboard/user/orders/${encodeURIComponent(orderId)}`}
            className={RESULT_PRIMARY_ACTION}
          >
            View order details
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/dashboard/user/orders" className={RESULT_SECONDARY_ACTION}>
            All my orders
          </Link>
        </>
      }
    >
      <ResultDetails
        rows={[
          { label: "Order reference", value: shortOrderRef },
          ...(transactionId
            ? [{ label: "Transaction ID", value: transactionId }]
            : []),
        ]}
      />

      <div className="mt-4 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
          <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Payment: Paid
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
          <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Order: Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Escrow: Held
        </span>
      </div>

      <div className="mt-5 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-bold text-foreground">What happens next</h2>
        <ol className="mt-3 space-y-2.5 text-sm leading-relaxed text-muted">
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
              1
            </span>
            The seller is notified and prepares the item for delivery to the
            shipping address you provided.
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
              2
            </span>
            When the item arrives, confirm receipt from your order so the seller
            knows delivery is complete.
          </li>
          <li className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
              3
            </span>
            Once both you and the seller confirm delivery, the order completes
            and the held escrow funds are released to the seller.
          </li>
        </ol>
      </div>
    </CheckoutResultCard>
  );
}

interface OutcomeCopy {
  eyebrow: string;
  title: string;
  description: string;
  needsSupport: boolean;
}

const FAIL_OUTCOMES: Record<string, OutcomeCopy> = {
  payment_failed: {
    eyebrow: "Payment failed",
    title: "Your payment wasn't completed",
    description:
      "The payment was declined or could not be completed. No order was created and the item reservation was released, so you can try again if it is still available.",
    needsSupport: false,
  },
  verification_failed: {
    eyebrow: "Payment not verified",
    title: "We couldn't verify this payment",
    description:
      "The payment response did not pass server-side verification, so no order was created. Please try again or use another payment method.",
    needsSupport: true,
  },
  invalid_callback: {
    eyebrow: "Payment not verified",
    title: "We couldn't verify this payment",
    description:
      "The payment response was incomplete, so no order was created. Please try again from checkout.",
    needsSupport: false,
  },
  unknown_transaction: {
    eyebrow: "Payment not found",
    title: "We couldn't match that payment",
    description:
      "This payment reference doesn't match an active checkout, so no order was created. Start checkout again from the listing to make a new payment.",
    needsSupport: false,
  },
  amount_mismatch: {
    eyebrow: "Payment not verified",
    title: "The payment amount didn't match this listing",
    description:
      "The returned payment amount didn't match the listing price, so no order was created. If you believe money left your account, contact support with the transaction reference below before trying again.",
    needsSupport: true,
  },
  payment_not_completed: {
    eyebrow: "Payment not completed",
    title: "We couldn't complete your order",
    description:
      "Your payment was received, but the item could not be finalized, so no order was created. Please contact support with the transaction reference below before trying again.",
    needsSupport: true,
  },
  verification_unavailable: {
    eyebrow: "Verification pending",
    title: "We couldn't confirm your payment right now",
    description:
      "The payment gateway is temporarily unavailable, so no order has been created yet. If you completed a payment, please don't pay again—contact support with the transaction reference below so we can reconcile it.",
    needsSupport: true,
  },
  processing_error: {
    eyebrow: "Payment needs review",
    title: "We hit a problem finalizing your payment",
    description:
      "No order has been confirmed yet. If you completed a payment, please don't pay again—contact support with the transaction reference below so we can check it.",
    needsSupport: true,
  },
  order_missing: {
    eyebrow: "Payment needs review",
    title: "Your payment needs a manual check",
    description:
      "We recorded your payment but couldn't locate its order details. Please contact support with the transaction reference below so we can resolve it.",
    needsSupport: true,
  },
};

const DEFAULT_FAIL_OUTCOME: OutcomeCopy = {
  eyebrow: "Payment not completed",
  title: "Your payment wasn't completed",
  description:
    "No order was created for this checkout. You can return to the listing and try again if the item is still available.",
  needsSupport: false,
};

function RetryActions({
  listingId,
  retryLabel,
}: {
  listingId: string | null;
  retryLabel: string;
}) {
  if (listingId) {
    return (
      <>
        <Link href={`/checkout/${listingId}`} className={RESULT_PRIMARY_ACTION}>
          {retryLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link href={`/listings/${listingId}`} className={RESULT_SECONDARY_ACTION}>
          Back to listing
        </Link>
        <Link href="/browse" className={RESULT_SECONDARY_ACTION}>
          Browse listings
        </Link>
      </>
    );
  }
  return (
    <>
      <Link href="/browse" className={RESULT_PRIMARY_ACTION}>
        Browse listings
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
      <Link href="/" className={RESULT_SECONDARY_ACTION}>
        Back to home
      </Link>
    </>
  );
}

export function CheckoutFailView() {
  const searchParams = useSearchParams();
  const reason = readParam(searchParams.get("reason"), 60);
  const listingId = readListingId(searchParams.get("listingId"));
  const transactionId = readParam(searchParams.get("transactionId"), 120);
  const outcome = (reason && FAIL_OUTCOMES[reason]) || DEFAULT_FAIL_OUTCOME;

  return (
    <CheckoutResultCard
      tone="danger"
      icon={<CircleX className="h-8 w-8" aria-hidden="true" />}
      eyebrow={outcome.eyebrow}
      title={outcome.title}
      description={outcome.description}
      actions={<RetryActions listingId={listingId} retryLabel="Retry payment" />}
    >
      <ResultDetails
        rows={[
          ...(transactionId
            ? [{ label: "Transaction reference", value: transactionId }]
            : []),
          ...(reason
            ? [{ label: "Failure reference", value: reason }]
            : []),
        ]}
      />
      {outcome.needsSupport ? (
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Keep the transaction reference above handy when contacting support.
          Do not send your card or PIN details to anyone.
        </p>
      ) : null}
    </CheckoutResultCard>
  );
}

export function CheckoutCancelView() {
  const searchParams = useSearchParams();
  const reason = readParam(searchParams.get("reason"), 60);
  const listingId = readListingId(searchParams.get("listingId"));
  const transactionId = readParam(searchParams.get("transactionId"), 120);

  const outcome =
    reason && reason !== "payment_cancelled" ? FAIL_OUTCOMES[reason] : undefined;

  return (
    <CheckoutResultCard
      tone="warning"
      icon={<Ban className="h-8 w-8" aria-hidden="true" />}
      eyebrow={outcome?.eyebrow ?? "Checkout cancelled"}
      title={outcome?.title ?? "You cancelled the payment"}
      description={
        outcome?.description ??
        "You cancelled the payment before it was completed. No order was created and the item reservation was released, so the listing is available again if still active."
      }
      actions={<RetryActions listingId={listingId} retryLabel="Try checkout again" />}
    >
      <ResultDetails
        rows={[
          ...(transactionId
            ? [{ label: "Transaction reference", value: transactionId }]
            : []),
        ]}
      />
    </CheckoutResultCard>
  );
}
