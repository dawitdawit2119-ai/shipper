"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Copy,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useDeleteShipTemplate,
  useShipTemplates,
} from "@/app/modules/shipment/server/hooks/use-ship-templates";
import type { ShipTemplate } from "@/app/modules/shipment/server/types/ship-template.types";
import { formatLocationLabel } from "@/app/modules/shipment/server/api/http";
import { formatDateShort } from "@/lib/format";
import { TemplateFormDialog } from "../components/templates/template-form-dialog";
import { CreateShipFromTemplateDialog } from "../components/templates/create-ship-from-template-dialog";

const PER_PAGE = 20;

function specSummary(template: ShipTemplate): string {
  const counts = new Map<string, number>();
  template.container_specs.forEach((s) => {
    const key = s.container_size === "forty_feet" ? "40ft" : "20ft";
    counts.set(key, (counts.get(key) ?? 0) + Number(s.quantity ?? 1));
  });
  return Array.from(counts.entries())
    .map(([size, n]) => `${n} × ${size}`)
    .join(", ");
}

export function ShipTemplatesView() {
  const { t } = useTranslation(["shipment", "common"]);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useShipTemplates({
    page,
    per_page: PER_PAGE,
    name: search.trim() || undefined,
  });
  const del = useDeleteShipTemplate();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ShipTemplate | null>(null);
  const [using, setUsing] = useState<ShipTemplate | null>(null);
  const [deleting, setDeleting] = useState<ShipTemplate | null>(null);

  const templates = data?.items ?? [];
  const pages = data?.pages ?? 1;

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/dashboard/shipments" aria-label={t("shipment:title")}>
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {t("shipment:templates.title")}
            </h1>
            <p className="text-sm text-muted-foreground">{t("shipment:templates.subtitle")}</p>
          </div>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-2" />
          {t("shipment:templates.new_template")}
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder={t("shipment:templates.search_placeholder")}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-destructive">
            {t("shipment:templates.load_failed")} {error.message}
          </CardContent>
        </Card>
      ) : templates.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <Copy className="mb-3 h-10 w-10 text-muted-foreground/50" />
            <p className="font-medium">{t("shipment:templates.empty")}</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {t("shipment:templates.empty_hint")}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((tpl) => (
            <Card key={tpl.id} className="flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="truncate text-base" title={tpl.name}>
                      {tpl.name}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5" />
                      {formatLocationLabel(tpl.origin)} → {formatLocationLabel(tpl.destination)}
                    </CardDescription>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon" variant="ghost" aria-label={t("shipment:templates.actions")}>
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => {
                          setEditing(tpl);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="mr-2 h-4 w-4" />
                        {t("common:buttons.edit", { defaultValue: "Edit" })}
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onClick={() => setDeleting(tpl)}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        {t("common:buttons.delete")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-3">
                <div className="space-y-1 text-sm">
                  <p>
                    {tpl.container_specs.length > 0
                      ? specSummary(tpl)
                      : t("shipment:templates.no_containers")}
                  </p>
                  {tpl.notes && <p className="text-xs text-muted-foreground line-clamp-2">{tpl.notes}</p>}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Badge variant="secondary">
                      {t("shipment:templates.used", { count: tpl.use_count })}
                    </Badge>
                    {tpl.last_used_at && (
                      <Badge variant="outline">
                        {t("shipment:templates.last_used", { date: formatDateShort(tpl.last_used_at) })}
                      </Badge>
                    )}
                    {tpl.default_clearing_agent_id && (
                      <Badge variant="outline">{t("shipment:templates.has_agent")}</Badge>
                    )}
                    {tpl.default_insurance_product_id && (
                      <Badge variant="outline">{t("shipment:templates.has_insurance")}</Badge>
                    )}
                  </div>
                </div>
                <Button className="w-full" onClick={() => setUsing(tpl)}>
                  {t("shipment:templates.create_ship")}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            {t("common:buttons.previous", { defaultValue: "Previous" })}
          </Button>
          <span className="text-sm text-muted-foreground">
            {page} / {pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages}
            onClick={() => setPage((p) => p + 1)}
          >
            {t("common:buttons.next", { defaultValue: "Next" })}
          </Button>
        </div>
      )}

      <TemplateFormDialog open={formOpen} onOpenChange={setFormOpen} template={editing} />

      {using && (
        <CreateShipFromTemplateDialog
          template={using}
          open={!!using}
          onOpenChange={(o) => !o && setUsing(null)}
        />
      )}

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("shipment:templates.delete_title")}</DialogTitle>
            <DialogDescription>
              {t("shipment:templates.delete_confirm", { name: deleting?.name ?? "" })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleting(null)}>
              {t("common:buttons.cancel")}
            </Button>
            <Button
              variant="destructive"
              disabled={del.isPending}
              onClick={() =>
                deleting && del.mutate(deleting.id, { onSuccess: () => setDeleting(null) })
              }
            >
              {del.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              {t("common:buttons.delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
