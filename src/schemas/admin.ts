import { z } from "zod";

export const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

export const banUserPayloadSchema = z.strictObject({
  isBanned: z.boolean(),
  reason: z
    .string()
    .trim()
    .min(1, "Reason cannot be empty")
    .max(300, "Reason must be at most 300 characters")
    .optional(),
});

export type BanUserPayloadValues = z.infer<typeof banUserPayloadSchema>;

export const suspendSellerPayloadSchema = z.strictObject({
  isSuspended: z.boolean(),
  reason: z
    .string()
    .trim()
    .min(1, "Reason cannot be empty")
    .max(300, "Reason must be at most 300 characters")
    .optional(),
});

export type SuspendSellerPayloadValues = z.infer<
  typeof suspendSellerPayloadSchema
>;

export const promoteSellerPayloadSchema = z.strictObject({
  businessName: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters")
    .max(100, "Business name must be at most 100 characters")
    .optional(),
  businessDescription: z
    .string()
    .trim()
    .max(1000, "Business description must be at most 1000 characters")
    .optional(),
});

export type PromoteSellerPayloadValues = z.infer<
  typeof promoteSellerPayloadSchema
>;

export const adminOrderOverridePayloadSchema = z.strictObject({
  action: z.enum(["complete", "refund"], {
    message: "Action must be complete or refund",
  }),
  reason: z
    .string()
    .trim()
    .min(1, "A reason is required for the manual override")
    .max(500, "Reason must be at most 500 characters"),
});

export type AdminOrderOverridePayloadValues = z.infer<
  typeof adminOrderOverridePayloadSchema
>;

export const adminRefundDecisionPayloadSchema = z.strictObject({
  decision: z.enum(["approved", "rejected"], {
    message: "Decision must be approved or rejected",
  }),
  adminNote: z
    .string()
    .trim()
    .max(500, "Admin note must be at most 500 characters")
    .optional(),
});

export type AdminRefundDecisionPayloadValues = z.infer<
  typeof adminRefundDecisionPayloadSchema
>;
