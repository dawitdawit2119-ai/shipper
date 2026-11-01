"use client";

import { z } from "zod";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DeclaredFields } from "@/components/verification/types";
import { normalizeContainerNumber } from "@/components/verification/iso6346";
import { ContainerNumbersInput } from "./container-numbers-input";

/**
 * Declared fields for ship documents (document-verification contract §2):
 *   bill_of_lading: bl_number, container_numbers, consignee_name, vessel_name?, port_of_loading?
 *   packing_list:   container_numbers, total_gross_weight_kg (number)
 */

export type ShipDeclaredValues = {
  bl_number: string;
  consignee_name: string;
  vessel_name: string;
  port_of_loading: string;
  total_gross_weight_kg: string;
  container_numbers: string[];
};

export type ShipDeclaredKey = keyof ShipDeclaredValues;

export const EMPTY_SHIP_DECLARED: ShipDeclaredValues = {
  bl_number: "",
  consignee_name: "",
  vessel_name: "",
  port_of_loading: "",
  total_gross_weight_kg: "",
  container_numbers: [],
};

/** Ship container data used for pre-fill and reference. */
export type ShipContainerRef = { container_number: string; gross_weight?: number | null };

const containersSchema = z
  .array(z.string())
  .transform((list) => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of list) {
      const v = normalizeContainerNumber(raw);
      if (v && !seen.has(v)) {
        seen.add(v);
        out.push(v);
      }
    }
    return out;
  })
  .refine((list) => list.length > 0, "containers_required");

const optionalText = z
  .string()
  .trim()
  .transform((v) => (v === "" ? undefined : v));

const billOfLadingSchema = z.object({
  bl_number: z.string().trim().min(1, "required"),
  container_numbers: containersSchema,
  consignee_name: z.string().trim().min(1, "required"),
  vessel_name: optionalText,
  port_of_loading: optionalText,
});

const packingListSchema = z.object({
  container_numbers: containersSchema,
  total_gross_weight_kg: z
    .string()
    .trim()
    .min(1, "required")
    .transform((v) => Number(v.replace(",", ".")))
    .refine((n) => Number.isFinite(n) && n > 0, "weight_positive"),
});

export function hasShipDeclaredFields(documentType: string): boolean {
  return documentType === "BILL_OF_LADING" || documentType === "PACKING_LIST";
}

export type ShipDeclaredValidation =
  | { ok: true; declared: DeclaredFields | undefined }
  | { ok: false; errors: Partial<Record<ShipDeclaredKey, string>> };

export function validateShipDeclared(
  documentType: string,
  values: ShipDeclaredValues,
): ShipDeclaredValidation {
  const schema =
    documentType === "BILL_OF_LADING"
      ? billOfLadingSchema
      : documentType === "PACKING_LIST"
        ? packingListSchema
        : null;
  if (!schema) return { ok: true, declared: undefined };

  const result = schema.safeParse(values);
  if (!result.success) {
    const errors: Partial<Record<ShipDeclaredKey, string>> = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as ShipDeclaredKey;
      if (key && !errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }

  const declared: DeclaredFields = {};
  for (const [key, value] of Object.entries(result.data)) {
    if (value !== undefined) declared[key] = value as string | number | string[];
  }
  return { ok: true, declared };
}

function formatKg(n: number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(n);
}

export function ShipmentDeclaredFieldsSection({
  documentType,
  values,
  errors,
  onChange,
  shipContainers,
  disabled,
}: {
  documentType: string;
  values: ShipDeclaredValues;
  errors?: Partial<Record<ShipDeclaredKey, string>>;
  onChange: <K extends ShipDeclaredKey>(field: K, value: ShipDeclaredValues[K]) => void;
  shipContainers: ShipContainerRef[];
  disabled?: boolean;
}) {
  const { t } = useTranslation(["shipment"]);
  if (!hasShipDeclaredFields(documentType)) return null;

  const isBl = documentType === "BILL_OF_LADING";
  const errorText = (key: ShipDeclaredKey) =>
    errors?.[key] ? t(`shipment:declared.errors.${errors[key]}`) : null;

  const shipNumbers = shipContainers
    .map((c) => normalizeContainerNumber(c.container_number ?? ""))
    .filter(Boolean);
  const weights = shipContainers
    .map((c) => Number(c.gross_weight))
    .filter((n) => Number.isFinite(n) && n > 0);
  const shipTotal = weights.reduce((a, b) => a + b, 0);
  const entered = Number(values.total_gross_weight_kg.replace(",", "."));
  const weightDiffers =
    shipTotal > 0 && Number.isFinite(entered) && entered > 0 &&
    Math.abs(entered - shipTotal) / shipTotal > 0.05;

  const text = (
    key: "bl_number" | "consignee_name" | "vessel_name" | "port_of_loading",
    label: string,
    required: boolean,
  ) => {
    const id = `ship-declared-${key}`;
    const err = errorText(key);
    return (
      <div className="space-y-1.5">
        <Label htmlFor={id} required={required}>
          {label}
          {!required && (
            <span className="font-normal text-muted-foreground">
              {t("shipment:declared.optional")}
            </span>
          )}
        </Label>
        <Input
          id={id}
          value={values[key]}
          onChange={(e) => onChange(key, e.target.value)}
          autoComplete="off"
          disabled={disabled}
          aria-invalid={!!err}
          className="h-11"
        />
        {err && <p className="text-xs text-destructive">{err}</p>}
      </div>
    );
  };

  return (
    <fieldset className="space-y-3 rounded-lg border p-3 sm:p-4" disabled={disabled}>
      <legend className="px-1 text-sm font-semibold">{t("shipment:declared.title")}</legend>
      <p className="text-xs text-muted-foreground">{t("shipment:declared.hint")}</p>

      {isBl && text("bl_number", t("shipment:declared.bl_number"), true)}

      <div className="space-y-1.5">
        <Label htmlFor="ship-declared-container_numbers" required>
          {t("shipment:declared.container_numbers")}
        </Label>
        {shipNumbers.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {t("shipment:declared.container_numbers_hint")}
          </p>
        )}
        <ContainerNumbersInput
          id="ship-declared-container_numbers"
          values={values.container_numbers}
          onChange={(list) => onChange("container_numbers", list)}
          shipNumbers={shipNumbers}
          disabled={disabled}
          error={errorText("container_numbers")}
        />
      </div>

      {isBl && (
        <>
          {text("consignee_name", t("shipment:declared.consignee_name"), true)}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {text("vessel_name", t("shipment:declared.vessel_name"), false)}
            {text("port_of_loading", t("shipment:declared.port_of_loading"), false)}
          </div>
        </>
      )}

      {!isBl && (
        <div className="space-y-1.5">
          <Label htmlFor="ship-declared-total_gross_weight_kg" required>
            {t("shipment:declared.total_gross_weight")}
          </Label>
          <Input
            id="ship-declared-total_gross_weight_kg"
            value={values.total_gross_weight_kg}
            onChange={(e) =>
              onChange("total_gross_weight_kg", e.target.value.replace(/[^\d.,]/g, ""))
            }
            inputMode="decimal"
            autoComplete="off"
            disabled={disabled}
            aria-invalid={!!errorText("total_gross_weight_kg")}
            className="h-11"
          />
          {errorText("total_gross_weight_kg") && (
            <p className="text-xs text-destructive">{errorText("total_gross_weight_kg")}</p>
          )}
          {shipTotal > 0 && (
            <p className="text-xs text-muted-foreground">
              {t("shipment:declared.containers_total", {
                total: formatKg(shipTotal),
                containers: weights.length,
              })}
            </p>
          )}
          {weightDiffers && (
            <p className="text-xs text-amber-700 dark:text-amber-300">
              {t("shipment:declared.weight_differs")}
            </p>
          )}
        </div>
      )}
    </fieldset>
  );
}
