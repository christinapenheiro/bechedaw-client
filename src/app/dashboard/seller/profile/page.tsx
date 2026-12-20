"use client";

import { RequireAuth } from "@/components/auth/RequireAuth";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { ProfileForm } from "@/components/profile/ProfileForm";
import type { Role } from "@/types";

const SELLER_ROLES: Role[] = ["seller"];

export default function SellerProfilePage() {
  return (
    <RequireAuth roles={SELLER_ROLES} requireApprovedSeller>
      <DashboardHeader
        badge={
          <span className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            Seller profile
          </span>
        }
        title="Shop & contact details"
        description="Update your personal details and the business information buyers see on your listings."
      />
      <ProfileForm showBusinessFields />
    </RequireAuth>
  );
}
