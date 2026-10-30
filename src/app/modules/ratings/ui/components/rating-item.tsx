"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { formatDay, shipmentHref } from "@/app/modules/dashboard/ui/lib/display";
import { NEGATIVE_TAGS, type Rating } from "../../server/types/ratings.types";
import { StarDisplay } from "./stars";
import { tagLabel } from "./tag-label";

export function RatingItem({ rating, direction }: { rating: Rating; direction: "given" | "received" }) {
  const { t } = useTranslation("dashboard");
  return (
    <div className="rounded-xl border border-border/60 bg-background p-3 shadow-sm space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StarDisplay value={rating.stars} />
          <span className="text-xs font-semibold tabular-nums">{rating.stars}/5</span>
        </div>
        <span className="text-[11px] text-muted-foreground">{formatDay(rating.created_at)}</span>
      </div>
      <p className="text-[11px] text-muted-foreground">
        {direction === "given"
          ? t("ratings.given_line", { org: rating.ratee_organization_id, item: rating.ship_item_id })
          : t("ratings.received_line", {
              role: t(`ratings.role.${rating.rater_role}`),
              item: rating.ship_item_id,
            })}{" "}
        ·{" "}
        <Link href={shipmentHref(rating.ship_id)} className="text-primary hover:underline">
          {t("ratings.shipment", { id: rating.ship_id })}
        </Link>
      </p>
      {rating.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {rating.tags.map((tag) => (
            <span
              key={tag}
              className={`rounded-full px-2 py-0.5 text-[10px] ${
                NEGATIVE_TAGS.has(tag)
                  ? "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200"
                  : "bg-primary/10 text-primary"
              }`}
            >
              {tagLabel(t, tag)}
            </span>
          ))}
        </div>
      )}
      {rating.comment && <p className="text-xs whitespace-pre-wrap break-words">{rating.comment}</p>}
    </div>
  );
}
