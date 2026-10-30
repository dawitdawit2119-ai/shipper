"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { ClaimsView } from "@/app/modules/claims/ui/views/claims-view";
import { ListSkeleton } from "@/app/modules/dashboard/ui/components/state-blocks";

// Static export: the incident detail is addressed with ?incident=<id> instead of a dynamic segment.
function ClaimsPageInner() {
  const sp = useSearchParams();
  const raw = sp?.get("incident");
  const id = raw ? Number.parseInt(raw, 10) : NaN;
  return <ClaimsView incidentId={Number.isFinite(id) && id > 0 ? id : null} />;
}

export default function ClaimsPage() {
  return (
    <Suspense fallback={<ListSkeleton />}>
      <ClaimsPageInner />
    </Suspense>
  );
}
