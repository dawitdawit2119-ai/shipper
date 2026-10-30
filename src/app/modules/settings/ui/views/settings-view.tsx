"use client";

import { useTranslation } from "react-i18next";
import { Info } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ErrorState } from "@/app/modules/dashboard/ui/components/state-blocks";
import { useContactPreferences } from "../../server/hooks/use-notification-settings";
import type { PreferenceScope } from "../../server/types/settings.types";
import { ContactPreferencesForm, preferenceKey } from "../components/contact-preferences-form";
import { TelegramLinkCard } from "../components/telegram-link-card";

function PreferencesSection({ scope }: { scope: PreferenceScope }) {
  const { t } = useTranslation("settings");
  const { data, isLoading, isError, error, refetch } = useContactPreferences(scope);

  return (
    <div className="space-y-4">
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">
            {scope === "me" ? t("sections.me_title") : t("sections.org_title")}
          </CardTitle>
          <CardDescription>
            {scope === "me" ? t("sections.me_subtitle") : t("sections.org_subtitle")}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : isError || !data ? (
            <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
          ) : (
            <ContactPreferencesForm key={preferenceKey(data)} scope={scope} preference={data} />
          )}
        </CardContent>
      </Card>
      {scope === "me" && data && <TelegramLinkCard preference={data} />}
    </div>
  );
}

export function SettingsView() {
  const { t } = useTranslation("settings");
  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("title")}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{t("subtitle")}</p>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <span>{t("sms_verified_only")}</span>
      </div>

      <Tabs defaultValue="me">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="me" className="flex-1 sm:flex-none">
            {t("tabs.me")}
          </TabsTrigger>
          <TabsTrigger value="organization" className="flex-1 sm:flex-none">
            {t("tabs.organization")}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="me" className="mt-4">
          <PreferencesSection scope="me" />
        </TabsContent>
        <TabsContent value="organization" className="mt-4">
          <PreferencesSection scope="organization" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
