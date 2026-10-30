"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Field, Textarea } from "@/app/modules/dashboard/ui/components/form-bits";
import { ApiError } from "@/app/modules/dashboard/server/api/api-fetch";
import { useCreateRating } from "../../server/hooks/use-ratings";
import {
  MAX_RATING_COMMENT,
  MAX_RATING_TAGS,
  NEGATIVE_TAGS,
  TRANSPORTER_RATING_TAGS,
  type Rating,
} from "../../server/types/ratings.types";
import { StarRatingInput } from "./stars";
import { tagLabel } from "./tag-label";

export function RateTransporterForm({
  shipItemId,
  onDone,
  onCancel,
}: {
  shipItemId: number;
  onDone?: (rating: Rating | null) => void;
  onCancel?: () => void;
}) {
  const { t } = useTranslation(["dashboard", "common"]);
  const create = useCreateRating();
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [starError, setStarError] = useState(false);

  const toggle = (tag: string) =>
    setTags((prev) =>
      prev.includes(tag)
        ? prev.filter((x) => x !== tag)
        : prev.length >= MAX_RATING_TAGS
          ? prev
          : [...prev, tag],
    );

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (stars < 1) {
      setStarError(true);
      return;
    }
    create.mutate(
      { ship_item_id: shipItemId, stars, tags, comment: comment.trim() || null },
      {
        onSuccess: (r) => {
          toast.success(t("dashboard:ratings.saved"));
          onDone?.(r);
        },
        onError: (err) => {
          if (err instanceof ApiError && err.code === "RATING_ALREADY_EXISTS") {
            toast.info(t("dashboard:ratings.already_rated"));
            onDone?.(null);
            return;
          }
          if (err instanceof ApiError && err.code === "SHIP_ITEM_NOT_DELIVERED") {
            toast.error(t("dashboard:ratings.not_delivered"));
            return;
          }
          toast.error(err.message);
        },
      },
    );
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field label={t("dashboard:ratings.your_rating")} error={starError ? t("dashboard:ratings.stars_required") : undefined}>
        <StarRatingInput
          value={stars}
          disabled={create.isPending}
          onChange={(v) => {
            setStars(v);
            setStarError(false);
          }}
        />
      </Field>

      <Field label={t("dashboard:ratings.tags_label")} hint={t("dashboard:ratings.tags_hint")}>
        <div className="flex flex-wrap gap-2">
          {TRANSPORTER_RATING_TAGS.map((tag) => {
            const on = tags.includes(tag);
            const neg = NEGATIVE_TAGS.has(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={on}
                disabled={create.isPending}
                onClick={() => toggle(tag)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs transition-colors min-h-8",
                  on
                    ? neg
                      ? "border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200"
                      : "border-primary bg-primary/10 text-primary"
                    : "border-border hover:bg-muted",
                )}
              >
                {tagLabel(t, tag)}
              </button>
            );
          })}
        </div>
      </Field>

      <Field
        label={t("dashboard:ratings.comment")}
        htmlFor={`rating-comment-${shipItemId}`}
        optional
        optionalText={t("dashboard:optional")}
        hint={`${comment.length}/${MAX_RATING_COMMENT}`}
      >
        <Textarea
          id={`rating-comment-${shipItemId}`}
          rows={3}
          maxLength={MAX_RATING_COMMENT}
          value={comment}
          disabled={create.isPending}
          placeholder={t("dashboard:ratings.comment_placeholder")}
          onChange={(e) => setComment(e.target.value)}
        />
      </Field>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={create.isPending}>
            {t("common:buttons.cancel")}
          </Button>
        )}
        <Button type="submit" disabled={create.isPending} className="gap-2">
          {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t("dashboard:ratings.submit")}
        </Button>
      </div>
    </form>
  );
}
