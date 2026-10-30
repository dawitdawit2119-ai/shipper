"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { MessageSquareHeart, PartyPopper, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState, ErrorState, ListSkeleton } from "@/app/modules/dashboard/ui/components/state-blocks";
import { shipmentHref } from "@/app/modules/dashboard/ui/lib/display";
import { useContactPreferences } from "@/app/modules/settings/server/hooks/use-notification-settings";
import {
  usePendingRatings,
  useRatingsGiven,
  useRatingsReceived,
} from "../../server/hooks/use-ratings";
import type { Paginated } from "@/app/modules/dashboard/server/api/api-fetch";
import type { Rating } from "../../server/types/ratings.types";
import { RateTransporterButton } from "../components/rate-transporter-button";
import { RatingItem } from "../components/rating-item";
import { OrganizationRatingSummaryCard } from "../components/organization-rating-summary";

function RatingList({
  query,
  direction,
  page,
  onPage,
}: {
  query: {
    data?: Paginated<Rating>;
    isLoading: boolean;
    isError: boolean;
    error: unknown;
    refetch: () => unknown;
  };
  direction: "given" | "received";
  page: number;
  onPage: (p: number) => void;
}) {
  const { t } = useTranslation(["dashboard", "common"]);
  if (query.isLoading) return <ListSkeleton />;
  if (query.isError)
    return (
      <ErrorState
        message={query.error instanceof Error ? query.error.message : undefined}
        onRetry={() => query.refetch()}
      />
    );
  const items = query.data?.items ?? [];
  if (items.length === 0) {
    return (
      <EmptyState
        title={direction === "given" ? t("dashboard:ratings.given_empty") : t("dashboard:ratings.received_empty")}
        icon={<MessageSquareHeart className="h-10 w-10" />}
      />
    );
  }
  const pages = query.data?.pages ?? 1;
  return (
    <>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {items.map((r) => (
          <RatingItem key={r.id} rating={r} direction={direction} />
        ))}
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            {t("common:buttons.previous")}
          </Button>
          <span className="text-xs text-muted-foreground tabular-nums">
            {page} / {pages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
            {t("common:buttons.next")}
          </Button>
        </div>
      )}
    </>
  );
}

export function RatingsView() {
  const { t } = useTranslation(["dashboard", "common"]);
  const [tab, setTab] = useState("pending");
  const [givenPage, setGivenPage] = useState(1);
  const [receivedPage, setReceivedPage] = useState(1);
  const pending = usePendingRatings();
  const given = useRatingsGiven(givenPage, tab === "given");
  const received = useRatingsReceived(receivedPage, tab === "received");
  // GET /notifications/preferences/organization returns owner_id = my organization id
  const orgPref = useContactPreferences("organization");
  const myOrgId = orgPref.data?.owner_id;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("dashboard:ratings.title")}</h1>
        <p className="text-muted-foreground mt-1 text-sm">{t("dashboard:ratings.subtitle")}</p>
      </div>

      {myOrgId ? (
        <OrganizationRatingSummaryCard organizationId={myOrgId} title={t("dashboard:ratings.my_summary")} />
      ) : null}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="pending" className="flex-1 sm:flex-none">
            {t("dashboard:ratings.tab_pending")}
            {pending.data && pending.data.length > 0 ? ` (${pending.data.length})` : ""}
          </TabsTrigger>
          <TabsTrigger value="given" className="flex-1 sm:flex-none">
            {t("dashboard:ratings.tab_given")}
          </TabsTrigger>
          <TabsTrigger value="received" className="flex-1 sm:flex-none">
            {t("dashboard:ratings.tab_received")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="mt-4 space-y-2">
          {pending.isLoading ? (
            <ListSkeleton />
          ) : pending.isError ? (
            <ErrorState
              message={pending.error instanceof Error ? pending.error.message : undefined}
              onRetry={() => pending.refetch()}
            />
          ) : !pending.data || pending.data.length === 0 ? (
            <EmptyState
              title={t("dashboard:ratings.pending_empty")}
              description={t("dashboard:ratings.pending_empty_hint")}
              icon={<PartyPopper className="h-10 w-10" />}
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {pending.data.map((p) => (
                <li
                  key={p.ship_item_id}
                  className="flex flex-col gap-2 rounded-xl border border-border/60 bg-background p-3 shadow-sm sm:flex-row sm:items-center"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {p.ratee_name ?? t("dashboard:ratings.transporter_n", { id: p.ratee_organization_id })}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      <Link href={shipmentHref(p.ship_id)} className="text-primary hover:underline">
                        {p.tracking_number}
                      </Link>{" "}
                      · {t("dashboard:ratings.item_n", { id: p.ship_item_id })}
                    </p>
                  </div>
                  <RateTransporterButton
                    shipItemId={p.ship_item_id}
                    transporterName={p.ratee_name}
                    transporterOrganizationId={p.ratee_organization_id}
                    trackingNumber={p.tracking_number}
                    variant="default"
                    className="w-full sm:w-auto"
                  />
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        <TabsContent value="given" className="mt-4 space-y-3">
          <RatingList query={given} direction="given" page={givenPage} onPage={setGivenPage} />
        </TabsContent>

        <TabsContent value="received" className="mt-4 space-y-3">
          <RatingList query={received} direction="received" page={receivedPage} onPage={setReceivedPage} />
        </TabsContent>
      </Tabs>

      {!myOrgId && !orgPref.isLoading && (
        <p className="text-[11px] text-muted-foreground flex items-center gap-1">
          <Star className="h-3 w-3" /> {t("dashboard:ratings.summary_unavailable")}
        </p>
      )}
    </div>
  );
}
