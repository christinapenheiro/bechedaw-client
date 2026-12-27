import { z } from "zod";

export const shipOrderSchema = z.object({
  courierName: z
    .string()
    .trim()
    .max(100, "Courier name must be at most 100 characters"),
  trackingNumber: z
    .string()
    .trim()
    .max(100, "Tracking number must be at most 100 characters"),
});

export type ShipOrderFormValues = z.infer<typeof shipOrderSchema>;

export const refundRequestSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Please provide a reason for the refund request")
    .max(1000, "Reason must be at most 1000 characters"),
});

export type RefundRequestFormValues = z.infer<typeof refundRequestSchema>;
