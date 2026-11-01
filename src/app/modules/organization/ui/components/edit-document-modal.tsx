"use client";

import { useRef, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import type { OrganizationDocument } from "@/lib/api/organization";
import type { DeclaredFields } from "@/components/verification/types";
import { VerificationIssues } from "@/components/verification/verification-issues";
import { VerificationResultPanel } from "@/components/verification/verification-result-panel";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTranslation } from "react-i18next";
import {
  EMPTY_ORG_DECLARED,
  OrgDeclaredFieldsSection,
  hasOrgDeclaredFields,
  validateOrgDeclared,
  type OrgDeclaredKey,
  type OrgDeclaredValues,
} from "./org-declared-fields";

interface EditDocumentModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  document: OrganizationDocument | null;
  /** Re-upload (PATCH). Resolves with the updated document and its verification summary. */
  onUpdate: (
    id: string | number,
    data: { document_type?: string; file?: File; declared_fields?: DeclaredFields },
  ) => Promise<OrganizationDocument>;
  isUpdating: boolean;
  /** Values known from onboarding (org name, TIN, licence number, user name). */
  prefill?: Partial<OrgDeclaredValues>;
}

/**
 * Edit / re-upload an organization document. Mount it with `key={documentId}` so its state
 * starts fresh for each document.
 */
export function EditDocumentModal({
  isOpen,
  onOpenChange,
  document,
  onUpdate,
  isUpdating,
  prefill,
}: EditDocumentModalProps) {
  const { t } = useTranslation(["organization", "common"]);
  const isMobile = useIsMobile();
  const fileInputRef = useRef<HTMLInputElement>(null);
  // null = keep the document's current type
  const [typeOverride, setTypeOverride] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [declaredOverrides, setDeclaredOverrides] = useState<Partial<OrgDeclaredValues>>({});
  const [declaredErrors, setDeclaredErrors] = useState<Partial<Record<OrgDeclaredKey, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [updated, setUpdated] = useState<OrganizationDocument | null>(null);
  const [updateCount, setUpdateCount] = useState(0);

  const documentType = typeOverride ?? document?.document_type?.toUpperCase() ?? "";

  const declaredValues: OrgDeclaredValues = {
    ...EMPTY_ORG_DECLARED,
    ...Object.fromEntries(Object.entries(prefill ?? {}).filter(([, v]) => !!v)),
    ...declaredOverrides,
  };

  const resetForm = () => {
    setSelectedFile(null);
    setError(null);
    setDeclaredErrors({});
    setSubmitted(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDeclaredChange = (field: OrgDeclaredKey, value: string) => {
    setDeclaredOverrides((prev) => ({ ...prev, [field]: value }));
    if (submitted && documentType) {
      const result = validateOrgDeclared(documentType, { ...declaredValues, [field]: value });
      setDeclaredErrors(result.ok ? {} : result.errors);
    }
  };

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setError(null);
    }
  };

  const handleUpdate = async () => {
    if (!document) return;

    if (!documentType.trim()) {
      setError(t("organization:edit_modal.select_type_error"));
      return;
    }

    // Declared fields are required for typed documents: every re-upload re-runs the checks.
    setSubmitted(true);
    const validation = validateOrgDeclared(documentType, declaredValues);
    if (!validation.ok) {
      setDeclaredErrors(validation.errors);
      setError(t("organization:declared.errors.fix_fields"));
      return;
    }

    setError(null);
    setDeclaredErrors({});
    try {
      const doc = await onUpdate(document.id, {
        document_type: documentType.trim(),
        file: selectedFile || undefined,
        declared_fields: validation.declared,
      });
      setUpdated(doc);
      setUpdateCount((c) => c + 1);
      resetForm();
    } catch (err) {
      setError(
        err instanceof Error && err.message ? err.message : t("organization:edit_modal.failed"),
      );
    }
  };

  const handleClose = () => {
    if (!isUpdating) {
      resetForm();
      setUpdated(null);
      onOpenChange(false);
    }
  };

  if (!document) return null;

  const formContent = (
    <div className="space-y-4 py-2">
      {document.verification && (
        <VerificationIssues verification={document.verification} compact />
      )}

      <div className="space-y-2">
        <Label htmlFor="edit-document-type">{t("organization:edit_modal.document_type")}</Label>
        <Select
          value={documentType}
          onValueChange={(value) => {
            setTypeOverride(value);
            setError(null);
            setDeclaredErrors({});
            setSubmitted(false);
          }}
          disabled={isUpdating}
        >
          <SelectTrigger
            id="edit-document-type"
            className="h-11 w-full rounded-lg"
          >
            <SelectValue placeholder={t("organization:edit_modal.select_type")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="TRADE_LICENCE">{t("common:document_types.trade_licence")}</SelectItem>
            <SelectItem value="AUTHORISED_CONTACT_PERSON_COMPANY_ID">
              {t("common:document_types.authorised_contact_person_company_id")}
            </SelectItem>
            <SelectItem value="OTHER">{t("common:document_types.other")}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="edit-file">{t("organization:edit_modal.replace_file")}</Label>
        <input
          ref={fileInputRef}
          id="edit-file"
          type="file"
          className="hidden"
          onChange={handleFileChange}
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
          disabled={isUpdating}
        />
        <Button
          type="button"
          variant="outline"
          onClick={handleFileSelect}
          disabled={isUpdating}
          className="w-full h-11"
        >
          {selectedFile ? (
            <>
              <X className="h-4 w-4 mr-2" />
              <span className="truncate">{selectedFile.name}</span>
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 mr-2" />
              {t("organization:edit_modal.select_new_file")}
            </>
          )}
        </Button>
        {selectedFile && (
          <p className="text-xs text-muted-foreground break-all">
            {selectedFile.name} ({(selectedFile.size / 1024).toFixed(2)} KB)
          </p>
        )}
      </div>

      {hasOrgDeclaredFields(documentType) && (
        <OrgDeclaredFieldsSection
          documentType={documentType}
          values={declaredValues}
          errors={declaredErrors}
          onChange={handleDeclaredChange}
          disabled={isUpdating}
          idPrefix="edit-declared"
        />
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );

  const resultContent = updated ? (
    <VerificationResultPanel
      subjectType="org_document"
      subjectId={updated.id}
      initial={updated.verification}
      uploadKey={`edit-${updateCount}`}
      documentStatus={updated.status}
      onFix={() => setUpdated(null)}
      onDone={handleClose}
      className="py-2"
    />
  ) : null;

  const footerContent = (
    <>
      <Button variant="outline" onClick={handleClose} disabled={isUpdating}>
        {t("common:buttons.cancel")}
      </Button>
      <Button
        onClick={handleUpdate}
        disabled={!documentType || isUpdating}
        className="bg-primary hover:bg-primary/90"
      >
        {isUpdating ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            {t("organization:edit_modal.updating")}
          </>
        ) : (
          t("organization:edit_modal.update")
        )}
      </Button>
    </>
  );

  // Mobile: bottom sheet
  if (isMobile) {
    return (
      <Sheet open={isOpen} onOpenChange={handleClose}>
        <SheetContent
          side="bottom"
          className="rounded-t-2xl border-t flex flex-col p-0 pb-safe max-h-[90vh]"
        >
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-12 h-1 rounded-full bg-muted-foreground/30" />
          </div>
          <SheetHeader className="px-6 pb-2 text-left">
            <div className="flex items-start justify-between gap-4 pr-8">
              <SheetTitle className="text-xl font-bold">
                {t("organization:edit_modal.title")}
              </SheetTitle>
            </div>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-6 pb-4">{resultContent ?? formContent}</div>
          {!resultContent && (
            <SheetFooter className="flex flex-row justify-between gap-2 border-t p-4">
              {footerContent}
            </SheetFooter>
          )}
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop: centered dialog
  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("organization:edit_modal.title")}</DialogTitle>
        </DialogHeader>
        {resultContent ?? (
          <>
            {formContent}
            <DialogFooter className="flex justify-between gap-2">
              {footerContent}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
