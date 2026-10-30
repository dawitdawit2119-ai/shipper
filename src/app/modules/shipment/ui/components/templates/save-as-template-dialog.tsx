"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { BookmarkPlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useSaveShipAsTemplate } from "@/app/modules/shipment/server/hooks/use-ship-templates";

export function SaveAsTemplateButton({
  shipId,
  defaultName,
  size = "sm",
  className,
}: {
  shipId: number;
  defaultName?: string;
  size?: "sm" | "default";
  className?: string;
}) {
  const { t } = useTranslation(["shipment", "common"]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(defaultName ?? "");
  const [notes, setNotes] = useState("");
  const [includeContainers, setIncludeContainers] = useState(true);
  const [includeDetails, setIncludeDetails] = useState(false);
  const save = useSaveShipAsTemplate();

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={size}
        className={className}
        onClick={() => {
          setName(defaultName ?? "");
          setOpen(true);
        }}
      >
        <BookmarkPlus className="h-4 w-4 mr-1.5" />
        {t("shipment:templates.save_as_template")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("shipment:templates.save_as_template")}</DialogTitle>
            <DialogDescription>{t("shipment:templates.save_description")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="tpl-name">{t("shipment:templates.name")}</Label>
              <Input
                id="tpl-name"
                value={name}
                maxLength={255}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("shipment:templates.name_placeholder")}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="tpl-notes">{t("shipment:templates.notes")}</Label>
              <Input
                id="tpl-notes"
                value={notes}
                maxLength={1000}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={includeContainers}
                onCheckedChange={(v) => setIncludeContainers(v === true)}
              />
              {t("shipment:templates.include_containers")}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={includeDetails}
                onCheckedChange={(v) => setIncludeDetails(v === true)}
              />
              {t("shipment:templates.include_shipment_details")}
            </label>
            <p className="text-xs text-muted-foreground">{t("shipment:templates.bl_not_copied")}</p>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="ghost" asChild>
              <Link href="/dashboard/shipments/templates">{t("shipment:templates.view_all")}</Link>
            </Button>
            <Button
              type="button"
              disabled={!name.trim() || save.isPending}
              onClick={() =>
                save.mutate(
                  {
                    shipId,
                    payload: {
                      name: name.trim(),
                      notes: notes.trim() || null,
                      include_containers: includeContainers,
                      include_shipment_details: includeDetails,
                    },
                  },
                  { onSuccess: () => setOpen(false) },
                )
              }
            >
              {save.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              {t("common:buttons.save", { defaultValue: "Save" })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
