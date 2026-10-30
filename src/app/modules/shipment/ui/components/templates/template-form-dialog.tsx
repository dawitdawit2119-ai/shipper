"use client";

import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  originDestinationEnum,
  shipTemplateFormSchema,
  type ShipTemplateFormInput,
} from "@/lib/zod/shipment.schema";
import {
  useCreateShipTemplate,
  useUpdateShipTemplate,
} from "@/app/modules/shipment/server/hooks/use-ship-templates";
import type {
  ShipTemplate,
  TemplateContainerSpec,
} from "@/app/modules/shipment/server/types/ship-template.types";
import {
  formatLocationLabel,
  toBackendLocation,
  toFormLocation,
} from "@/app/modules/shipment/server/api/http";

type Origin = ShipTemplateFormInput["origin"];

function asOrigin(value?: string | null): Origin {
  const parsed = originDestinationEnum.safeParse(toFormLocation(value));
  return (parsed.success ? parsed.data : "") as Origin;
}

function toFormValues(template?: ShipTemplate | null): ShipTemplateFormInput {
  return {
    name: template?.name ?? "",
    origin: asOrigin(template?.origin),
    destination: asOrigin(template?.destination),
    notes: template?.notes ?? "",
    container_specs: (template?.container_specs ?? []).map((s) => ({
      container_size: s.container_size,
      container_type: s.container_type,
      gross_weight: Number(s.gross_weight),
      is_returning: !!s.is_returning,
      quantity: Number(s.quantity ?? 1),
    })),
  };
}

const EMPTY_SPEC = {
  container_size: "forty_feet" as const,
  container_type: "dry" as const,
  gross_weight: 20000,
  is_returning: false,
  quantity: 1,
};

export function TemplateFormDialog({
  open,
  onOpenChange,
  template,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit when given, otherwise create */
  template?: ShipTemplate | null;
}) {
  const { t } = useTranslation(["shipment", "common"]);
  const create = useCreateShipTemplate();
  const update = useUpdateShipTemplate();
  const isEdit = !!template;

  const form = useForm<ShipTemplateFormInput>({
    resolver: zodResolver(shipTemplateFormSchema),
    defaultValues: toFormValues(template),
  });
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = form;
  const specs = useFieldArray({ control, name: "container_specs" });

  useEffect(() => {
    if (open) reset(toFormValues(template));
  }, [open, template, reset]);

  const onSubmit = (values: ShipTemplateFormInput) => {
    // Keep fields the form does not edit (cargo details, return location, truck type…)
    const container_specs: TemplateContainerSpec[] = values.container_specs.map((s, i) => ({
      ...(template?.container_specs?.[i] ?? {}),
      ...s,
      gross_weight_unit: "kg",
    }));
    const payload = {
      name: values.name.trim(),
      origin: toBackendLocation(values.origin) ?? values.origin,
      destination: toBackendLocation(values.destination) ?? values.destination,
      notes: values.notes?.trim() || null,
      container_specs,
    };
    const done = { onSuccess: () => onOpenChange(false) };
    if (template) update.mutate({ id: template.id, payload }, done);
    else create.mutate(payload, done);
  };

  const pending = create.isPending || update.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? t("shipment:templates.edit_title") : t("shipment:templates.create_title")}
          </DialogTitle>
          <DialogDescription>{t("shipment:templates.form_description")}</DialogDescription>
        </DialogHeader>

        <form id="template-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="tpl-form-name">{t("shipment:templates.name")}</Label>
            <Input id="tpl-form-name" {...register("name")} />
            {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(["origin", "destination"] as const).map((key) => (
              <div key={key} className="space-y-1">
                <Label>{t(`shipment:create_form.${key}`)}</Label>
                <Controller
                  name={key}
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value || undefined} onValueChange={field.onChange}>
                      <SelectTrigger className="w-full">
                        <SelectValue
                          placeholder={t(
                            key === "origin"
                              ? "shipment:create_form.select_origin"
                              : "shipment:create_form.select_destination",
                          )}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {originDestinationEnum.options.map((o) => (
                          <SelectItem key={o} value={o}>
                            {formatLocationLabel(o)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors[key] && (
                  <p className="text-xs text-destructive">{errors[key]?.message}</p>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <Label htmlFor="tpl-form-notes">{t("shipment:templates.notes")}</Label>
            <Input id="tpl-form-notes" {...register("notes")} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>{t("shipment:templates.container_specs")}</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={specs.fields.length >= 30}
                onClick={() => specs.append({ ...EMPTY_SPEC })}
              >
                <Plus className="h-4 w-4 mr-1" />
                {t("shipment:templates.add_spec")}
              </Button>
            </div>
            {specs.fields.length === 0 && (
              <p className="text-xs text-muted-foreground">{t("shipment:templates.no_specs")}</p>
            )}
            {specs.fields.map((field, idx) => (
              <div
                key={field.id}
                className="grid grid-cols-2 items-end gap-2 rounded-md border p-2 sm:grid-cols-[1fr_1fr_1fr_80px_auto_auto]"
              >
                <div className="space-y-1">
                  <Label className="text-xs">{t("shipment:estimate.container_size")}</Label>
                  <Controller
                    name={`container_specs.${idx}.container_size`}
                    control={control}
                    render={({ field: f }) => (
                      <Select value={f.value} onValueChange={f.onChange}>
                        <SelectTrigger className="h-9 w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="twenty_feet">20ft</SelectItem>
                          <SelectItem value="forty_feet">40ft</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t("shipment:templates.container_type")}</Label>
                  <Controller
                    name={`container_specs.${idx}.container_type`}
                    control={control}
                    render={({ field: f }) => (
                      <Select value={f.value} onValueChange={f.onChange}>
                        <SelectTrigger className="h-9 w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {(["dry", "reefer", "open_top", "tank"] as const).map((ct) => (
                            <SelectItem key={ct} value={ct}>
                              {t(`common:container_types.${ct}`, {
                                defaultValue: ct.replace(/_/g, " "),
                              })}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t("shipment:estimate.weight_kg")}</Label>
                  <Input
                    className="h-9"
                    type="number"
                    min={1}
                    {...register(`container_specs.${idx}.gross_weight`, { valueAsNumber: true })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">{t("shipment:templates.quantity")}</Label>
                  <Input
                    className="h-9"
                    type="number"
                    min={1}
                    max={30}
                    {...register(`container_specs.${idx}.quantity`, { valueAsNumber: true })}
                  />
                </div>
                <Controller
                  name={`container_specs.${idx}.is_returning`}
                  control={control}
                  render={({ field: f }) => (
                    <label className="flex items-center gap-1.5 pb-2 text-xs">
                      <Checkbox checked={f.value} onCheckedChange={(v) => f.onChange(v === true)} />
                      {t("shipment:estimate.returning")}
                    </label>
                  )}
                />
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={t("common:buttons.delete")}
                  onClick={() => specs.remove(idx)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                {errors.container_specs?.[idx] && (
                  <p className="col-span-full text-xs text-destructive">
                    {errors.container_specs[idx]?.gross_weight?.message ||
                      errors.container_specs[idx]?.quantity?.message}
                  </p>
                )}
              </div>
            ))}
            <p className="text-xs text-muted-foreground">{t("shipment:templates.specs_hint")}</p>
          </div>
        </form>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("common:buttons.cancel")}
          </Button>
          <Button type="submit" form="template-form" disabled={pending}>
            {pending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
            {t("common:buttons.save", { defaultValue: "Save" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
