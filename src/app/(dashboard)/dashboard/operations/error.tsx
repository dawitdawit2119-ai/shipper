"use client";

import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function OperationsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useTranslation(["operations"]);
  useEffect(() => {
    console.error("Operations page error:", error);
  }, [error]);

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-destructive" />
          <CardTitle>{t("operations:common.page_error_title")}</CardTitle>
        </div>
        <CardDescription>{t("operations:common.page_error_description")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground break-words">{error.message}</p>
        <Button onClick={reset}>{t("operations:common.retry")}</Button>
      </CardContent>
    </Card>
  );
}
