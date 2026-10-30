"use client";

import type { ReactNode } from "react";
import {
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type FieldValues,
  type Path,
  type UseFormRegister,
  type ArrayPath,
  type FieldArray,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { tierFromDays, type TierInput } from "./free-time-form";

/** Read a nested error message by dotted path ("defaults.port_free_days"). */
export function errorAt(errors: FieldErrors, path: string): string | undefined {
  let cur: unknown = errors;
  for (const key of path.split(".")) {
    if (cur === null || cur === undefined || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  if (cur && typeof cur === "object" && "message" in cur) {
    const msg = (cur as { message?: unknown }).message;
    return typeof msg === "string" ? msg : undefined;
  }
  return undefined;
}

export function FormField({
  id,
  label,
  hint,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/**
 * Rate tiers editor. Only the last tier may be open-ended ("and after").
 * `from_day` is derived so tiers never have gaps.
 */
export function RateTiersField<T extends FieldValues>({
  control,
  register,
  errors,
  name,
  label,
  currency,
}: {
  control: Control<T>;
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  name: ArrayPath<T>;
  label: string;
  currency: string;
}) {
  const { t } = useTranslation(["operations"]);
  const { fields, append, remove } = useFieldArray({ control, name });
  const watched = (useWatch({ control, name: name as unknown as Path<T> }) ??
    []) as TierInput[];
  const froms = tierFromDays(watched);
  const lastOpen =
    watched.length > 0 && !watched[watched.length - 1]?.to_day?.trim();

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      <p className="text-xs text-muted-foreground">
        {t("operations:demurrage.form.tiers_hint")}
      </p>
      {fields.length === 0 && (
        <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
          {t("operations:demurrage.form.no_tiers")}
        </p>
      )}
      {fields.map((field, i) => {
        const base = `${name}.${i}`;
        const toErr = errorAt(errors as FieldErrors, `${base}.to_day`);
        const rateErr = errorAt(errors as FieldErrors, `${base}.daily_rate`);
        return (
          <div
            key={field.id}
            className="grid grid-cols-[auto_1fr_1fr_auto] items-start gap-2 rounded-md border p-2"
          >
            <div className="pt-2 text-xs text-muted-foreground whitespace-nowrap">
              {t("operations:demurrage.form.from_day", { day: froms[i] ?? 1 })}
            </div>
            <div className="space-y-1">
              <Input
                inputMode="numeric"
                placeholder={t("operations:demurrage.form.to_day_open")}
                aria-label={t("operations:demurrage.form.to_day")}
                {...register(`${base}.to_day` as Path<T>)}
              />
              {toErr && <p className="text-xs text-destructive">{toErr}</p>}
            </div>
            <div className="space-y-1">
              <Input
                inputMode="decimal"
                placeholder={t("operations:demurrage.form.daily_rate_placeholder", {
                  currency,
                })}
                aria-label={t("operations:demurrage.form.daily_rate")}
                {...register(`${base}.daily_rate` as Path<T>)}
              />
              {rateErr && <p className="text-xs text-destructive">{rateErr}</p>}
            </div>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              onClick={() => remove(i)}
              aria-label={t("operations:demurrage.form.remove_tier")}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      })}
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={lastOpen}
        onClick={() =>
          append({ to_day: "", daily_rate: "" } as unknown as FieldArray<T, ArrayPath<T>>)
        }
      >
        <Plus className="h-4 w-4" />
        {t("operations:demurrage.form.add_tier")}
      </Button>
      {lastOpen && (
        <p className="text-xs text-muted-foreground">
          {t("operations:demurrage.form.last_tier_open")}
        </p>
      )}
    </fieldset>
  );
}
