"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Copy, Loader2, Plus, Share2, Trash2 } from "lucide-react";
import { toast } from "sonner";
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
import { useShareTracking } from "@/app/modules/shipment/server/hooks/use-ship-tracking-progress";
import { publicTrackingUrl } from "@/app/modules/shipment/server/api/tracking.api";
import { errorCode, errorStatus } from "@/app/modules/shipment/server/api/http";
import { isTrackableShipStatus } from "@/app/modules/shipment/server/types/ship-status";

const MAX_PHONES = 5;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const el = document.createElement("textarea");
      el.value = text;
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand("copy");
      el.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function CopyTrackingLinkButton({
  trackingNumber,
  size = "sm",
  variant = "outline",
  className,
}: {
  trackingNumber?: string;
  size?: "sm" | "default" | "icon";
  variant?: "outline" | "ghost" | "default";
  className?: string;
}) {
  const { t } = useTranslation(["shipment"]);
  if (!trackingNumber) return null;
  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      className={className}
      onClick={async () => {
        const ok = await copyText(publicTrackingUrl(trackingNumber));
        if (ok) toast.success(t("shipment:share.copied"));
        else toast.error(t("shipment:share.copy_failed"));
      }}
    >
      <Copy className="h-4 w-4 mr-1.5" />
      {t("shipment:share.copy_link")}
    </Button>
  );
}

export function ShareTrackingButton({
  shipId,
  trackingNumber,
  shipStatus,
  size = "sm",
  className,
}: {
  shipId: number;
  trackingNumber?: string;
  shipStatus?: string | null;
  size?: "sm" | "default";
  className?: string;
}) {
  const { t } = useTranslation(["shipment", "common"]);
  const [open, setOpen] = useState(false);
  const [phones, setPhones] = useState<string[]>([""]);
  const [includeOrg, setIncludeOrg] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const share = useShareTracking();

  if (!isTrackableShipStatus(shipStatus)) return null;

  const cleaned = phones.map((p) => p.trim()).filter(Boolean);
  const link = trackingNumber ? publicTrackingUrl(trackingNumber) : "";

  const submit = () => {
    share.mutate(
      {
        shipId,
        payload: {
          phones: cleaned,
          // Backend default: send to my organization only when no phones are given
          include_my_organization: cleaned.length === 0 ? true : includeOrg,
        },
      },
      {
        onSuccess: (res) => {
          setRemaining(res.remaining_today);
          toast.success(
            t("shipment:share.sent", { count: res.recipients, remaining: res.remaining_today }),
          );
          setOpen(false);
          setPhones([""]);
        },
        onError: (err: Error) => {
          if (errorStatus(err) === 429 || errorCode(err) === "TRACKING_SHARE_RATE_LIMITED") {
            setRemaining(0);
            toast.error(t("shipment:share.rate_limited"));
          } else if (errorCode(err) === "SHIP_NOT_TRACKABLE") {
            toast.error(t("shipment:share.not_trackable"));
          } else {
            toast.error(err.message || t("shipment:share.failed"));
          }
        },
      },
    );
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size={size}
        className={className}
        onClick={() => setOpen(true)}
      >
        <Share2 className="h-4 w-4 mr-1.5" />
        {t("shipment:share.button")}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("shipment:share.title")}</DialogTitle>
            <DialogDescription>
              {t("shipment:share.description", { max: MAX_PHONES })}
            </DialogDescription>
          </DialogHeader>

          {link && (
            <div className="flex items-center gap-2">
              <Input readOnly value={link} className="h-9 font-mono text-xs" />
              <CopyTrackingLinkButton trackingNumber={trackingNumber} />
            </div>
          )}

          <div className="space-y-2">
            <Label>{t("shipment:share.phones")}</Label>
            {phones.map((phone, idx) => (
              <div key={idx} className="flex gap-2">
                <Input
                  type="tel"
                  inputMode="tel"
                  placeholder="+251 9XX XXX XXX"
                  value={phone}
                  onChange={(e) =>
                    setPhones((prev) => prev.map((p, i) => (i === idx ? e.target.value : p)))
                  }
                />
                {phones.length > 1 && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={t("common:buttons.delete")}
                    onClick={() => setPhones((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
            {phones.length < MAX_PHONES && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setPhones((prev) => [...prev, ""])}
              >
                <Plus className="h-4 w-4 mr-1" />
                {t("shipment:share.add_phone")}
              </Button>
            )}
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={cleaned.length === 0 || includeOrg}
                disabled={cleaned.length === 0}
                onCheckedChange={(v) => setIncludeOrg(v === true)}
              />
              {t("shipment:share.include_org")}
            </label>
            {remaining !== null && (
              <p className="text-xs text-muted-foreground">
                {t("shipment:share.remaining", { count: remaining })}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {t("common:buttons.cancel")}
            </Button>
            <Button
              type="button"
              disabled={share.isPending || cleaned.length > MAX_PHONES || remaining === 0}
              onClick={submit}
            >
              {share.isPending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              {t("shipment:share.send")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
