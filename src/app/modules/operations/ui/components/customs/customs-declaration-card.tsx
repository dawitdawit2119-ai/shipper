"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  CheckCircle2,
  Circle,
  Download,
  Eye,
  FileText,
  Hash,
  Landmark,
  Loader2,
  PauseCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useDocumentPreviewContext } from "@/components/providers/DocumentPreviewProvider";
import { openInBrowser } from "@/lib/open-in-browser";
import type {
  CustomsDeclaration,
  CustomsDocument,
  CustomsStatus,
} from "../../../server/types/operations.types";
import { CustomsStatusBadge } from "./customs-status-badge";
import { downloadFile } from "../../../lib/download-file";
import { fmtDateTime, formatMoney } from "../../../lib/format";

/** Main path through customs. `inspection` is optional, `held` is an exception. */
const STEPS: CustomsStatus[] = [
  "documents_submitted",
  "under_assessment",
  "duty_assessed",
  "duty_paid",
  "released",
];

function stepIndex(status: CustomsStatus): number {
  if (status === "inspection") return STEPS.indexOf("duty_paid");
  return STEPS.indexOf(status);
}

const MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

function docFileName(doc: CustomsDocument): string {
  const ext = doc.file_ext.replace(/^\./, "");
  return doc.original_filename || `${doc.document_type}_${doc.id}.${ext}`;
}

function CustomsProgress({ status }: { status: CustomsStatus }) {
  const { t } = useTranslation(["operations"]);
  const current = stepIndex(status);
  const held = status === "held";
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label={t("operations:customs.progress")}>
      {STEPS.map((s, i) => {
        const done = !held && current >= i;
        return (
          <li key={s} className="flex flex-col items-center gap-1 text-center">
            <div
              className={cn(
                "h-1.5 w-full rounded-full bg-muted",
                done && "bg-primary",
                held && "bg-destructive/30",
              )}
            />
            <span
              className={cn(
                "hidden text-[11px] leading-tight text-muted-foreground sm:block",
                done && "text-foreground",
              )}
            >
              {t(`operations:customs.status.${s}`)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function DocumentRow({ doc }: { doc: CustomsDocument }) {
  const { t } = useTranslation(["operations"]);
  const { openDocument } = useDocumentPreviewContext();
  const [downloading, setDownloading] = useState(false);
  const name = docFileName(doc);
  const ext = doc.file_ext.replace(/^\./, "").toLowerCase();

  const onDownload = async () => {
    if (!doc.presigned_url) return;
    setDownloading(true);
    try {
      // Presigned S3 URL: must NOT carry our Authorization header
      await downloadFile({
        url: doc.presigned_url,
        fallbackFileName: name,
        auth: false,
        mimeType: MIME_BY_EXT[ext],
      });
    } catch {
      // Cross-origin download blocked (CORS) -> open it instead
      try {
        await openInBrowser(doc.presigned_url);
      } catch {
        toast.error(t("operations:documents.download_failed"));
      }
    } finally {
      setDownloading(false);
    }
  };

  return (
    <li className="flex items-center gap-3 py-2">
      <FileText className="h-4 w-4 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {t(`operations:customs.document_type.${doc.document_type}`, {
            defaultValue: doc.document_type,
          })}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {name} · {fmtDateTime(doc.created_at)}
        </p>
      </div>
      <div className="flex shrink-0 gap-1">
        <Button
          size="icon-sm"
          variant="ghost"
          disabled={!doc.presigned_url}
          onClick={() =>
            doc.presigned_url &&
            openDocument(doc.presigned_url, name, MIME_BY_EXT[ext] ?? null)
          }
          aria-label={t("operations:documents.view")}
          title={t("operations:documents.view")}
        >
          <Eye className="h-4 w-4" />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          disabled={!doc.presigned_url || downloading}
          onClick={onDownload}
          aria-label={t("operations:documents.download")}
          title={t("operations:documents.download")}
        >
          {downloading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
        </Button>
      </div>
    </li>
  );
}

export function CustomsDeclarationCard({
  declaration,
}: {
  declaration: CustomsDeclaration;
}) {
  const { t } = useTranslation(["operations"]);
  const events = [...declaration.events].sort(
    (a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime(),
  );

  return (
    <div className="space-y-4 rounded-md border p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <p className="flex items-center gap-2 font-semibold">
            <Landmark className="h-4 w-4 text-primary" />
            {t(`operations:customs.office.${declaration.customs_office}`, {
              defaultValue: declaration.customs_office,
            })}
          </p>
          <p className="flex items-center gap-1 text-sm text-muted-foreground">
            <Hash className="h-3.5 w-3.5" />
            {declaration.declaration_number ||
              t("operations:customs.no_declaration_number")}
          </p>
        </div>
        <CustomsStatusBadge status={declaration.status} />
      </div>

      <CustomsProgress status={declaration.status} />

      {declaration.status === "held" && (
        <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          <PauseCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {t("operations:customs.held_notice")}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-muted-foreground">
            {t("operations:customs.duty_amount")}
          </dt>
          <dd className="font-medium tabular-nums">
            {declaration.duty_amount === null || declaration.duty_amount === undefined
              ? t("operations:customs.duty_not_assessed")
              : formatMoney(declaration.duty_amount, declaration.duty_currency)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">
            {t("operations:customs.last_update")}
          </dt>
          <dd className="font-medium">
            {fmtDateTime(declaration.status_changed_at || declaration.updated_at)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">
            {t("operations:customs.released_at")}
          </dt>
          <dd className="font-medium">{fmtDateTime(declaration.released_at)}</dd>
        </div>
      </dl>

      <div className="grid gap-4 lg:grid-cols-2">
        <section>
          <h4 className="mb-2 text-sm font-semibold">
            {t("operations:customs.history")}
          </h4>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("operations:customs.no_history")}
            </p>
          ) : (
            <ol className="relative space-y-4 border-l pl-5">
              {events.map((ev, i) => (
                <li key={ev.id} className="relative">
                  <span className="absolute -left-[27px] top-0.5 bg-background">
                    {i === 0 ? (
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                    ) : (
                      <Circle className="h-4 w-4 text-muted-foreground" />
                    )}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {ev.to_status ? (
                      <CustomsStatusBadge status={ev.to_status} />
                    ) : (
                      <span className="text-sm font-medium">
                        {t("operations:customs.note")}
                      </span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {fmtDateTime(ev.occurred_at)}
                    </span>
                  </div>
                  {ev.note && (
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
                      {ev.note}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>

        <section>
          <h4 className="mb-2 text-sm font-semibold">
            {t("operations:customs.documents")}
          </h4>
          {declaration.documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("operations:customs.no_documents")}
            </p>
          ) : (
            <ul className="divide-y rounded-md border px-3">
              {declaration.documents.map((d) => (
                <DocumentRow key={d.id} doc={d} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
