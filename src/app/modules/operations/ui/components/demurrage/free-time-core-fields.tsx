"use client";

import {
  useWatch,
  type ArrayPath,
  type Control,
  type FieldErrors,
  type FieldValues,
  type Path,
  type UseFormRegister,
} from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { errorAt, FormField, RateTiersField } from "./free-time-fields";
import { DEFAULT_CURRENCY } from "./free-time-form";

/**
 * Fields of one free-time record. `prefix` is "" for the single-container form
 * and "defaults." for the ship bulk form.
 */
export function FreeTimeCoreFields<T extends FieldValues>({
  control,
  register,
  errors,
  prefix = "",
  idPrefix,
  showClockStops,
  isReturning,
  requireCore,
}: {
  control: Control<T>;
  register: UseFormRegister<T>;
  errors: FieldErrors<T>;
  prefix?: string;
  idPrefix: string;
  /** Show gate-out / empty-return dates (single container only). */
  showClockStops?: boolean;
  /** Detention only applies to returning containers. Undefined = unknown/mixed. */
  isReturning?: boolean;
  requireCore?: boolean;
}) {
  const { t } = useTranslation(["operations"]);
  const p = (k: string) => `${prefix}${k}` as Path<T>;
  const err = (k: string) => errorAt(errors as FieldErrors, `${prefix}${k}`);
  const currency =
    ((useWatch({ control, name: p("currency") }) as string | undefined) || "")
      .toUpperCase() || DEFAULT_CURRENCY;
  const req = requireCore ? " *" : "";

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id={`${idPrefix}-line`}
          label={t("operations:demurrage.form.shipping_line")}
          error={err("shipping_line")}
        >
          <Input
            id={`${idPrefix}-line`}
            placeholder={t("operations:demurrage.form.shipping_line_placeholder")}
            {...register(p("shipping_line"))}
          />
        </FormField>
        <FormField
          id={`${idPrefix}-currency`}
          label={t("operations:demurrage.form.currency")}
          hint={t("operations:demurrage.form.currency_hint")}
          error={err("currency")}
        >
          <Input
            id={`${idPrefix}-currency`}
            maxLength={3}
            className="uppercase"
            {...register(p("currency"))}
          />
        </FormField>
        <FormField
          id={`${idPrefix}-discharge`}
          label={t("operations:demurrage.form.discharge_date") + req}
          hint={t("operations:demurrage.form.discharge_hint")}
          error={err("discharge_date")}
          className="sm:col-span-2"
        >
          <Input
            id={`${idPrefix}-discharge`}
            type="datetime-local"
            {...register(p("discharge_date"))}
          />
        </FormField>
      </div>

      <Separator />

      <section className="space-y-4">
        <div>
          <h4 className="text-sm font-semibold">
            {t("operations:demurrage.clock.port")}
          </h4>
          <p className="text-xs text-muted-foreground">
            {t("operations:demurrage.clock.port_short")}
          </p>
        </div>
        <FormField
          id={`${idPrefix}-port-free`}
          label={t("operations:demurrage.form.port_free_days") + req}
          error={err("port_free_days")}
          className="sm:max-w-xs"
        >
          <Input
            id={`${idPrefix}-port-free`}
            inputMode="numeric"
            {...register(p("port_free_days"))}
          />
        </FormField>
        <RateTiersField
          control={control}
          register={register}
          errors={errors}
          name={p("port_rate_tiers") as unknown as ArrayPath<T>}
          label={t("operations:demurrage.form.port_tiers")}
          currency={currency}
        />
        {showClockStops && (
          <FormField
            id={`${idPrefix}-gate-out`}
            label={t("operations:demurrage.form.gate_out_at")}
            hint={t("operations:demurrage.form.gate_out_hint")}
            error={err("gate_out_at")}
            className="sm:max-w-sm"
          >
            <Input
              id={`${idPrefix}-gate-out`}
              type="datetime-local"
              {...register(p("gate_out_at"))}
            />
          </FormField>
        )}
      </section>

      <Separator />

      <section className="space-y-4">
        <div>
          <h4 className="text-sm font-semibold">
            {t("operations:demurrage.clock.detention")}
          </h4>
          <p className="text-xs text-muted-foreground">
            {isReturning === false
              ? t("operations:demurrage.clock.detention_not_applicable")
              : t("operations:demurrage.clock.detention_short")}
          </p>
        </div>
        {isReturning !== false && (
          <>
            <FormField
              id={`${idPrefix}-det-free`}
              label={t("operations:demurrage.form.detention_free_days")}
              error={err("detention_free_days")}
              className="sm:max-w-xs"
            >
              <Input
                id={`${idPrefix}-det-free`}
                inputMode="numeric"
                {...register(p("detention_free_days"))}
              />
            </FormField>
            <RateTiersField
              control={control}
              register={register}
              errors={errors}
              name={p("detention_rate_tiers") as unknown as ArrayPath<T>}
              label={t("operations:demurrage.form.detention_tiers")}
              currency={currency}
            />
            {showClockStops && (
              <FormField
                id={`${idPrefix}-returned`}
                label={t("operations:demurrage.form.empty_returned_at")}
                hint={t("operations:demurrage.form.empty_returned_hint")}
                error={err("empty_returned_at")}
                className="sm:max-w-sm"
              >
                <Input
                  id={`${idPrefix}-returned`}
                  type="datetime-local"
                  {...register(p("empty_returned_at"))}
                />
              </FormField>
            )}
          </>
        )}
      </section>
    </div>
  );
}
