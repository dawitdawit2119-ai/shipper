import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import InvoiceDetailClient from "./InvoiceDetailClient";

// Static export: the invoice id is read from ?id= on the client
export default function InvoiceDetailPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[400px] w-full" />}>
      <InvoiceDetailClient />
    </Suspense>
  );
}
