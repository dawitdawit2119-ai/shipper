"use client";

import { useTranslation } from "react-i18next";
import { AlertTriangle, RefreshCw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { checkDetailLines, checkMessage, VERIFICATION_NS } from "./check-messages";
import { verificationIssues, type VerificationSummary } from "./types";

/**
 * Failed / warning checks as readable messages, with an optional "fix and re-upload" action.
 * Renders nothing when there is no verification data or no issue.
 */
export function VerificationIssues({
  verification,
  onFix,
  compact,
  className,
}: {
  verification?: VerificationSummary | null;
  onFix?: () => void;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useTranslation([VERIFICATION_NS]);
  const issues = verificationIssues(verification);
  if (issues.length === 0) return null;

  return (
    <div className={cn("space-y-1.5", className)}>
      <ul className={cn("space-y-1", compact ? "text-xs" : "text-sm")}>
        {issues.map((check) => {
          const isFail = check.status === "fail";
          const Icon = isFail ? XCircle : AlertTriangle;
          const details = checkDetailLines(t, check);
          return (
            <li key={`${check.code}-${check.status}`} className="flex items-start gap-1.5">
              <Icon
                className={cn(
                  "mt-0.5 shrink-0",
                  compact ? "h-3.5 w-3.5" : "h-4 w-4",
                  isFail ? "text-destructive" : "text-amber-600",
                )}
              />
              <span className="min-w-0 break-words">
                <span className={isFail ? "text-destructive" : "text-amber-800 dark:text-amber-200"}>
                  {checkMessage(t, check)}
                </span>
                {details.map((line) => (
                  <span key={line} className="block text-muted-foreground break-all">
                    {line}
                  </span>
                ))}
              </span>
            </li>
          );
        })}
      </ul>
      {onFix && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className={cn(compact ? "h-7 px-2 text-xs" : "h-9")}
          onClick={onFix}
        >
          <RefreshCw className={cn("mr-1.5", compact ? "h-3 w-3" : "h-4 w-4")} />
          {t(`${VERIFICATION_NS}:verification.fix_and_reupload`)}
        </Button>
      )}
    </div>
  );
}
