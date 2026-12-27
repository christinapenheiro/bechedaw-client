"use client";

import { Suspense } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { OrderDetailRoute } from "@/components/orders/OrderDetailView";
import { LoadingPanel } from "@/components/ui/loading-panel";
import type { Role } from "@/types";

const BUYER_ROLES: Role[] = ["user", "seller"];

export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={<LoadingPanel label="Loading order…" withSkeleton />}
    >
      <RequireAuth roles={BUYER_ROLES}>
        <OrderDetailRoute
          backHref="/dashboard/user/orders"
          backLabel="Back to my orders"
        />
      </RequireAuth>
    </Suspense>
  );
}
