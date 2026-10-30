"use client";

import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useShipments } from "@/app/modules/shipment/server/hooks/use-shipments";
import { useAcceptedShipItems } from "@/app/modules/shipment/server/hooks/use-accepted-ship-items";
import { Field, Textarea } from "@/app/modules/dashboard/ui/components/form-bits";
import { humanize } from "@/app/modules/dashboard/ui/lib/display";
import { useReportIncident } from "../../server/hooks/use-incidents";
import { incidentsApi } from "../../server/api/claims.api";
import {
  INCIDENT_SEVERITIES,
  INCIDENT_TYPES,
  type Incident,
} from "../../server/types/claims.types";
import { FilePicker, MAX_ATTACHMENT_MB } from "./file-picker";

const NONE = "__none__";

function nowLocal(): string {
  const d = new Date();
  d.setSeconds(0, 0);
  const tz = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 16);
}

export type ReportIncidentFormProps = {
  /** Fix the shipment (hides the shipment picker). */
  shipId?: number;
  /** Pre-select a ship item (transporter group). */
  shipItemId?: number;
  /** Pre-select a container. */
  containerId?: number;
  onSuccess?: (incident: Incident) => void;
  onCancel?: () => void;
};

export function ReportIncidentForm({
  shipId,
  shipItemId,
  containerId,
  onSuccess,
  onCancel,
}: ReportIncidentFormProps) {
  const { t } = useTranslation(["claims", "common"]);
  const report = useReportIncident();
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);

  const schema = useMemo(
    () =>
      z.object({
        ship_id: z.string().min(1, { message: t("claims:validation.ship_required") }),
        ship_item_id: z.string(),
        container_id: z.string(),
        type: z.enum(INCIDENT_TYPES, { message: t("claims:validation.type_required") }),
        severity: z.enum(INCIDENT_SEVERITIES),
        occurred_at: z
          .string()
          .min(1, { message: t("claims:validation.occurred_required") })
          .refine((v) => new Date(v).getTime() <= Date.now() + 5 * 60_000, {
            message: t("claims:validation.occurred_future"),
          }),
        title: z.string().max(255, { message: t("claims:validation.too_long", { max: 255 }) }),
        location_description: z
          .string()
          .max(500, { message: t("claims:validation.too_long", { max: 500 }) }),
        description: z
          .string()
          .max(2000, { message: t("claims:validation.too_long", { max: 2000 }) }),
      }),
    [t],
  );
  type FormValues = z.infer<typeof schema>;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      ship_id: shipId ? String(shipId) : "",
      ship_item_id: shipItemId ? String(shipItemId) : NONE,
      container_id: containerId ? String(containerId) : NONE,
      type: undefined as unknown as FormValues["type"],
      severity: "medium",
      occurred_at: nowLocal(),
      title: "",
      location_description: "",
      description: "",
    },
  });
  const { errors } = form.formState;

  const selectedShip = useWatch({ control: form.control, name: "ship_id" });
  const selectedItem = useWatch({ control: form.control, name: "ship_item_id" });
  const shipNum = selectedShip ? Number(selectedShip) : null;

  const shipments = useShipments(shipId ? undefined : { per_page: 100 });
  const shipItems = useAcceptedShipItems(shipNum);

  const shipOptions = useMemo(
    () => [...(shipments.data?.items ?? [])].sort((a, b) => b.id - a.id),
    [shipments.data],
  );
  const containers = useMemo(() => {
    const item = shipItems.data?.find((i) => String(i.id) === selectedItem);
    return item?.containers ?? [];
  }, [shipItems.data, selectedItem]);

  const busy = report.isPending || uploading;

  const onSubmit = form.handleSubmit(async (v) => {
    let incident: Incident;
    try {
      incident = await report.mutateAsync({
        ship_id: Number(v.ship_id),
        ship_item_id: v.ship_item_id !== NONE ? Number(v.ship_item_id) : null,
        container_id: v.container_id !== NONE ? Number(v.container_id) : null,
        type: v.type,
        severity: v.severity,
        occurred_at: new Date(v.occurred_at).toISOString(),
        title: v.title.trim() || null,
        location_description: v.location_description.trim() || null,
        description: v.description.trim() || null,
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("claims:errors.report_failed"));
      return;
    }

    const valid = files.filter((f) => f.size <= MAX_ATTACHMENT_MB * 1024 * 1024);
    let failed = files.length - valid.length;
    if (valid.length) {
      setUploading(true);
      for (const f of valid) {
        try {
          await incidentsApi.uploadAttachment(incident.id, f);
        } catch {
          failed += 1;
        }
      }
      setUploading(false);
    }
    if (failed) toast.warning(t("claims:report.uploaded_partial", { count: failed }));
    else toast.success(t("claims:report.success"));
    onSuccess?.(incident);
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {!shipId && (
        <Field label={t("claims:fields.shipment")} error={errors.ship_id?.message}>
          <Controller
            control={form.control}
            name="ship_id"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(v) => {
                  field.onChange(v);
                  form.setValue("ship_item_id", NONE);
                  form.setValue("container_id", NONE);
                }}
                disabled={busy}
              >
                <SelectTrigger className="w-full" aria-invalid={!!errors.ship_id}>
                  <SelectValue
                    placeholder={
                      shipments.isLoading ? t("common:buttons.loading") : t("claims:fields.shipment_placeholder")
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {shipOptions.length === 0 && !shipments.isLoading ? (
                    <div className="px-2 py-1.5 text-xs text-muted-foreground">{t("claims:fields.no_shipments")}</div>
                  ) : (
                    shipOptions.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {s.tracking_number || `#${s.id}`} · {humanize(s.origin)} → {humanize(s.destination)}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            )}
          />
        </Field>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field
          label={t("claims:fields.ship_item")}
          optional
          optionalText={t("claims:fields.optional")}
          hint={t("claims:fields.ship_item_hint")}
        >
          <Controller
            control={form.control}
            name="ship_item_id"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(v) => {
                  field.onChange(v);
                  form.setValue("container_id", NONE);
                }}
                disabled={busy || !shipNum}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t("claims:fields.whole_shipment")}</SelectItem>
                  {(shipItems.data ?? []).map((i) => (
                    <SelectItem key={i.id} value={String(i.id)}>
                      {t("claims:fields.ship_item_option", { id: i.id, count: i.containers?.length ?? 0 })}
                    </SelectItem>
                  ))}
                  {shipItemId && !shipItems.data?.some((i) => i.id === shipItemId) && (
                    <SelectItem value={String(shipItemId)}>
                      {t("claims:fields.ship_item_option", { id: shipItemId, count: 0 })}
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field label={t("claims:fields.container")} optional optionalText={t("claims:fields.optional")}>
          <Controller
            control={form.control}
            name="container_id"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={field.onChange}
                disabled={busy || (containers.length === 0 && !containerId)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t("claims:fields.no_container")}</SelectItem>
                  {containers.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.container_number}
                    </SelectItem>
                  ))}
                  {containerId && !containers.some((c) => c.id === containerId) && (
                    <SelectItem value={String(containerId)}>#{containerId}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field label={t("claims:fields.type")} error={errors.type?.message}>
          <Controller
            control={form.control}
            name="type"
            render={({ field }) => (
              <Select value={field.value ?? ""} onValueChange={field.onChange} disabled={busy}>
                <SelectTrigger className="w-full" aria-invalid={!!errors.type}>
                  <SelectValue placeholder={t("claims:fields.type_placeholder")} />
                </SelectTrigger>
                <SelectContent>
                  {INCIDENT_TYPES.map((v) => (
                    <SelectItem key={v} value={v}>
                      {t(`claims:incident_type.${v}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field label={t("claims:fields.severity")}>
          <Controller
            control={form.control}
            name="severity"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={busy}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INCIDENT_SEVERITIES.map((v) => (
                    <SelectItem key={v} value={v}>
                      {t(`claims:severity.${v}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </Field>

        <Field label={t("claims:fields.occurred_at")} htmlFor="incident-occurred" error={errors.occurred_at?.message}>
          <Input
            id="incident-occurred"
            type="datetime-local"
            max={nowLocal()}
            disabled={busy}
            aria-invalid={!!errors.occurred_at}
            {...form.register("occurred_at")}
          />
        </Field>

        <Field
          label={t("claims:fields.location")}
          htmlFor="incident-location"
          optional
          optionalText={t("claims:fields.optional")}
          error={errors.location_description?.message}
        >
          <Input
            id="incident-location"
            placeholder={t("claims:fields.location_placeholder")}
            disabled={busy}
            {...form.register("location_description")}
          />
        </Field>
      </div>

      <Field
        label={t("claims:fields.title")}
        htmlFor="incident-title"
        optional
        optionalText={t("claims:fields.optional")}
        error={errors.title?.message}
      >
        <Input id="incident-title" disabled={busy} {...form.register("title")} />
      </Field>

      <Field
        label={t("claims:fields.description")}
        htmlFor="incident-description"
        optional
        optionalText={t("claims:fields.optional")}
        error={errors.description?.message}
      >
        <Textarea
          id="incident-description"
          rows={4}
          placeholder={t("claims:fields.description_placeholder")}
          disabled={busy}
          {...form.register("description")}
        />
      </Field>

      <Field label={t("claims:attachments.title")} optional optionalText={t("claims:fields.optional")}>
        <FilePicker files={files} onChange={setFiles} disabled={busy} />
      </Field>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            {t("common:buttons.cancel")}
          </Button>
        )}
        <Button type="submit" disabled={busy} className="gap-2">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {uploading ? t("claims:report.uploading") : t("claims:report.submit")}
        </Button>
      </div>
    </form>
  );
}
