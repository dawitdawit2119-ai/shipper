import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { CustomsView } from "@/app/modules/operations/ui/views/customs-view";

// Static export: the ship id is read from ?ship= on the client
export default function CustomsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[400px] w-full" />}>
      <CustomsView />
    </Suspense>
  );
}
