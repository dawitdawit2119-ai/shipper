"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Briefcase, Loader2, Mail, Phone, UserMinus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAssignClearingAgent,
  useClearingAgents,
  useShipClearingAgent,
  useUnassignClearingAgent,
} from "@/app/modules/shipment/server/hooks/use-clearing-agent";

export function ClearingAgentCard({
  shipId,
  editable = true,
  bare,
}: {
  shipId: number;
  /** Shipper can (re)assign while the shipment is not completed */
  editable?: boolean;
  bare?: boolean;
}) {
  const { t } = useTranslation(["shipment", "common"]);
  const { data: link, isLoading } = useShipClearingAgent(shipId);
  const [changing, setChanging] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string>("");
  const showPicker = editable && (changing || (!isLoading && !link));
  const { data: agents, isLoading: agentsLoading } = useClearingAgents(search.trim(), showPicker);
  const assign = useAssignClearingAgent();
  const unassign = useUnassignClearingAgent();

  const agent = link?.clearing_agent;

  const body = (
    <div className="space-y-3">
      {isLoading ? (
        <Skeleton className="h-12 w-full" />
      ) : link && !changing ? (
        <div className="rounded-md border p-3 space-y-1">
          <p className="text-sm font-semibold">
            {agent?.name || t("shipment:clearing_agent.agent_n", { id: link.clearing_agent_id })}
          </p>
          {agent?.phone && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Phone className="h-3 w-3" />
              {agent.phone}
            </p>
          )}
          {agent?.email && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Mail className="h-3 w-3" />
              {agent.email}
            </p>
          )}
          {editable && (
            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="button" size="sm" variant="outline" onClick={() => setChanging(true)}>
                {t("shipment:clearing_agent.change")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="text-destructive hover:text-destructive"
                disabled={unassign.isPending}
                onClick={() => unassign.mutate(shipId)}
              >
                {unassign.isPending ? (
                  <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                ) : (
                  <UserMinus className="h-4 w-4 mr-1.5" />
                )}
                {t("shipment:clearing_agent.unassign")}
              </Button>
            </div>
          )}
        </div>
      ) : !editable ? (
        <p className="text-sm text-muted-foreground">{t("shipment:clearing_agent.none")}</p>
      ) : null}

      {showPicker && (
        <div className="space-y-2">
          <Input
            className="h-9"
            placeholder={t("shipment:clearing_agent.search_placeholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select value={selected} onValueChange={setSelected}>
            <SelectTrigger className="h-9 w-full">
              <SelectValue
                placeholder={
                  agentsLoading
                    ? t("common:loading", { defaultValue: "…" })
                    : t("shipment:clearing_agent.select")
                }
              />
            </SelectTrigger>
            <SelectContent>
              {(agents?.items ?? []).map((a) => (
                <SelectItem key={a.id} value={String(a.id)}>
                  {a.name || `#${a.id}`}
                  {a.phone ? ` · ${a.phone}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!agentsLoading && (agents?.items ?? []).length === 0 && (
            <p className="text-xs text-muted-foreground">{t("shipment:clearing_agent.no_agents")}</p>
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              disabled={!selected || assign.isPending}
              onClick={() =>
                assign.mutate(
                  { shipId, agentId: Number(selected) },
                  {
                    onSuccess: () => {
                      setChanging(false);
                      setSelected("");
                    },
                  },
                )
              }
            >
              {assign.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              {t("shipment:clearing_agent.assign")}
            </Button>
            {changing && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setChanging(false)}>
                {t("common:buttons.cancel")}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (bare) return body;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Briefcase className="h-4 w-4 text-primary" />
          {t("shipment:clearing_agent.title")}
        </CardTitle>
        <CardDescription>{t("shipment:clearing_agent.description")}</CardDescription>
      </CardHeader>
      <CardContent>{body}</CardContent>
    </Card>
  );
}
