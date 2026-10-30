"use client";

import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Loader2, Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field, Textarea } from "@/app/modules/dashboard/ui/components/form-bits";
import { toNumber } from "@/app/modules/dashboard/server/api/api-fetch";
import { useCreateClaim, useSubmitClaim, useUpdateClaim } from "../../server/hooks/use-claims";
import {
  CLAIM_AGAINST_PARTIES,
  CLAIM_TYPES,
  type Claim,
  type ClaimType,
  type Incident,
} from "../../server/types/claims.types";

const AMOUNT_RE = /^\d{1,10}(\.\d{1,2})?$/;

function suggestedType(incident: Incident): ClaimType | undefined {
  if (incident.type === "damage" || incident.type === "accident") return "cargo_damage";
  if (incident.type === "theft") return "cargo_loss";
  if (incident.type === "delay") return "delay";
  return undefined;
}

export function ClaimForm({
  incident,
  claim,
  onDone,
  onCancel,
}: {
  incident: Incident;
  /** Edit an existing draft. */
  claim?: Claim;
  onDone?: (claim: Claim) => void;
  onCancel?: () => void;
}) {
  const { t } = useTranslation(["claims", "common"]);
  const create = useCreateClaim();
  const update = useUpdateClaim();
  const submit = useSubmitClaim();
  const busy = create.isPending || update.isPending || submit.isPending;
  const noItem = incident.ship_item_id === null;

  const schema = useMemo(
    () =>
      z.object({
        against_party: z.enum(["transporter", "insurer", "platform"]),
        claim_type: z.enum(CLAIM_TYPES, { message: t("claims:validation.claim_type_required") }),
        claimed_amount: z
          .string()
          .trim()
          .regex(AMOUNT_RE, { message: t("claims:validation.amount_format") })
          .refine((v) => Number(v) > 0, { message: t("claims:validation.amount_positive") }),
        description: z.string().max(2000, { message: t("claims:validation.too_long", { max: 2000 }) }),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      against_party: claim?.against_party ?? (noItem ? "insurer" : "transporter"),
      claim_type: (claim?.claim_type ?? suggestedType(incident)) as Values["claim_type"],
      claimed_amount: claim ? String(toNumber(claim.claimed_amount)) : "",
      description: claim?.description ?? "",
    },
  });
  const { errors } = form.formState;

  const save = (andSubmit: boolean) =>
    form.handleSubmit(async (v) => {
      try {
        let result: Claim;
        if (claim) {
          result = await update.mutateAsync({
            id: claim.id,
            payload: {
              claim_type: v.claim_type,
              claimed_amount: v.claimed_amount,
              description: v.description.trim() || null,
            },
          });
          if (andSubmit) result = await submit.mutateAsync(claim.id);
        } else {
          result = await create.mutateAsync({
            incident_id: incident.id,
            against_party: v.against_party,
            claim_type: v.claim_type,
            claimed_amount: v.claimed_amount,
            currency: "ETB",
            description: v.description.trim() || null,
            submit: andSubmit,
          });
        }
        toast.success(andSubmit ? t("claims:claim.submitted_toast") : t("claims:claim.saved_toast"));
        onDone?.(result);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : t("claims:errors.claim_failed"));
      }
    })();

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save(false);
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label={t("claims:fields.against")}
          hint={noItem ? t("claims:fields.against_no_item") : t("claims:fields.against_hint")}
        >
          <Controller
            control={form.control}
            name="against_party"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={busy || !!claim}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CLAIM_AGAINST_PARTIES.map((p) => (
                    <SelectItem key={p} value={p} disabled={p === "transporter" && noItem}>
                      {t(`claims:against.${p}`)}
                    </SelectItem>
                  ))}
                  {claim?.against_party === "platform" && (
                    <SelectItem value="platform">{t("claims:against.platform")}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field label={t("claims:fields.claim_type")} error={errors.claim_type?.message}>
          <Controller
            control={form.control}
            name="claim_type"
            render={({ field }) => (
              <Select value={field.value ?? ""} onValueChange={field.onChange} disabled={busy}>
                <SelectTrigger className="w-full" aria-invalid={!!errors.claim_type}>
                  <SelectValue placeholder={t("claims:fields.claim_type_placeholder")} />
                </SelectTrigger>
                <SelectContent>
                  {CLAIM_TYPES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {t(`claims:claim_type.${c}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field
          label={t("claims:fields.claimed_amount")}
          htmlFor="claim-amount"
          error={errors.claimed_amount?.message}
          className="sm:col-span-2"
        >
          <div className="relative">
            <Input
              id="claim-amount"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              className="pr-14"
              disabled={busy}
              aria-invalid={!!errors.claimed_amount}
              {...form.register("claimed_amount")}
            />
            <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
              ETB
            </span>
          </div>
        </Field>
      </div>

      <Field
        label={t("claims:fields.claim_description")}
        htmlFor="claim-description"
        optional
        optionalText={t("claims:fields.optional")}
        error={errors.description?.message}
      >
        <Textarea
          id="claim-description"
          rows={4}
          placeholder={t("claims:fields.claim_description_placeholder")}
          disabled={busy}
          {...form.register("description")}
        />
      </Field>

      <p className="text-[11px] text-muted-foreground">{t("claims:claim.submit_note")}</p>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
            {t("common:buttons.cancel")}
          </Button>
        )}
        <Button type="submit" variant="outline" disabled={busy} className="gap-2">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {t("claims:claim.save_draft")}
        </Button>
        <Button type="button" disabled={busy} className="gap-2" onClick={() => save(true)}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {t("claims:claim.submit")}
        </Button>
      </div>
    </form>
  );
}
