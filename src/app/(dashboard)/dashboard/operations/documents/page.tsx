import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { DocumentsView } from "@/app/modules/operations/ui/views/documents-view";

// Static export: the ship id is read from ?ship= on the client
export default function DocumentsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[400px] w-full" />}>
      <DocumentsView />
    </Suspense>
  );
}
