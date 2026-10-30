"use client";

import { useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useContainers } from "@/app/modules/container/server/hooks/use-containers";
import type { Container } from "@/app/modules/container/server/types/container.types";
import {
  useShipFreeTime,
  useUpsertShipFreeTime,
} from "../../../server/hooks/use-operations";
import type { ContainerFreeTime } from "../../../server/types/operations.types";
import {
  buildBulkSchema,
  recordToValues,
  valuesToBulk,
  type BulkFreeTimeFormValues,
  type OverrideInput,
} from "./free-time-form";
import { FreeTimeCoreFields } from "./free-time-core-fields";
import { errorAt, FormField } from "./free-time-fields";
import { useFreeTimeMessages } from "./use-free-time-messages";
import { EmptyBlock, ErrorBlock, LoadingBlock } from "../common/state-blocks";
import { isoToLocalInput } from "../../../lib/format";

/**
 * Bulk free-time setup for every container of a ship
 * (PUT /demurrage/ships/{id}/free-time): defaults + per-container overrides.
 */
export function ShipFreeTimeSheet({
  shipId,
  open,
  onOpenChange,
  title,
}: {
  shipId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** e.g. the tracking number */
  title?: string;
}) {
  const { t } = useTranslation(["operations"]);
  const containersQ = useContainers(
    { ship_id: shipId ?? undefined, per_page: 100 },
    { enabled: open && !!shipId },
  );
  const recordsQ = useShipFreeTime(shipId, open);

  const containers = (containersQ.data?.items ?? []).filter(
    (c) => c.ship_id === shipId || c.ship_id === undefined || c.ship_id === null,
  );
  const loading = containersQ.isLoading || recordsQ.isLoading;
  const error = containersQ.error || recordsQ.error;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl"
      >
        <SheetHeader className="border-b p-4">
          <SheetTitle>
            {t("operations:demurrage.setup.title")}
            {title ? ` · ${title}` : ""}
          </SheetTitle>
          <SheetDescription>
            {t("operations:demurrage.setup.description")}
          </SheetDescription>
        </SheetHeader>
        {loading && <LoadingBlock rows={5} className="p-4" />}
        {error && !loading && (
          <div className="p-4">
            <ErrorBlock
              error={error}
              onRetry={() => {
                containersQ.refetch();
                recordsQ.refetch();
              }}
            />
          </div>
        )}
        {!loading && !error && shipId && containers.length === 0 && (
          <div className="p-4">
            <EmptyBlock
              title={t("operations:demurrage.setup.no_containers_title")}
              description={t("operations:demurrage.setup.no_containers_description")}
            />
          </div>
        )}
        {!loading && !error && shipId && containers.length > 0 && recordsQ.data && (
          <BulkForm
            key={`${shipId}-${recordsQ.dataUpdatedAt}`}
            shipId={shipId}
            containers={containers}
            records={recordsQ.data}
            onDone={() => onOpenChange(false)}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function BulkForm({
  shipId,
  containers,
  records,
  onDone,
}: {
  shipId: number;
  containers: Container[];
  records: ContainerFreeTime[];
  onDone: () => void;
}) {
  const { t } = useTranslation(["operations"]);
  const messages = useFreeTimeMessages();
  const schema = useMemo(() => buildBulkSchema(messages), [messages]);
  const mutation = useUpsertShipFreeTime(shipId);

  const byContainer = useMemo(
    () => new Map(records.map((r) => [r.container_id, r])),
    [records],
  );

  const defaultValues = useMemo<BulkFreeTimeFormValues>(() => {
    const base = recordToValues(records[0]);
    return {
      defaults: { ...base, gate_out_at: "", empty_returned_at: "" },
      overrides: containers.map<OverrideInput>((c) => {
        const r = byContainer.get(c.id);
        return {
          container_id: c.id,
          enabled: false,
          shipping_line: r?.shipping_line ?? "",
          discharge_date: isoToLocalInput(r?.discharge_date),
          port_free_days: r ? String(r.port_free_days) : "",
          detention_free_days: r ? String(r.detention_free_days) : "",
          gate_out_at: isoToLocalInput(r?.gate_out_at),
          empty_returned_at: isoToLocalInput(r?.empty_returned_at),
        };
      }),
    };
  }, [records, containers, byContainer]);

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BulkFreeTimeFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const overrides = useWatch({ control, name: "overrides" });
  const anyReturning = containers.some((c) => c.is_returning);

  const onSubmit = handleSubmit((values) => {
    mutation.mutate(valuesToBulk(values), {
      onSuccess: (res) => {
        toast.success(
          res.success_message || t("operations:demurrage.setup.saved"),
        );
        onDone();
      },
      onError: (e) =>
        toast.error(t("operations:demurrage.setup.save_failed"), {
          description: e instanceof Error ? e.message : undefined,
        }),
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        <section className="space-y-3">
          <div>
            <h3 className="font-semibold">
              {t("operations:demurrage.setup.defaults_title")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("operations:demurrage.setup.defaults_hint", {
                count: containers.length,
              })}
            </p>
          </div>
          <FreeTimeCoreFields
            control={control}
            register={register}
            errors={errors}
            prefix="defaults."
            idPrefix={`bulk-${shipId}`}
            isReturning={anyReturning ? undefined : false}
            requireCore
          />
        </section>

        <Separator />

        <section className="space-y-3">
          <div>
            <h3 className="font-semibold">
              {t("operations:demurrage.setup.overrides_title")}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t("operations:demurrage.setup.overrides_hint")}
            </p>
          </div>
          <ul className="space-y-2">
            {containers.map((c, i) => {
              const enabled = overrides?.[i]?.enabled;
              const configured = byContainer.has(c.id);
              const base = `overrides.${i}` as const;
              return (
                <li key={c.id} className="rounded-md border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="font-medium break-all">
                        {c.container_number}
                      </span>
                      {c.is_returning && (
                        <Badge variant="outline">
                          {t("operations:demurrage.returning")}
                        </Badge>
                      )}
                      {!configured && (
                        <Badge variant="warning">
                          {t("operations:demurrage.not_set_up")}
                        </Badge>
                      )}
                    </div>
                    <Controller
                      control={control}
                      name={`${base}.enabled`}
                      render={({ field }) => (
                        <label className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                          {t("operations:demurrage.setup.override")}
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            aria-label={t("operations:demurrage.setup.override_for", {
                              container: c.container_number,
                            })}
                          />
                        </label>
                      )}
                    />
                  </div>
                  {enabled && (
                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <FormField
                        id={`ov-${c.id}-line`}
                        label={t("operations:demurrage.form.shipping_line")}
                        error={errorAt(errors, `${base}.shipping_line`)}
                      >
                        <Input id={`ov-${c.id}-line`} {...register(`${base}.shipping_line`)} />
                      </FormField>
                      <FormField
                        id={`ov-${c.id}-discharge`}
                        label={t("operations:demurrage.form.discharge_date")}
                        error={errorAt(errors, `${base}.discharge_date`)}
                      >
                        <Input
                          id={`ov-${c.id}-discharge`}
                          type="datetime-local"
                          {...register(`${base}.discharge_date`)}
                        />
                      </FormField>
                      <FormField
                        id={`ov-${c.id}-port`}
                        label={t("operations:demurrage.form.port_free_days")}
                        error={errorAt(errors, `${base}.port_free_days`)}
                      >
                        <Input
                          id={`ov-${c.id}-port`}
                          inputMode="numeric"
                          {...register(`${base}.port_free_days`)}
                        />
                      </FormField>
                      {c.is_returning && (
                        <FormField
                          id={`ov-${c.id}-det`}
                          label={t("operations:demurrage.form.detention_free_days")}
                          error={errorAt(errors, `${base}.detention_free_days`)}
                        >
                          <Input
                            id={`ov-${c.id}-det`}
                            inputMode="numeric"
                            {...register(`${base}.detention_free_days`)}
                          />
                        </FormField>
                      )}
                      <FormField
                        id={`ov-${c.id}-gate`}
                        label={t("operations:demurrage.form.gate_out_at")}
                        error={errorAt(errors, `${base}.gate_out_at`)}
                      >
                        <Input
                          id={`ov-${c.id}-gate`}
                          type="datetime-local"
                          {...register(`${base}.gate_out_at`)}
                        />
                      </FormField>
                      {c.is_returning && (
                        <FormField
                          id={`ov-${c.id}-ret`}
                          label={t("operations:demurrage.form.empty_returned_at")}
                          error={errorAt(errors, `${base}.empty_returned_at`)}
                        >
                          <Input
                            id={`ov-${c.id}-ret`}
                            type="datetime-local"
                            {...register(`${base}.empty_returned_at`)}
                          />
                        </FormField>
                      )}
                      <p className="text-xs text-muted-foreground sm:col-span-2">
                        {t("operations:demurrage.setup.override_blank_hint")}
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <SheetFooter className="flex-row justify-end gap-2 border-t p-4">
        <Button type="button" variant="outline" onClick={onDone}>
          {t("operations:common.cancel")}
        </Button>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t("operations:demurrage.setup.save_all", { count: containers.length })}
        </Button>
      </SheetFooter>
    </form>
  );
}
