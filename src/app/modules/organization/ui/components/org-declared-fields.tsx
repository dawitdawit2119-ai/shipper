"use client";

import { z } from "zod";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DeclaredFields } from "@/components/verification/types";

/**
 * Declared fields for organization documents (document-verification contract §2):
 *   trade_licence: licence_number, tin (10 digits), registered_name, expiry_date
 *   authorised_contact_person_company_id: id_number, full_name, expiry_date (optional)
 * Dates are YYYY-MM-DD (native date input).
 */

export type OrgDeclaredValues = {
  licence_number: string;
  tin: string;
  registered_name: string;
  expiry_date: string;
  id_number: string;
  full_name: string;
};

export type OrgDeclaredKey = keyof OrgDeclaredValues;

export const EMPTY_ORG_DECLARED: OrgDeclaredValues = {
  licence_number: "",
  tin: "",
  registered_name: "",
  expiry_date: "",
  id_number: "",
  full_name: "",
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;

const tradeLicenceSchema = z.object({
  licence_number: z.string().trim().min(1, "required"),
  tin: z.string().regex(/^\d{10}$/, "tin_format"),
  registered_name: z.string().trim().min(1, "required"),
  expiry_date: z.string().regex(DATE, "date_required"),
});

const contactIdSchema = z.object({
  id_number: z.string().trim().min(1, "required"),
  full_name: z.string().trim().min(1, "required"),
  expiry_date: z.union([z.literal(""), z.string().regex(DATE, "date_invalid")]),
});

const FIELDS_BY_TYPE: Record<string, OrgDeclaredKey[]> = {
  TRADE_LICENCE: ["licence_number", "tin", "registered_name", "expiry_date"],
  AUTHORISED_CONTACT_PERSON_COMPANY_ID: ["id_number", "full_name", "expiry_date"],
};

/** Document types (upper-case UI values) that collect declared fields. */
export function hasOrgDeclaredFields(documentType?: string | null): boolean {
  return !!documentType && documentType.toUpperCase() in FIELDS_BY_TYPE;
}

export type OrgDeclaredValidation =
  | { ok: true; declared: DeclaredFields | undefined }
  | { ok: false; errors: Partial<Record<OrgDeclaredKey, string>> };

/** Validates the fields for the type and builds the `declared_fields` object to send. */
export function validateOrgDeclared(
  documentType: string,
  values: OrgDeclaredValues,
): OrgDeclaredValidation {
  const type = documentType.toUpperCase();
  const schema =
    type === "TRADE_LICENCE"
      ? tradeLicenceSchema
      : type === "AUTHORISED_CONTACT_PERSON_COMPANY_ID"
        ? contactIdSchema
        : null;
  if (!schema) return { ok: true, declared: undefined };

  const result = schema.safeParse(values);
  if (!result.success) {
    const errors: Partial<Record<OrgDeclaredKey, string>> = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as OrgDeclaredKey;
      if (key && !errors[key]) errors[key] = issue.message;
    }
    return { ok: false, errors };
  }

  const declared: DeclaredFields = {};
  for (const [key, value] of Object.entries(result.data)) {
    const v = typeof value === "string" ? value.trim() : value;
    if (v !== "") declared[key] = v;
  }
  return { ok: true, declared };
}

/** Days from today until a YYYY-MM-DD date (negative when in the past). */
function daysUntil(date: string): number | null {
  if (!DATE.test(date)) return null;
  const [y, m, d] = date.split("-").map(Number);
  const target = Date.UTC(y, m - 1, d);
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86_400_000);
}

export function OrgDeclaredFieldsSection({
  documentType,
  values,
  errors,
  onChange,
  disabled,
  idPrefix = "declared",
}: {
  documentType: string;
  values: OrgDeclaredValues;
  errors?: Partial<Record<OrgDeclaredKey, string>>;
  onChange: (field: OrgDeclaredKey, value: string) => void;
  disabled?: boolean;
  idPrefix?: string;
}) {
  const { t } = useTranslation(["organization"]);
  const type = documentType.toUpperCase();
  const fields = FIELDS_BY_TYPE[type];
  if (!fields) return null;

  const expiryRequired = type === "TRADE_LICENCE";
  const days = daysUntil(values.expiry_date);
  const expiryHint =
    days === null
      ? null
      : days < 0
        ? t("organization:declared.expired_warning")
        : days <= 30
          ? t("organization:declared.expiring_soon")
          : null;

  const errorText = (key: OrgDeclaredKey) =>
    errors?.[key] ? t(`organization:declared.errors.${errors[key]}`) : null;

  const renderText = (
    key: OrgDeclaredKey,
    label: string,
    opts: { inputMode?: "numeric" | "text"; maxLength?: number; transform?: (v: string) => string; hint?: string } = {},
  ) => {
    const id = `${idPrefix}-${key}`;
    const err = errorText(key);
    return (
      <div className="space-y-1.5" key={key}>
        <Label htmlFor={id} required>
          {label}
        </Label>
        <Input
          id={id}
          value={values[key]}
          onChange={(e) => onChange(key, opts.transform ? opts.transform(e.target.value) : e.target.value)}
          inputMode={opts.inputMode}
          maxLength={opts.maxLength}
          autoComplete="off"
          disabled={disabled}
          aria-invalid={!!err}
          className="h-11"
        />
        {err ? (
          <p className="text-xs text-destructive">{err}</p>
        ) : opts.hint ? (
          <p className="text-xs text-muted-foreground">{opts.hint}</p>
        ) : null}
      </div>
    );
  };

  return (
    <fieldset className="space-y-3 rounded-lg border p-3 sm:p-4" disabled={disabled}>
      <legend className="px-1 text-sm font-semibold">{t("organization:declared.title")}</legend>
      <p className="text-xs text-muted-foreground">{t("organization:declared.hint")}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((key) => {
          switch (key) {
            case "licence_number":
              return renderText(key, t("organization:declared.licence_number"));
            case "tin":
              return renderText(key, t("organization:declared.tin"), {
                inputMode: "numeric",
                maxLength: 10,
                transform: (v) => v.replace(/\D/g, "").slice(0, 10),
                hint: t("organization:declared.tin_hint"),
              });
            case "registered_name":
              return renderText(key, t("organization:declared.registered_name"));
            case "id_number":
              return renderText(key, t("organization:declared.id_number"));
            case "full_name":
              return renderText(key, t("organization:declared.full_name"));
            case "expiry_date": {
              const id = `${idPrefix}-expiry_date`;
              const err = errorText("expiry_date");
              return (
                <div className="space-y-1.5" key={key}>
                  <Label htmlFor={id} required={expiryRequired}>
                    {expiryRequired
                      ? t("organization:declared.expiry_date")
                      : t("organization:declared.expiry_date_optional")}
                  </Label>
                  <Input
                    id={id}
                    type="date"
                    value={values.expiry_date}
                    onChange={(e) => onChange("expiry_date", e.target.value)}
                    disabled={disabled}
                    aria-invalid={!!err}
                    className="h-11"
                  />
                  {err ? (
                    <p className="text-xs text-destructive">{err}</p>
                  ) : expiryHint ? (
                    <p className="text-xs text-amber-700 dark:text-amber-300">{expiryHint}</p>
                  ) : null}
                </div>
              );
            }
            default:
              return null;
          }
        })}
      </div>
    </fieldset>
  );
}
