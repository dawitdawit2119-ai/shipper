"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Rating } from "../../server/types/ratings.types";
import { RateTransporterForm } from "./rate-transporter-form";
import { OrganizationRatingBadge } from "./organization-rating-summary";

export type RateTransporterButtonProps = {
  /** Delivered ship item to rate (one rating per ship item). */
  shipItemId: number;
  /** Shown in the dialog title. */
  transporterName?: string | null;
  /** If given, shows the transporter's current average + verified badge in the dialog. */
  transporterOrganizationId?: number;
  trackingNumber?: string;
  onRated?: (rating: Rating | null) => void;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg";
  className?: string;
  label?: string;
};

/**
 * "Rate transporter" button + dialog. Only works for delivered ship items
 * (backend returns 400 SHIP_ITEM_NOT_DELIVERED otherwise).
 */
export function RateTransporterButton({
  shipItemId,
  transporterName,
  transporterOrganizationId,
  trackingNumber,
  onRated,
  variant = "outline",
  size = "sm",
  className,
  label,
}: RateTransporterButtonProps) {
  const { t } = useTranslation("dashboard");
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button type="button" variant={variant} size={size} className={className} onClick={() => setOpen(true)}>
        <Star className="h-4 w-4" />
        {label ?? t("ratings.rate_button")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {transporterName
                ? t("ratings.dialog_title_named", { name: transporterName })
                : t("ratings.dialog_title")}
            </DialogTitle>
            <DialogDescription>
              {trackingNumber
                ? t("ratings.dialog_subtitle_tracking", { tracking: trackingNumber, item: shipItemId })
                : t("ratings.dialog_subtitle", { item: shipItemId })}
            </DialogDescription>
          </DialogHeader>
          {transporterOrganizationId ? <OrganizationRatingBadge organizationId={transporterOrganizationId} /> : null}
          {open && (
            <RateTransporterForm
              shipItemId={shipItemId}
              onCancel={() => setOpen(false)}
              onDone={(r) => {
                setOpen(false);
                onRated?.(r);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
