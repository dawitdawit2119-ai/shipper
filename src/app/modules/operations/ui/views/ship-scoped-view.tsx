"use client";

import type { ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Ship } from "lucide-react";
import { ShipPicker } from "../components/common/ship-picker";
import { EmptyBlock } from "../components/common/state-blocks";

/** Page shell: title + ship picker synced to `?ship=<id>`, then the per-ship content. */
export function ShipScopedView({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: (shipId: number) => ReactNode;
}) {
  const { t } = useTranslation(["operations"]);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const raw = Number(searchParams?.get("ship"));
  const shipId = Number.isInteger(raw) && raw > 0 ? raw : null;

  const select = (id: number) => {
    const sp = new URLSearchParams(searchParams?.toString() ?? "");
    sp.set("ship", String(id));
    router.replace(`${pathname}?${sp.toString()}`, { scroll: false });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <ShipPicker value={shipId} onChange={select} />
      </div>
      {shipId ? (
        children(shipId)
      ) : (
        <EmptyBlock
          icon={<Ship className="h-8 w-8" />}
          title={t("operations:ship_picker.select_title")}
          description={t("operations:ship_picker.select_description")}
        />
      )}
    </div>
  );
}
