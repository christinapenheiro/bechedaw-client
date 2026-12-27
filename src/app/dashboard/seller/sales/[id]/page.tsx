"use client";

import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { OrderDetailRoute } from "@/components/orders/OrderDetailView";
import { LoadingPanel } from "@/components/ui/loading-panel";
import type { Role } from "@/types";

const SELLER_ROLES: Role[] = ["seller"];

export default function SellerSaleDetailPage() {
  return (
    <Suspense
      fallback={<LoadingPanel label="Loading order…" withSkeleton />}
    >
      <RequireAuth roles={SELLER_ROLES} requireApprovedSeller>
        <OrderDetailRoute
          backHref="/dashboard/seller/sales"
          backLabel="Back to my sales"
        />
      </RequireAuth>
    </Suspense>
  );
}
