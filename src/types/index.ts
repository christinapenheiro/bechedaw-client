export type Role = "admin" | "user" | "seller";

export type SellerStatus = "pending" | "approved" | "rejected";

export type ListingCondition = "new" | "like_new" | "good" | "fair" | "poor";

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
