"use client";

import { useTranslation } from "react-i18next";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  containerNumberProblem,
  normalizeContainerNumber,
} from "@/components/verification/iso6346";

/**
 * Editable list of container numbers. Values are upper-cased and stripped of spaces as the user
 * types; the ISO 6346 check digit is validated inline (hint only — submit stays allowed).
 * Pasting "MSKU1234565, TGHU8765435" into one row splits it into several rows.
 */
export function ContainerNumbersInput({
  id,
  values,
  onChange,
  shipNumbers = [],
  disabled,
  error,
}: {
  id: string;
  values: string[];
  onChange: (values: string[]) => void;
  /** Container numbers on the ship (normalized), to flag entries that are not on it. */
  shipNumbers?: string[];
  disabled?: boolean;
  error?: string | null;
}) {
  const { t } = useTranslation(["shipment"]);
  const rows = values.length > 0 ? values : [""];

  const setRow = (index: number, value: string) => {
    const next = [...rows];
    next[index] = normalizeContainerNumber(value);
    onChange(next);
  };

  const removeRow = (index: number) => {
    const next = rows.filter((_, i) => i !== index);
    onChange(next.length > 0 ? next : [""]);
  };

  const handlePaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData("text");
    const parts = text
      .split(/[\s,;]+/)
      .map(normalizeContainerNumber)
      .filter(Boolean);
    if (parts.length < 2) return;
    e.preventDefault();
    const next = [...rows];
    next.splice(index, 1, ...parts);
    onChange(next);
  };

  const counts = new Map<string, number>();
  rows.forEach((v) => v && counts.set(v, (counts.get(v) ?? 0) + 1));
  const shipSet = new Set(shipNumbers);

  return (
    <div className="space-y-2">
      {rows.map((value, index) => {
        const problem = value ? containerNumberProblem(value) : null;
        const duplicate = !!value && (counts.get(value) ?? 0) > 1;
        const notOnShip = !!value && !problem && shipSet.size > 0 && !shipSet.has(value);
        const hint = problem
          ? t(`shipment:declared.${problem === "format" ? "format_wrong" : "check_digit_wrong"}`)
          : duplicate
            ? t("shipment:declared.duplicate")
            : notOnShip
              ? t("shipment:declared.not_on_ship")
              : null;
        return (
          <div key={index} className="space-y-1">
            <div className="flex items-center gap-2">
              <Input
                id={index === 0 ? id : `${id}-${index}`}
                value={value}
                onChange={(e) => setRow(index, e.target.value)}
                onPaste={(e) => handlePaste(index, e)}
                placeholder="MSKU1234565"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                maxLength={20}
                disabled={disabled}
                aria-invalid={!!problem || undefined}
                aria-label={t("shipment:declared.container_n", { n: index + 1 })}
                className="h-11 font-mono tracking-wide"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-11 w-11 shrink-0"
                onClick={() => removeRow(index)}
                disabled={disabled || (rows.length === 1 && !value)}
                aria-label={t("shipment:declared.remove_container")}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            {hint && (
              <p
                className={cn(
                  "text-xs",
                  problem ? "text-amber-700 dark:text-amber-300" : "text-muted-foreground",
                )}
              >
                {hint}
              </p>
            )}
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-9"
        onClick={() => onChange([...rows, ""])}
        disabled={disabled}
      >
        <Plus className="mr-1.5 h-4 w-4" />
        {t("shipment:declared.add_container")}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
