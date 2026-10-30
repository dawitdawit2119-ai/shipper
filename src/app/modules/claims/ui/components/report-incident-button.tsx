"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Incident } from "../../server/types/claims.types";
import { ReportIncidentForm } from "./report-incident-form";

export type ReportIncidentButtonProps = {
  /** Shipment to report on. Omit to let the user pick one of their shipments. */
  shipId?: number;
  shipItemId?: number;
  containerId?: number;
  /** Called after the incident (and its attachments) were saved. */
  onReported?: (incident: Incident) => void;
  /** Go to /dashboard/claims?incident=<id> after reporting (default true). */
  openAfterReport?: boolean;
  variant?: "default" | "outline" | "secondary" | "ghost" | "destructive";
  size?: "default" | "sm" | "lg";
  className?: string;
  label?: string;
};

/**
 * "Report incident" button + dialog. Embed on a shipment / ship item page:
 *   <ReportIncidentButton shipId={ship.id} shipItemId={item.id} />
 */
export function ReportIncidentButton({
  shipId,
  shipItemId,
  containerId,
  onReported,
  openAfterReport = true,
  variant = "outline",
  size = "sm",
  className,
  label,
}: ReportIncidentButtonProps) {
  const { t } = useTranslation("claims");
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      <Button type="button" variant={variant} size={size} className={className} onClick={() => setOpen(true)}>
        <TriangleAlert className="h-4 w-4" />
        {label ?? t("report.button")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("report.title")}</DialogTitle>
            <DialogDescription>{t("report.subtitle")}</DialogDescription>
          </DialogHeader>
          {open && (
            <ReportIncidentForm
              shipId={shipId}
              shipItemId={shipItemId}
              containerId={containerId}
              onCancel={() => setOpen(false)}
              onSuccess={(incident) => {
                setOpen(false);
                onReported?.(incident);
                if (openAfterReport) router.push(`/dashboard/claims?incident=${incident.id}`);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
