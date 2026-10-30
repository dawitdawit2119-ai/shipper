"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, CheckCircle2, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  createShipFromTemplateSchema,
  type CreateShipFromTemplateInput,
} from "@/lib/zod/shipment.schema";
import { useCreateShipFromTemplate } from "@/app/modules/shipment/server/hooks/use-ship-templates";
import { useUpdateContainer } from "@/app/modules/container/server/hooks/use-update-container";
import type {
  CreateShipFromTemplateResult,
  ShipTemplate,
  TemplateCreatedContainer,
} from "@/app/modules/shipment/server/types/ship-template.types";
import { formatLocationLabel } from "@/app/modules/shipment/server/api/http";

function sizeLabel(size: string) {
  return size === "forty_feet" ? "40ft" : size === "twenty_feet" ? "20ft" : size;
}

function defaults(template: ShipTemplate): CreateShipFromTemplateInput {
  return {
    pickup_date: "",
    delivery_date: "",
    bill_of_lading_number: "",
    include_containers: true,
    assign_clearing_agent: true,
    insurance_declared_value: "",
    container_numbers: template.container_specs.map((s) =>
      Array.from({ length: Number(s.quantity ?? 1) }, () => ""),
    ),
  };
}

/** Inline editor for a placeholder container number (PATCH /container/{id}). */
function PlaceholderContainerRow({ container }: { container: TemplateCreatedContainer }) {
  const { t } = useTranslation(["shipment"]);
  const [value, setValue] = useState(container.container_number);
  const [saved, setSaved] = useState(false);
  const update = useUpdateContainer();
  const dirty = value.trim() !== container.container_number && value.trim().length > 0;

  return (
    <div className="flex items-center gap-2">
      <span className="w-12 shrink-0 text-xs text-muted-foreground">
        {sizeLabel(container.container_size)}
      </span>
      <Input
        className="h-9 font-mono"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setSaved(false);
        }}
      />
      {saved ? (
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
      ) : (
        <Button
          type="button"
          size="icon"
          variant="outline"
          aria-label={t("shipment:templates.save_number")}
          disabled={!dirty || update.isPending}
          onClick={() =>
            update.mutate(
              { id: container.id, data: { container_number: value.trim() } },
              {
                onSuccess: () => setSaved(true),
                onError: (e: Error) => toast.error(e.message),
              },
            )
          }
        >
          {update.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
        </Button>
      )}
    </div>
  );
}

function ResultView({
  result,
  onClose,
}: {
  result: CreateShipFromTemplateResult;
  onClose: () => void;
}) {
  const { t } = useTranslation(["shipment", "common"]);
  const placeholders = result.containers.filter((c) =>
    result.placeholder_container_ids.includes(c.id),
  );
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 p-3">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
        <div className="text-sm">
          <p className="font-semibold">
            {t("shipment:templates.ship_created_title", {
              tracking: result.ship.tracking_number ?? `#${result.ship.id}`,
            })}
          </p>
          <p className="text-muted-foreground">
            {t("shipment:templates.containers_created", { count: result.containers.length })}
          </p>
        </div>
      </div>

      {placeholders.length > 0 && (
        <div className="space-y-2 rounded-md border border-amber-300 bg-amber-50/60 dark:bg-amber-950/20 p-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4" />
            {t("shipment:templates.placeholders_title", { count: placeholders.length })}
          </p>
          <p className="text-xs text-muted-foreground">{t("shipment:templates.placeholders_hint")}</p>
          {placeholders.map((c) => (
            <PlaceholderContainerRow key={c.id} container={c} />
          ))}
        </div>
      )}

      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        <li>{t("shipment:templates.next_upload_docs")}</li>
        {result.clearing_agent_id && <li>{t("shipment:templates.next_agent_assigned")}</li>}
        {result.ship_insurance_id && <li>{t("shipment:templates.next_insurance_added")}</li>}
      </ul>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          {t("common:buttons.close", { defaultValue: "Close" })}
        </Button>
        <Button asChild>
          <Link href={`/dashboard/shipments/placeholder?id=${result.ship.id}`}>
            {t("shipment:templates.open_shipment")}
          </Link>
        </Button>
      </DialogFooter>
    </div>
  );
}

export function CreateShipFromTemplateDialog({
  template,
  open,
  onOpenChange,
}: {
  template: ShipTemplate;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation(["shipment", "common"]);
  const createShip = useCreateShipFromTemplate();
  const [result, setResult] = useState<CreateShipFromTemplateResult | null>(null);

  const form = useForm<CreateShipFromTemplateInput>({
    resolver: zodResolver(createShipFromTemplateSchema),
    defaultValues: defaults(template),
  });
  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = form;
  const includeContainers = watch("include_containers");

  useEffect(() => {
    if (open) {
      reset(defaults(template));
      setResult(null);
    }
  }, [open, template, reset]);

  const onSubmit = (v: CreateShipFromTemplateInput) => {
    const declared = parseFloat(v.insurance_declared_value ?? "");
    const numbers = v.container_numbers.map((group) => group.map((n) => n.trim()).filter(Boolean));
    createShip.mutate(
      {
        templateId: template.id,
        payload: {
          pickup_date: new Date(v.pickup_date).toISOString(),
          delivery_date: new Date(v.delivery_date).toISOString(),
          include_containers: v.include_containers,
          assign_clearing_agent: v.assign_clearing_agent,
          container_numbers: v.include_containers && numbers.some((g) => g.length) ? numbers : null,
          shipment_details: v.bill_of_lading_number?.trim()
            ? { bill_of_lading_number: v.bill_of_lading_number.trim() }
            : null,
          insurance_declared_value:
            template.default_insurance_product_id && declared > 0 ? declared : null,
        },
      },
      { onSuccess: (res) => setResult(res) },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("shipment:templates.create_ship_title", { name: template.name })}</DialogTitle>
          <DialogDescription>
            {formatLocationLabel(template.origin)} → {formatLocationLabel(template.destination)}
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <ResultView result={result} onClose={() => onOpenChange(false)} />
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="tpl-pickup">{t("shipment:create_form.pickup_date")}</Label>
                <Input id="tpl-pickup" type="date" {...register("pickup_date")} />
                {errors.pickup_date && (
                  <p className="text-xs text-destructive">{errors.pickup_date.message}</p>
                )}
              </div>
              <div className="space-y-1">
                <Label htmlFor="tpl-delivery">{t("shipment:create_form.delivery_date")}</Label>
                <Input id="tpl-delivery" type="date" {...register("delivery_date")} />
                {errors.delivery_date && (
                  <p className="text-xs text-destructive">{errors.delivery_date.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="tpl-bl">{t("shipment:create_form.bill_of_lading")}</Label>
              <Input
                id="tpl-bl"
                placeholder={t("common:labels.optional", { defaultValue: "Optional" })}
                {...register("bill_of_lading_number")}
              />
            </div>

            {template.container_specs.length > 0 && (
              <div className="space-y-2">
                <Controller
                  name="include_containers"
                  control={control}
                  render={({ field }) => (
                    <label className="flex items-center gap-2 text-sm">
                      <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                      {t("shipment:templates.include_containers_create")}
                    </label>
                  )}
                />
                {includeContainers && (
                  <div className="space-y-3 rounded-md border p-3">
                    <p className="text-xs text-muted-foreground">
                      {t("shipment:templates.container_numbers_hint")}
                    </p>
                    {template.container_specs.map((spec, specIdx) => (
                      <div key={specIdx} className="space-y-1.5">
                        <p className="text-xs font-medium">
                          {spec.quantity} × {sizeLabel(spec.container_size)} ·{" "}
                          {t(`common:container_types.${spec.container_type}`, {
                            defaultValue: spec.container_type,
                          })}
                          {spec.is_returning ? ` · ${t("shipment:estimate.returning")}` : ""}
                        </p>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {Array.from({ length: Number(spec.quantity ?? 1) }).map((_, n) => (
                            <Input
                              key={n}
                              className="h-9 font-mono"
                              placeholder={t("shipment:templates.container_number_placeholder", {
                                n: n + 1,
                              })}
                              {...register(`container_numbers.${specIdx}.${n}` as const)}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {template.default_clearing_agent_id && (
              <Controller
                name="assign_clearing_agent"
                control={control}
                render={({ field }) => (
                  <label className="flex items-center gap-2 text-sm">
                    <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
                    {t("shipment:templates.assign_default_agent")}
                  </label>
                )}
              />
            )}

            {template.default_insurance_product_id && (
              <div className="space-y-1">
                <Label htmlFor="tpl-ins">{t("shipment:templates.insurance_declared_value")}</Label>
                <Input
                  id="tpl-ins"
                  type="number"
                  min={1}
                  placeholder={t("common:labels.optional", { defaultValue: "Optional" })}
                  {...register("insurance_declared_value")}
                />
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {t("common:buttons.cancel")}
              </Button>
              <Button type="submit" disabled={createShip.isPending}>
                {createShip.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
                {t("shipment:templates.create_ship")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
