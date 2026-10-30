"use client";

import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import type { CustomsStatus } from "../../../server/types/operations.types";

const VARIANT: Record<
  CustomsStatus,
  "secondary" | "default" | "success" | "warning" | "destructive" | "outline"
> = {
  not_started: "outline",
  documents_submitted: "secondary",
  under_assessment: "secondary",
  duty_assessed: "warning",
  duty_paid: "default",
  inspection: "warning",
  released: "success",
  held: "destructive",
};

export function CustomsStatusBadge({ status }: { status: CustomsStatus }) {
  const { t } = useTranslation(["operations"]);
  return (
    <Badge variant={VARIANT[status] ?? "secondary"}>
      {t(`operations:customs.status.${status}`, { defaultValue: status })}
    </Badge>
  );
}
