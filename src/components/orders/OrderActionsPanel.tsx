"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  Clock,
  PackageCheck,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  TriangleAlert,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiClientError } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import {
  refundRequestSchema,
  shipOrderSchema,
  type RefundRequestFormValues,
  type ShipOrderFormValues,
} from "@/schemas/orders";
import {
  confirmBuyerDelivery,
  confirmSellerDelivery,
  requestOrderRefund,
  shipOrder,
} from "@/services/orders";
import type { Order } from "@/types";

type ActionPanel = "ship" | "confirm-buyer" | "confirm-seller" | "refund" | null;

interface OrderActionsPanelProps {
  order: Order;
  isBuyer: boolean;
  isSeller: boolean;
  onOrderUpdated: (order: Order) => void;
  onRefresh: () => void;
}

const REFUND_ELIGIBLE_STATUSES = ["confirmed", "shipped", "delivered"];

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiClientError ? error.message : fallback;
}

export function OrderActionsPanel({
  order,
  isBuyer,
  isSeller,
  onOrderUpdated,
  onRefresh,
}: OrderActionsPanelProps) {
  const [panel, setPanel] = useState<ActionPanel>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmPending, setConfirmPending] = useState(false);

  const shipForm = useForm<ShipOrderFormValues>({
    resolver: zodResolver(shipOrderSchema),
    defaultValues: { courierName: "", trackingNumber: "" },
  });

  const refundForm = useForm<RefundRequestFormValues>({
    resolver: zodResolver(refundRequestSchema),
    defaultValues: { reason: "" },
  });

  const refundPending = order.refundRequest.status === "pending";
  const inDeliveryWindow = REFUND_ELIGIBLE_STATUSES.includes(order.status);
  const canConfirmDelivery = inDeliveryWindow && !refundPending;
  const canRequestRefund =
    isBuyer &&
    inDeliveryWindow &&
    order.paymentStatus === "paid" &&
    order.escrowStatus === "held" &&
    order.payment?.status === "paid" &&
    !refundPending &&
    order.refundRequest.status !== "approved";

  function openPanel(next: Exclude<ActionPanel, null>): void {
    setActionError(null);
    setPanel((current) => (current === next ? null : next));
  }

  function closePanel(): void {
    setActionError(null);
    setPanel(null);
    shipForm.reset({ courierName: "", trackingNumber: "" });
    refundForm.reset({ reason: "" });
  }

  function reportActionError(error: unknown, fallback: string): void {
    const message = errorMessage(error, fallback);
    setActionError(message);
    toast.error(message);
  }

  async function handleShip(values: ShipOrderFormValues): Promise<void> {
    setActionError(null);
    try {
      const updated = await shipOrder(order.id, {
        courierName: values.courierName || undefined,
        trackingNumber: values.trackingNumber || undefined,
      });
      onOrderUpdated(updated);
      toast.success("Order marked as shipped. The buyer has been notified.");
      closePanel();
    } catch (error) {
      if (error instanceof ApiClientError && error.details?.length) {
        let mapped = false;
        for (const detail of error.details) {
          if (
            detail.field === "courierName" ||
            detail.field === "trackingNumber"
          ) {
            shipForm.setError(detail.field, {
              type: "server",
              message: detail.message,
            });
            mapped = true;
          }
        }
        if (mapped) return;
      }
      reportActionError(
        error,
        "Could not mark the order as shipped. Please try again."
      );
    }
  }

  async function handleConfirmDelivery(kind: "buyer" | "seller"): Promise<void> {
    if (confirmPending) return;
    setConfirmPending(true);
    setActionError(null);
    try {
      const updated =
        kind === "buyer"
          ? await confirmBuyerDelivery(order.id)
          : await confirmSellerDelivery(order.id);
      onOrderUpdated(updated);
      setPanel(null);
      if (updated.status === "completed") {
        toast.success(
          "Order completed! Both confirmations are recorded and escrow has been released."
        );
      } else {
        toast.success(
          kind === "buyer"
            ? "Receipt confirmed. Waiting for the seller to confirm delivery."
            : "Delivery confirmed. Waiting for the buyer to confirm receipt."
        );
      }
    } catch (error) {
      reportActionError(
        error,
        "Could not record your delivery confirmation. Please try again."
      );
    } finally {
      setConfirmPending(false);
    }
  }

  async function handleRefundRequest(
    values: RefundRequestFormValues
  ): Promise<void> {
    setActionError(null);
    try {
      const updated = await requestOrderRefund(order.id, {
        reason: values.reason,
      });
      onOrderUpdated(updated);
      toast.success(
        "Refund request submitted. An admin will review it before any refund is issued."
      );
      closePanel();
    } catch (error) {
      if (error instanceof ApiClientError && error.details?.length) {
        const detail = error.details.find((entry) => entry.field === "reason");
        if (detail) {
          refundForm.setError("reason", {
            type: "server",
            message: detail.message,
          });
          return;
        }
      }
      reportActionError(
        error,
        "Could not submit your refund request. Please try again."
      );
    }
  }

  const errorBanner = actionError ? (
    <div
      role="alert"
      className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-900"
    >
      <p className="flex items-start gap-2 leading-relaxed">
        <TriangleAlert
          className="mt-0.5 h-4 w-4 shrink-0"
          aria-hidden="true"
        />
        <span>{actionError}</span>
      </p>
      <Button
        variant="outline"
        size="sm"
        className="mt-3"
        onClick={() => {
          setActionError(null);
          onRefresh();
        }}
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Refresh order
      </Button>
    </div>
  ) : null;

  return (
    <section
      aria-labelledby="order-actions-heading"
      className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
    >
      <h2
        id="order-actions-heading"
        className="text-base font-bold text-foreground"
      >
        Order actions
      </h2>

      <div className="mt-4 space-y-4">
        {errorBanner}

        {!isBuyer && !isSeller ? (
          <p className="text-sm leading-relaxed text-muted">
            You have read-only access to this order. No delivery or refund
            actions are available for your account.
          </p>
        ) : null}

        {order.status === "refunded" || order.paymentStatus === "refunded" ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-card-muted/60 p-4 text-sm leading-relaxed text-muted">
            <RotateCcw
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p>
              This order has been refunded through the original payment method.
              No further delivery confirmations or refund requests are needed.
            </p>
          </div>
        ) : null}

        {order.status === "completed" ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm leading-relaxed text-emerald-900">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <p>
              {isBuyer
                ? "Both sides confirmed delivery and escrow was released to the seller. You can leave a review below."
                : "Both sides confirmed delivery and the escrow funds were released to you."}
            </p>
          </div>
        ) : null}

        {isSeller && inDeliveryWindow ? (
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Seller delivery
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Mark the item as shipped, then confirm delivery from your side.
                The order completes once both you and the buyer confirm.
              </p>
            </div>

            {refundPending ? (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm leading-relaxed text-amber-900">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                  A refund request is pending admin review. Delivery
                  confirmations are paused until it is resolved.
                </p>
              </div>
            ) : null}

            {order.status === "confirmed" && !refundPending ? (
              <div>
                {panel !== "ship" ? (
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => openPanel("ship")}
                  >
                    <Truck className="h-4 w-4" aria-hidden="true" />
                    Mark as shipped
                  </Button>
                ) : (
                  <form
                    onSubmit={shipForm.handleSubmit(handleShip)}
                    noValidate
                    className="rounded-2xl border border-border bg-card-muted/50 p-4"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      Shipping details
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Courier and tracking details are optional, but they help
                      the buyer track the delivery.
                    </p>
                    <div className="mt-3 space-y-3">
                      <Field
                        id="ship-courier"
                        label="Courier name"
                        error={shipForm.formState.errors.courierName?.message}
                      >
                        <Input
                          id="ship-courier"
                          placeholder="e.g. Pathao, Sundarban"
                          invalid={Boolean(
                            shipForm.formState.errors.courierName
                          )}
                          aria-describedby={
                            shipForm.formState.errors.courierName
                              ? "ship-courier-error"
                              : undefined
                          }
                          {...shipForm.register("courierName")}
                        />
                      </Field>
                      <Field
                        id="ship-tracking"
                        label="Tracking number"
                        error={shipForm.formState.errors.trackingNumber?.message}
                      >
                        <Input
                          id="ship-tracking"
                          placeholder="e.g. 123456789"
                          invalid={Boolean(
                            shipForm.formState.errors.trackingNumber
                          )}
                          aria-describedby={
                            shipForm.formState.errors.trackingNumber
                              ? "ship-tracking-error"
                              : undefined
                          }
                          {...shipForm.register("trackingNumber")}
                        />
                      </Field>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        type="submit"
                        size="sm"
                        loading={shipForm.formState.isSubmitting}
                        disabled={shipForm.formState.isSubmitting}
                      >
                        <Truck className="h-4 w-4" aria-hidden="true" />
                        Confirm shipment
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={shipForm.formState.isSubmitting}
                        onClick={closePanel}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            ) : null}

            <div>
              {order.sellerConfirmedDelivery ? (
                <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-sm leading-relaxed text-emerald-900">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <p>
                    You confirmed delivery
                    {order.sellerDeliveredAt
                      ? ` on ${formatDate(order.sellerDeliveredAt)}`
                      : ""}
                    . Waiting for the buyer to confirm receipt.
                  </p>
                </div>
              ) : refundPending ? null : panel === "confirm-seller" ? (
                <div className="rounded-2xl border border-border bg-card-muted/50 p-4">
                  <p className="text-sm font-medium text-foreground">
                    Confirm this order was shipped and delivered to the buyer?
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    If the buyer has already confirmed receipt, the order
                    completes immediately and escrow is released to you.
                    Otherwise the status moves to Delivered and waits for the
                    buyer.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      loading={confirmPending}
                      disabled={confirmPending}
                      onClick={() => void handleConfirmDelivery("seller")}
                    >
                      <PackageCheck className="h-4 w-4" aria-hidden="true" />
                      Confirm delivery
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={confirmPending}
                      onClick={closePanel}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => openPanel("confirm-seller")}
                >
                  <PackageCheck className="h-4 w-4" aria-hidden="true" />
                  Shipped and Delivered
                </Button>
              )}
            </div>
          </div>
        ) : null}

        {isBuyer && inDeliveryWindow ? (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-foreground">
                Buyer receipt confirmation
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Confirm once the physical item arrives. Your confirmation is
                paired with the seller&apos;s to complete the order.
              </p>
            </div>

            {refundPending ? (
              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm leading-relaxed text-amber-900">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>
                  You have a refund request awaiting admin review. Receipt
                  confirmations are paused until an admin resolves it.
                </p>
              </div>
            ) : order.buyerConfirmedDelivery ? (
              <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-sm leading-relaxed text-emerald-900">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <p>
                  You confirmed receipt
                  {order.buyerDeliveredAt
                    ? ` on ${formatDate(order.buyerDeliveredAt)}`
                    : ""}
                  . Waiting for the seller to confirm delivery.
                </p>
              </div>
            ) : canConfirmDelivery ? (
              panel === "confirm-buyer" ? (
                <div className="rounded-2xl border border-border bg-card-muted/50 p-4">
                  <p className="text-sm font-medium text-foreground">
                    Confirm you have received this item?
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    If the seller has already confirmed delivery, the order
                    completes immediately and escrow is released to the seller.
                    Otherwise the status moves to Delivered and waits for the
                    seller.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      loading={confirmPending}
                      disabled={confirmPending}
                      onClick={() => void handleConfirmDelivery("buyer")}
                    >
                      <PackageCheck className="h-4 w-4" aria-hidden="true" />
                      Confirm receipt
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={confirmPending}
                      onClick={closePanel}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  className="w-full"
                  onClick={() => openPanel("confirm-buyer")}
                >
                  <PackageCheck className="h-4 w-4" aria-hidden="true" />
                  Received / Delivered
                </Button>
              )
            ) : null}

            {canRequestRefund ? (
              <div className="border-t border-border pt-4">
                {panel === "refund" ? (
                  <form
                    onSubmit={refundForm.handleSubmit(handleRefundRequest)}
                    noValidate
                    className="rounded-2xl border border-border bg-card-muted/50 p-4"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      Request a refund
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">
                      Explain why you are requesting a refund. An admin
                      reviews every request. If approved, the original
                      SSLCommerz payment is refunded. Delivery confirmations
                      are paused while the request is pending.
                    </p>
                    <div className="mt-3">
                      <Field
                        id="refund-reason"
                        label="Reason for refund"
                        required
                        error={refundForm.formState.errors.reason?.message}
                      >
                        <Textarea
                          id="refund-reason"
                          rows={3}
                          placeholder="Tell us what went wrong with this order…"
                          invalid={Boolean(refundForm.formState.errors.reason)}
                          aria-describedby={
                            refundForm.formState.errors.reason
                              ? "refund-reason-error"
                              : undefined
                          }
                          {...refundForm.register("reason")}
                        />
                      </Field>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        type="submit"
                        size="sm"
                        variant="danger"
                        loading={refundForm.formState.isSubmitting}
                        disabled={refundForm.formState.isSubmitting}
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Submit refund request
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={refundForm.formState.isSubmitting}
                        onClick={closePanel}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full text-danger"
                    onClick={() => openPanel("refund")}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Request a refund
                  </Button>
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        {order.escrowStatus === "held" && !inDeliveryWindow && order.status !== "refunded" ? (
          <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-card-muted/60 p-4 text-sm leading-relaxed text-muted">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <p>
              Escrow is holding the payment until both confirmations are
              recorded.
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
