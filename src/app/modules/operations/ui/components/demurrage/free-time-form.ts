import { z } from "zod";
import type {
  ContainerFreeTime,
  FreeTimeFields,
  RateTier,
} from "../../../server/types/operations.types";
import { isoToLocalInput, localInputToIso } from "../../../lib/format";

/**
 * Form state is kept as strings (inputs) and converted on submit.
 * Rate tiers only expose `to_day` + `daily_rate`: `from_day` is derived
 * (1, then previous to_day + 1), so tiers are always contiguous from day 1,
 * which is what the backend validator requires.
 */

export type TierInput = { to_day: string; daily_rate: string };

export type FreeTimeFormValues = {
  shipping_line: string;
  discharge_date: string;
  port_free_days: string;
  detention_free_days: string;
  currency: string;
  port_rate_tiers: TierInput[];
  detention_rate_tiers: TierInput[];
  gate_out_at: string;
  empty_returned_at: string;
};

export type OverrideInput = {
  container_id: number;
  enabled: boolean;
  shipping_line: string;
  discharge_date: string;
  port_free_days: string;
  detention_free_days: string;
  gate_out_at: string;
  empty_returned_at: string;
};

export type BulkFreeTimeFormValues = {
  defaults: FreeTimeFormValues;
  overrides: OverrideInput[];
};

export const DEFAULT_CURRENCY = "USD";

export type Messages = {
  required: string;
  wholeNumber: string;
  maxDays: string;
  amount: string;
  currency: string;
  toDayRequired: string;
  toDayOrder: string;
  dateOrderGateOut: string;
  dateOrderReturn: string;
};

const isInt = (s: string) => /^\d+$/.test(s.trim());
const isAmount = (s: string) => /^\d+(\.\d{1,2})?$/.test(s.trim());

export function tierFromDays(tiers: { to_day: string }[]): number[] {
  const out: number[] = [];
  let next = 1;
  for (const tier of tiers) {
    out.push(next);
    const to = isInt(tier.to_day) ? Number(tier.to_day) : NaN;
    next = Number.isFinite(to) ? to + 1 : next + 1;
  }
  return out;
}

function checkDays(
  value: string,
  ctx: z.RefinementCtx,
  path: (string | number)[],
  m: Messages,
  required: boolean,
) {
  const v = value.trim();
  if (!v) {
    if (required) ctx.addIssue({ code: "custom", message: m.required, path });
    return;
  }
  if (!isInt(v)) {
    ctx.addIssue({ code: "custom", message: m.wholeNumber, path });
  } else if (Number(v) > 365) {
    ctx.addIssue({ code: "custom", message: m.maxDays, path });
  }
}

function checkTiers(
  tiers: TierInput[],
  ctx: z.RefinementCtx,
  path: (string | number)[],
  m: Messages,
) {
  const froms = tierFromDays(tiers);
  tiers.forEach((tier, i) => {
    const last = i === tiers.length - 1;
    const to = tier.to_day.trim();
    if (!to) {
      if (!last) {
        ctx.addIssue({ code: "custom", message: m.toDayRequired, path: [...path, i, "to_day"] });
      }
    } else if (!isInt(to)) {
      ctx.addIssue({ code: "custom", message: m.wholeNumber, path: [...path, i, "to_day"] });
    } else if (Number(to) < froms[i]) {
      ctx.addIssue({ code: "custom", message: m.toDayOrder, path: [...path, i, "to_day"] });
    }
    if (!isAmount(tier.daily_rate)) {
      ctx.addIssue({ code: "custom", message: m.amount, path: [...path, i, "daily_rate"] });
    }
  });
}

function checkDates(
  v: { discharge_date: string; gate_out_at: string; empty_returned_at: string },
  ctx: z.RefinementCtx,
  path: (string | number)[],
  m: Messages,
) {
  const d = v.discharge_date ? new Date(v.discharge_date).getTime() : NaN;
  const g = v.gate_out_at ? new Date(v.gate_out_at).getTime() : NaN;
  const e = v.empty_returned_at ? new Date(v.empty_returned_at).getTime() : NaN;
  if (!Number.isNaN(d) && !Number.isNaN(g) && g < d) {
    ctx.addIssue({ code: "custom", message: m.dateOrderGateOut, path: [...path, "gate_out_at"] });
  }
  if (!Number.isNaN(g) && !Number.isNaN(e) && e < g) {
    ctx.addIssue({ code: "custom", message: m.dateOrderReturn, path: [...path, "empty_returned_at"] });
  }
}

const tierShape = z.object({ to_day: z.string(), daily_rate: z.string() });

const freeTimeShape = z.object({
  shipping_line: z.string().max(100),
  discharge_date: z.string(),
  port_free_days: z.string(),
  detention_free_days: z.string(),
  currency: z.string(),
  port_rate_tiers: z.array(tierShape),
  detention_rate_tiers: z.array(tierShape),
  gate_out_at: z.string(),
  empty_returned_at: z.string(),
});

function refineFreeTime(
  v: FreeTimeFormValues,
  ctx: z.RefinementCtx,
  path: (string | number)[],
  m: Messages,
  requireCore: boolean,
) {
  if (requireCore && !v.discharge_date) {
    ctx.addIssue({ code: "custom", message: m.required, path: [...path, "discharge_date"] });
  }
  checkDays(v.port_free_days, ctx, [...path, "port_free_days"], m, requireCore);
  checkDays(v.detention_free_days, ctx, [...path, "detention_free_days"], m, false);
  if (v.currency && !/^[A-Za-z]{3}$/.test(v.currency.trim())) {
    ctx.addIssue({ code: "custom", message: m.currency, path: [...path, "currency"] });
  }
  checkTiers(v.port_rate_tiers, ctx, [...path, "port_rate_tiers"], m);
  checkTiers(v.detention_rate_tiers, ctx, [...path, "detention_rate_tiers"], m);
  checkDates(v, ctx, path, m);
}

/** Single container (PATCH). `requireCore` when the container has no record yet. */
export function buildFreeTimeSchema(m: Messages, requireCore: boolean) {
  return freeTimeShape.superRefine((v, ctx) => refineFreeTime(v, ctx, [], m, requireCore));
}

/** Ship bulk form (PUT). Defaults always carry the core fields. */
export function buildBulkSchema(m: Messages) {
  return z
    .object({
      defaults: freeTimeShape,
      overrides: z.array(
        z.object({
          container_id: z.number(),
          enabled: z.boolean(),
          shipping_line: z.string().max(100),
          discharge_date: z.string(),
          port_free_days: z.string(),
          detention_free_days: z.string(),
          gate_out_at: z.string(),
          empty_returned_at: z.string(),
        }),
      ),
    })
    .superRefine((v, ctx) => {
      refineFreeTime(v.defaults, ctx, ["defaults"], m, true);
      v.overrides.forEach((o, i) => {
        if (!o.enabled) return;
        const p = ["overrides", i];
        checkDays(o.port_free_days, ctx, [...p, "port_free_days"], m, false);
        checkDays(o.detention_free_days, ctx, [...p, "detention_free_days"], m, false);
        checkDates(
          {
            discharge_date: o.discharge_date || v.defaults.discharge_date,
            gate_out_at: o.gate_out_at,
            empty_returned_at: o.empty_returned_at,
          },
          ctx,
          p,
          m,
        );
      });
    });
}

/* ------------------------------------------------------------ conversions */

export function tiersToInput(tiers: RateTier[] | null | undefined): TierInput[] {
  return [...(tiers ?? [])]
    .sort((a, b) => a.from_day - b.from_day)
    .map((t) => ({
      to_day: t.to_day === null || t.to_day === undefined ? "" : String(t.to_day),
      daily_rate: String(t.daily_rate ?? ""),
    }));
}

export function inputToTiers(tiers: TierInput[]): RateTier[] {
  const froms = tierFromDays(tiers);
  return tiers.map((t, i) => ({
    from_day: froms[i],
    to_day: t.to_day.trim() ? Number(t.to_day) : null,
    daily_rate: t.daily_rate.trim(),
  }));
}

export function emptyFreeTimeValues(): FreeTimeFormValues {
  return {
    shipping_line: "",
    discharge_date: "",
    port_free_days: "",
    detention_free_days: "",
    currency: DEFAULT_CURRENCY,
    port_rate_tiers: [],
    detention_rate_tiers: [],
    gate_out_at: "",
    empty_returned_at: "",
  };
}

export function recordToValues(ft: ContainerFreeTime | null | undefined): FreeTimeFormValues {
  if (!ft) return emptyFreeTimeValues();
  return {
    shipping_line: ft.shipping_line ?? "",
    discharge_date: isoToLocalInput(ft.discharge_date),
    port_free_days: String(ft.port_free_days ?? ""),
    detention_free_days: String(ft.detention_free_days ?? ""),
    currency: ft.currency || DEFAULT_CURRENCY,
    port_rate_tiers: tiersToInput(ft.port_rate_tiers),
    detention_rate_tiers: tiersToInput(ft.detention_rate_tiers),
    gate_out_at: isoToLocalInput(ft.gate_out_at),
    empty_returned_at: isoToLocalInput(ft.empty_returned_at),
  };
}

const intOrNull = (s: string) => (s.trim() ? Number(s) : null);

/** PATCH body: every field sent; empty gate-out / return / line explicitly clear. */
export function valuesToPatch(v: FreeTimeFormValues): FreeTimeFields {
  return {
    shipping_line: v.shipping_line.trim() || null,
    discharge_date: localInputToIso(v.discharge_date),
    port_free_days: intOrNull(v.port_free_days),
    detention_free_days: intOrNull(v.detention_free_days),
    currency: v.currency.trim().toUpperCase() || DEFAULT_CURRENCY,
    port_rate_tiers: inputToTiers(v.port_rate_tiers),
    detention_rate_tiers: inputToTiers(v.detention_rate_tiers),
    gate_out_at: localInputToIso(v.gate_out_at),
    empty_returned_at: localInputToIso(v.empty_returned_at),
  };
}

/** Bulk PUT body: only provided fields (the backend ignores nulls on PUT). */
export function valuesToBulk(v: BulkFreeTimeFormValues) {
  const d = v.defaults;
  const defaults: FreeTimeFields = {
    discharge_date: localInputToIso(d.discharge_date),
    port_free_days: intOrNull(d.port_free_days),
    currency: d.currency.trim().toUpperCase() || DEFAULT_CURRENCY,
    port_rate_tiers: inputToTiers(d.port_rate_tiers),
    detention_rate_tiers: inputToTiers(d.detention_rate_tiers),
  };
  if (d.shipping_line.trim()) defaults.shipping_line = d.shipping_line.trim();
  if (d.detention_free_days.trim()) defaults.detention_free_days = Number(d.detention_free_days);

  const items = v.overrides
    .filter((o) => o.enabled)
    .map((o) => {
      const item: FreeTimeFields & { container_id: number } = { container_id: o.container_id };
      if (o.shipping_line.trim()) item.shipping_line = o.shipping_line.trim();
      if (o.discharge_date) item.discharge_date = localInputToIso(o.discharge_date);
      if (o.port_free_days.trim()) item.port_free_days = Number(o.port_free_days);
      if (o.detention_free_days.trim()) item.detention_free_days = Number(o.detention_free_days);
      if (o.gate_out_at) item.gate_out_at = localInputToIso(o.gate_out_at);
      if (o.empty_returned_at) item.empty_returned_at = localInputToIso(o.empty_returned_at);
      return item;
    });

  return { defaults, items };
}
