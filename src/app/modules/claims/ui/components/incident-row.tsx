"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { ChevronRight, Paperclip } from "lucide-react";
import { formatDateTime } from "@/app/modules/dashboard/ui/lib/display";
import type { Incident } from "../../server/types/claims.types";
import { IncidentStatusBadge, SeverityBadge } from "./claim-badges";

export function IncidentRow({ incident }: { incident: Incident }) {
  const { t } = useTranslation("claims");
  return (
    <Link
      href={`/dashboard/claims?incident=${incident.id}`}
      className="flex items-center gap-3 rounded-xl border border-border/50 bg-background p-3 shadow-sm transition-all hover:border-primary/30 hover:shadow-md group"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium truncate">
            {incident.title || t(`incident_type.${incident.type}`)}
          </p>
          <IncidentStatusBadge status={incident.status} />
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          <span>
            {t("incident.number", { id: incident.id })} · {t("incident.shipment", { id: incident.ship_id })}
          </span>
          <span>{formatDateTime(incident.occurred_at)}</span>
          <SeverityBadge severity={incident.severity} />
          {incident.attachment_count > 0 && (
            <span className="inline-flex items-center gap-0.5">
              <Paperclip className="h-3 w-3" />
              {incident.attachment_count}
            </span>
          )}
        </div>
      </div>
      <ChevronRight className="h-4 w-4 text-primary opacity-60 group-hover:opacity-100 shrink-0" />
    </Link>
  );
}
