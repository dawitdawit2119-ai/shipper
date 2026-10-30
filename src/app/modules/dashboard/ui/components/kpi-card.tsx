"use client";

import type { ComponentType, ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { SectionUnavailable } from "./state-blocks";

type Tone = "default" | "good" | "warn" | "bad";

const toneClasses: Record<Tone, { icon: string; bg: string }> = {
  default: { icon: "text-green-800 dark:text-green-300", bg: "bg-green-100 dark:bg-green-900/50" },
  good: { icon: "text-emerald-700 dark:text-emerald-300", bg: "bg-emerald-100 dark:bg-emerald-900/50" },
  warn: { icon: "text-amber-700 dark:text-amber-300", bg: "bg-amber-100 dark:bg-amber-900/40" },
  bad: { icon: "text-red-700 dark:text-red-300", bg: "bg-red-100 dark:bg-red-900/40" },
};

export function KpiCard({
  title,
  value,
  hint,
  icon: Icon,
  tone = "default",
  unavailable,
  children,
  className,
}: {
  title: string;
  value?: ReactNode;
  hint?: ReactNode;
  icon: ComponentType<{ className?: string }>;
  tone?: Tone;
  unavailable?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  const tc = toneClasses[tone];
  return (
    <Card className={cn("overflow-hidden border-border/60 gap-0 py-0", className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 p-3 pb-1">
        <CardTitle className="text-xs font-medium text-muted-foreground leading-tight">{title}</CardTitle>
        <div className={cn("p-1.5 rounded-md shrink-0", tc.bg)}>
          <Icon className={cn("h-3.5 w-3.5", tc.icon)} />
        </div>
      </CardHeader>
      <CardContent className="p-3 pt-0">
        {unavailable ? (
          <SectionUnavailable className="mt-1 py-2" />
        ) : (
          <>
            <div className="text-lg font-bold tracking-tight tabular-nums break-words">{value}</div>
            {hint && <div className="text-[11px] text-muted-foreground mt-0.5 leading-tight">{hint}</div>}
            {children}
          </>
        )}
      </CardContent>
    </Card>
  );
}
