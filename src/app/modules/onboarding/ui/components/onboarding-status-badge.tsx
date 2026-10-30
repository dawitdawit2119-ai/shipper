"use client";

import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import type {
  OnboardingStatus,
  RequiredDocumentStateValue,
} from "../../server/types/onboarding.types";

type Variant = "default" | "secondary" | "destructive" | "outline" | "success" | "warning";

const STATUS_VARIANT: Record<OnboardingStatus, Variant> = {
  email_unverified: "warning",
  documents_required: "warning",
  submitted: "secondary",
  changes_requested: "warning",
  rejected: "destructive",
  approved: "success",
};

const DOC_VARIANT: Record<RequiredDocumentStateValue, Variant> = {
  missing: "outline",
  pending: "secondary",
  approved: "success",
  rejected: "destructive",
  expired: "destructive",
};

export function OnboardingStatusBadge({ status }: { status: OnboardingStatus }) {
  const { t } = useTranslation("onboarding");
  return (
    <Badge variant={STATUS_VARIANT[status] ?? "outline"}>
      {t(`status.${status}.label`)}
    </Badge>
  );
}

export function DocumentStateBadge({ state }: { state: RequiredDocumentStateValue }) {
  const { t } = useTranslation("onboarding");
  return (
    <Badge variant={DOC_VARIANT[state] ?? "outline"}>{t(`document_state.${state}`)}</Badge>
  );
}
