"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useShipFreeTime,
  useUpdateContainerFreeTime,
} from "../../../server/hooks/use-operations";
import {
  buildFreeTimeSchema,
  recordToValues,
  valuesToPatch,
  type FreeTimeFormValues,
} from "./free-time-form";
import { FreeTimeCoreFields } from "./free-time-core-fields";
import { useFreeTimeMessages } from "./use-free-time-messages";
import { ErrorBlock, LoadingBlock } from "../common/state-blocks";

export type ContainerFreeTimeTarget = {
  containerId: number;
  containerNumber: string;
  shipId: number;
  isReturning?: boolean;
};

/** Edit the free time of one container (PATCH; empty dates clear the clock stop). */
export function ContainerFreeTimeDialog({
  target,
  onOpenChange,
}: {
  target: ContainerFreeTimeTarget | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation(["operations"]);
  const open = target !== null;
  const records = useShipFreeTime(target?.shipId ?? null, open);
  const existing = useMemo(
    () => records.data?.find((r) => r.container_id === target?.containerId) ?? null,
    [records.data, target?.containerId],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {t("operations:demurrage.edit.title", {
              container: target?.containerNumber ?? "",
            })}
          </DialogTitle>
          <DialogDescription>
            {t("operations:demurrage.edit.description")}
          </DialogDescription>
        </DialogHeader>
        {records.isLoading && <LoadingBlock rows={4} />}
        {records.error && (
          <ErrorBlock error={records.error} onRetry={() => records.refetch()} />
        )}
        {target && records.data && (
          <ContainerFreeTimeForm
            key={`${target.containerId}-${existing?.updated_at ?? "new"}`}
            target={target}
            initial={recordToValues(existing)}
            isNew={!existing}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ContainerFreeTimeForm({
  target,
  initial,
  isNew,
  onDone,
}: {
  target: ContainerFreeTimeTarget;
  initial: FreeTimeFormValues;
  isNew: boolean;
  onDone: () => void;
}) {
  const { t } = useTranslation(["operations"]);
  const messages = useFreeTimeMessages();
  const schema = useMemo(() => buildFreeTimeSchema(messages, isNew), [messages, isNew]);
  const mutation = useUpdateContainerFreeTime();

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<FreeTimeFormValues>({
    resolver: zodResolver(schema),
    defaultValues: initial,
  });

  const onSubmit = handleSubmit((values) => {
    const body = valuesToPatch(values);
    if (target.isReturning === false) {
      // Detention never runs for non-returning containers: don't touch it
      delete body.detention_free_days;
      delete body.detention_rate_tiers;
      delete body.empty_returned_at;
    }
    mutation.mutate(
      { containerId: target.containerId, body },
      {
        onSuccess: () => {
          toast.success(t("operations:demurrage.edit.saved"));
          onDone();
        },
        onError: (e) =>
          toast.error(t("operations:demurrage.edit.save_failed"), {
            description: e instanceof Error ? e.message : undefined,
          }),
      },
    );
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <FreeTimeCoreFields
        control={control}
        register={register}
        errors={errors}
        idPrefix={`ft-${target.containerId}`}
        showClockStops
        isReturning={target.isReturning}
        requireCore={isNew}
      />
      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {t("operations:common.cancel")}
        </Button>
        <Button type="submit" disabled={mutation.isPending || (!isNew && !isDirty)}>
          {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {t("operations:common.save")}
        </Button>
      </DialogFooter>
    </form>
  );
}
