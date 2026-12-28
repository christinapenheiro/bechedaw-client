export type Role = "admin" | "user" | "seller";

export type SellerStatus = "pending" | "approved" | "rejected";

export type ListingCondition = "new" | "like-new" | "used" | "refurbished";

export type ListingApprovalStatus = "pending" | "approved" | "rejected";

export type ListingStatus = "active" | "pending" | "sold";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  phone: string | null;
  address: string | null;
  role: Role;
  sellerStatus: SellerStatus | null;
  businessName: string | null;
  businessDescription: string | null;
  isBanned: boolean;
  isSuspended: boolean;
  ratingAverage: number;
  ratingCount: number;
  wishlistCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WishlistListing {
  id: string;
  title: string;
  price: number;
  currency: string;
  images: string[];
  condition: ListingCondition;
  location?: {
    city?: string;
    area?: string;
  };
  sellerId: string;
  approvalStatus: ListingApprovalStatus;
  status: ListingStatus;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export type SellerApplicationStatus = "pending" | "approved" | "rejected";

export type SellerApplicationType = "self_applied" | "admin_promoted";

export interface NidDocumentUpload {
  storageKey: string;
  mimeType: "image/jpeg" | "image/png" | "application/pdf";
  sizeBytes: number;
}

export interface SellerApplication {
  id: string;
  userId: string;
  applicationType: SellerApplicationType;
  businessName: string;
  businessDescription: string;
  nidOrDocument: {
    mimeType: string;
    sizeBytes: number;
  } | null;
  status: SellerApplicationStatus;
  rejectionReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface ApplicantSummary {
  id: string;
  name: string;
  email: string;
  role: Role;
  sellerStatus: SellerStatus | null;
  isBanned: boolean;
  isSuspended: boolean;
}

export interface AdminSellerApplication extends SellerApplication {
  applicant: ApplicantSummary | null;
}

export interface NotificationsResponse {
  items: NotificationItem[];
  unreadCount: number;
}

export type NotificationType =
  | "seller_application"
  | "listing_moderation"
  | "order_placed"
  | "payment_success"
  | "order_shipped"
  | "delivery_confirmed"
  | "order_completed"
  | "refund_update"
  | "admin_action";

export type NotificationEntityType =
  | "order"
  | "listing"
  | "sellerApplication"
  | "payment";

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  entityType: NotificationEntityType | null;
  entityId: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  phone: string | null;
  address: string | null;
  role: Role;
  sellerStatus: SellerStatus | null;
  businessName: string | null;
  businessDescription: string | null;
  isBanned: boolean;
  isSuspended: boolean;
  ratingAverage: number;
  ratingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUserDetail {
  user: AdminUser;
  orders: Order[];
}

export interface AdminSellerAccount {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  businessName: string | null;
  businessDescription: string | null;
  sellerStatus: SellerStatus | null;
  isSuspended: boolean;
  isBanned: boolean;
  ratingAverage: number;
  ratingCount: number;
  listingsCount: number;
  salesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SellerSalesSummary {
  totalOrders: number;
  completedOrders: number;
  activeOrders: number;
  refundedOrders: number;
  cancelledOrders: number;
  paidAmount: number;
  completedPayoutAmount: number;
  escrowHeldAmount: number;
  refundedAmount: number;
  recentOrders: Order[];
}

export interface AdminSellerOverview {
  seller: AdminSellerAccount;
  listings: AdminListing[];
  sales: SellerSalesSummary;
}

export interface MySellerApplications {
  current: SellerApplication | null;
  history: SellerApplication[];
}

export interface SignedDocumentUrl {
  signedUrl: string;
  expiresIn: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryPayload {
  name: string;
  description: string;
  image: string;
  isActive: boolean;
}

export type ListingSort = "newest" | "price_asc" | "price_desc" | "popular";

export interface ListingLocation {
  city: string;
  area?: string;
}

export interface ListingImageUpload {
  url: string;
  publicId: string;
}

export interface ListingCategorySummary {
  id: string;
  name: string;
  slug: string;
}

export interface PublicSellerSummary {
  id: string;
  name: string;
  businessName: string | null;
  businessDescription: string | null;
  ratingAverage: number;
  ratingCount: number;
  createdAt: string;
}

export interface AdminSellerSummary extends PublicSellerSummary {
  email: string;
  sellerStatus: SellerStatus | null;
  isSuspended: boolean;
  isBanned: boolean;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  currency: string;
  categoryId: string;
  condition: ListingCondition;
  location: ListingLocation;
  sellerId: string;
  approvalStatus: ListingApprovalStatus;
  status: ListingStatus;
  rejectionReason: string | null;
  quantity: number;
  isFeatured: boolean;
  isPromoted: boolean;
  views: number;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListingCardData extends Listing {
  seller: PublicSellerSummary | null;
  category: ListingCategorySummary | null;
}

export interface SellerListing extends Listing {
  category: ListingCategorySummary | null;
}

export interface AdminListing extends Listing {
  seller: AdminSellerSummary | null;
  category: ListingCategorySummary | null;
}

export interface ListingDetail {
  listing: Listing;
  seller: PublicSellerSummary | null;
  category: ListingCategorySummary | null;
}

export interface ReviewReviewer {
  id: string;
  name: string;
  image: string | null;
}

export interface ReviewListing {
  id: string;
  title: string;
  image: string | null;
}

export interface Review {
  id: string;
  orderId: string;
  reviewerId: string;
  sellerId: string;
  listingId: string;
  rating: number;
  comment: string;
  createdAt: string;
  /** Present on list/public responses that join safe display context. */
  reviewer?: ReviewReviewer;
  listing?: ReviewListing | null;
  orderNumber?: string;
}

export interface ListingPayload {
  title: string;
  description: string;
  images: string[];
  price: number;
  categoryId: string;
  condition: ListingCondition;
  location: ListingLocation;
  quantity?: number;
}

export interface ShippingAddress {
  recipientName: string;
  phone: string;
  address: string;
  city: string;
}

/** Response of `POST /api/v1/payments/checkout/initiate`. */
export interface CheckoutSession {
  paymentUrl: string;
  transactionId: string;
  amount: number;
  currency: string;
  expiresAt: string;
}

export type OrderStatus =
  | "confirmed"
  | "shipped"
  | "delivered"
  | "completed"
  | "cancelled"
  | "refunded";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded";

export type EscrowStatus = "held" | "released" | "refunded";

export type RefundRequestStatus = "none" | "pending" | "approved" | "rejected";

export interface OrderRefundRequest {
  status: RefundRequestStatus;
  reason: string | null;
  requestedAt: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  adminNote: string | null;
}

export interface OrderAdminOverride {
  action: "complete" | "refund";
  adminId: string;
  reason: string;
  overriddenAt: string;
}

export interface OrderBuyerSummary {
  id: string;
  name: string;
}

export interface OrderSellerSummary {
  id: string;
  name: string;
  businessName: string | null;
  ratingAverage: number;
  ratingCount: number;
}

/** Safe payment projection attached to order responses (no gateway payloads). */
export interface PaymentSummary {
  id: string;
  transactionId: string;
  orderId: string | null;
  listingId: string;
  buyerId: string;
  sellerId: string;
  amount: number;
  currency: "BDT";
  method: string;
  status: PaymentStatus;
  refundRefId: string | null;
  refundedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminTransactionBuyer {
  id: string;
  name: string;
  email: string;
}

export interface AdminTransactionSeller {
  id: string;
  name: string;
  email: string;
  businessName: string | null;
}

/** Safe platform transaction projection for the Admin ledger. */
export interface AdminTransaction extends PaymentSummary {
  orderNumber: string | null;
  listingTitle: string | null;
  buyer: AdminTransactionBuyer | null;
  seller: AdminTransactionSeller | null;
}

export interface OrderItemSnapshot {
  title: string;
  image: string;
  condition: ListingCondition;
  unitPrice: number;
  quantity: number;
  categoryName: string;
}

/** Order DTO returned by the orders API. */
export interface Order {
  id: string;
  orderNumber: string;
  paymentId: string;
  buyerId: string;
  sellerId: string;
  listingId: string;
  itemSnapshot: OrderItemSnapshot;
  amount: number;
  commissionRate: number;
  commissionAmount: number;
  sellerPayoutAmount: number;
  currency: "BDT";
  status: OrderStatus;
  paymentStatus: "paid" | "refunded";
  escrowStatus: EscrowStatus;
  escrowReleasedAt: string | null;
  sellerConfirmedDelivery: boolean;
  sellerDeliveredAt: string | null;
  buyerConfirmedDelivery: boolean;
  buyerDeliveredAt: string | null;
  shippingAddress: ShippingAddress;
  courierName: string | null;
  trackingNumber: string | null;
  refundRequest: OrderRefundRequest;
  adminOverride: OrderAdminOverride | null;
  createdAt: string;
  updatedAt: string;
  buyer: OrderBuyerSummary | null;
  seller: OrderSellerSummary | null;
  payment: PaymentSummary | null;
}

/** Conversation message sent to `POST /api/v1/ai/assistant`. */
export interface AssistantHistoryMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Safe public listing card returned by the AI assistant. Contains only public
 * listing fields (never seller, buyer, contact, or document data).
 */
export interface AssistantListingCard {
  id: string;
  title: string;
  price: number;
  currency: string;
  condition: ListingCondition;
  location: ListingLocation;
  image: string | null;
  categoryId: string;
  categoryName: string | null;
}

/** Response of `POST /api/v1/ai/assistant`. */
export interface AssistantChatResponse {
  reply: string;
  recommendedListings: AssistantListingCard[];
}

export type AnalyticsMonths = 6 | 12;

/** Monthly bucket in `YYYY-MM` UTC format. */
export interface MonthlyRevenuePoint {
  month: string;
  revenue: number;
}

/** Monthly bucket in `YYYY-MM` UTC format. */
export interface MonthlyCountPoint {
  month: string;
  count: number;
}

/** Monthly seller application decisions in `YYYY-MM` UTC format. */
export interface ApprovalTrendPoint {
  month: string;
  approved: number;
  rejected: number;
}

export interface PopularCategoryPoint {
  categoryId: string;
  name: string;
  count: number;
}

export interface ListingStatusCounts {
  active: number;
  pending: number;
  sold: number;
}

/** Response of `GET /api/v1/analytics/buyer`. */
export interface BuyerAnalytics {
  totalOrders: number;
  totalSpent: number;
  wishlistCount: number;
  recentOrders: Order[];
  recentReviews: Review[];
}

/** Response of `GET /api/v1/analytics/seller`. */
export interface SellerAnalytics {
  listingCounts: ListingStatusCounts;
  totalOrders: number;
  revenueHeldEscrow: number;
  revenueReleased: number;
  pendingShipments: number;
  monthlyRevenue: MonthlyRevenuePoint[];
  recentOrders: Order[];
}

/** Response of `GET /api/v1/admin/analytics/overview`. */
export interface AdminAnalyticsOverview {
  totalUsers: number;
  totalSellers: number;
  listingStatusDist: ListingStatusCounts;
  totalOrders: number;
  gmv: number;
  commissionRevenue: number;
  monthlyOrders: MonthlyCountPoint[];
  monthlyListings: MonthlyCountPoint[];
  monthlyRevenue: MonthlyRevenuePoint[];
  popularCategories: PopularCategoryPoint[];
  pendingSellerApps: number;
  approvalTrends: ApprovalTrendPoint[];
}
