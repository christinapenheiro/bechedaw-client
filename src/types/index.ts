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
  };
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
