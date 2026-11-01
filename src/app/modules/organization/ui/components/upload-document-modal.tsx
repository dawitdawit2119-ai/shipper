"use client";

import { useRef, useState, useCallback } from "react";
import { Loader2, X, FileText, CloudUpload } from "lucide-react";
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
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTranslation } from "react-i18next";
import type { OrganizationDocument } from "@/lib/api/organization";
import type { DeclaredFields } from "@/components/verification/types";
import { VerificationResultPanel } from "@/components/verification/verification-result-panel";
import {
  EMPTY_ORG_DECLARED,
  OrgDeclaredFieldsSection,
  hasOrgDeclaredFields,
  validateOrgDeclared,
  type OrgDeclaredKey,
  type OrgDeclaredValues,
} from "./org-declared-fields";

interface UploadDocumentModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** Resolves with the created document (incl. its `verification` summary when available). */
  onUpload: (
    file: File,
    documentType: string,
    declaredFields?: DeclaredFields,
  ) => Promise<OrganizationDocument>;
  /** "Fix and re-upload" of the document just created (PATCH re-upload path). */
  onReupload: (
    id: number,
    data: { document_type?: string; file?: File; declared_fields?: DeclaredFields },
  ) => Promise<OrganizationDocument>;
  isUploading: boolean;
  /** Values known from onboarding (org name, TIN, licence number, user name). */
  prefill?: Partial<OrgDeclaredValues>;
}

export function UploadDocumentModal({
  isOpen,
  onOpenChange,
  onUpload,
  onReupload,
  isUploading,
  prefill,
}: UploadDocumentModalProps) {
  const { t } = useTranslation(["organization", "common"]);
  const isMobile = useIsMobile();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [documentType, setDocumentType] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  // Declared fields: what the user typed, on top of the onboarding pre-fill.
  const [declaredOverrides, setDeclaredOverrides] = useState<Partial<OrgDeclaredValues>>({});
  const [declaredErrors, setDeclaredErrors] = useState<Partial<Record<OrgDeclaredKey, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  // After a successful upload the modal shows the verification result.
  const [uploaded, setUploaded] = useState<OrganizationDocument | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadCount, setUploadCount] = useState(0);
  const [showResult, setShowResult] = useState(false);

  const declaredValues: OrgDeclaredValues = {
    ...EMPTY_ORG_DECLARED,
    ...Object.fromEntries(Object.entries(prefill ?? {}).filter(([, v]) => !!v)),
    ...declaredOverrides,
  };

  const handleDeclaredChange = (field: OrgDeclaredKey, value: string) => {
    setDeclaredOverrides((prev) => ({ ...prev, [field]: value }));
    if (submitted && documentType) {
      const result = validateOrgDeclared(documentType, {
        ...declaredValues,
        [field]: value,
      });
      setDeclaredErrors(result.ok ? {} : result.errors);
    }
  };

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const validateAndSetFile = useCallback((file: File) => {
    const validTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "image/jpeg",
      "image/jpg",
      "image/png",
    ];

    if (!validTypes.includes(file.type)) {
      setError(
        t("organization:upload_modal.invalid_file_type"),
      );
      return;
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      setError(t("organization:upload_modal.file_too_large"));
      return;
    }

    setSelectedFile(file);
    setError(null);
  }, [t]);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        validateAndSetFile(file);
      }
    },
    [validateAndSetFile],
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  }, [validateAndSetFile]);

  const handleUpload = async () => {
    // In "fix and re-upload" mode the earlier file is kept unless a new one is picked.
    if (!selectedFile && !uploaded) {
      setError(t("organization:upload_modal.select_file_error"));
      return;
    }

    if (!documentType.trim()) {
      setError(t("organization:upload_modal.select_type_error"));
      return;
    }

    setSubmitted(true);
    const validation = validateOrgDeclared(documentType, declaredValues);
    if (!validation.ok) {
      setDeclaredErrors(validation.errors);
      setError(t("organization:declared.errors.fix_fields"));
      return;
    }
    setDeclaredErrors({});
    setError(null);

    try {
      const doc = uploaded
        ? await onReupload(uploaded.id, {
            document_type: documentType,
            file: selectedFile && selectedFile !== uploadedFile ? selectedFile : undefined,
            declared_fields: validation.declared,
          })
        : await onUpload(selectedFile as File, documentType, validation.declared);
      setUploaded(doc);
      setUploadedFile(selectedFile);
      setUploadCount((c) => c + 1);
      setShowResult(true);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : t("organization:upload_modal.failed"),
      );
    }
  };

  const handleClose = () => {
    if (!isUploading) {
      setSelectedFile(null);
      setDocumentType("");
      setError(null);
      setIsDragging(false);
      setDeclaredOverrides({});
      setDeclaredErrors({});
      setSubmitted(false);
      setUploaded(null);
      setUploadedFile(null);
      setShowResult(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      onOpenChange(false);
    }
  };

  const handleRemoveFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
  };

  const formContent = (
    <>
      <div className="space-y-6 py-2">
        <div className="space-y-2">
          <Label htmlFor="document-type" className="text-sm font-medium">
            {t("organization:upload_modal.document_type")}
          </Label>
          <Select
            value={documentType}
            onValueChange={(value) => {
              setDocumentType(value);
              setError(null);
              setDeclaredErrors({});
              setSubmitted(false);
            }}
            disabled={isUploading}
          >
            <SelectTrigger
              id="document-type"
              className="h-11 w-full rounded-lg"
            >
              <SelectValue placeholder={t("organization:upload_modal.select_type")} />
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
          <Label className="text-sm font-medium">{t("organization:upload_modal.file_upload")}</Label>
          <input
            ref={fileInputRef}
            id="file"
            type="file"
            className="hidden"
            onChange={handleFileChange}
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            disabled={isUploading}
          />

          {!selectedFile ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                "relative border-2 border-dashed rounded-lg p-8 transition-all cursor-pointer bg-muted/30",
                "hover:border-primary hover:bg-primary/5",
                isDragging && "border-primary bg-primary/10",
                isUploading && "opacity-50 cursor-not-allowed",
              )}
              onClick={handleFileSelect}
            >
              <div className="flex flex-col items-center justify-center gap-4 text-center">
                <div className="rounded-full p-3 bg-primary/10 text-primary">
                  <CloudUpload className="h-10 w-10" />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-foreground">
                    {t("organization:upload_modal.click_to_upload")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("organization:upload_modal.file_types")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-2"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFileSelect();
                  }}
                >
                  {t("organization:upload_modal.select_file")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="border rounded-lg p-4 bg-muted/50">
              <div className="flex items-center gap-3">
                <div className="shrink-0">{getFileIcon()}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleRemoveFile}
                  disabled={isUploading}
                  className="h-8 w-8 shrink-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {hasOrgDeclaredFields(documentType) && (
          <OrgDeclaredFieldsSection
            documentType={documentType}
            values={declaredValues}
            errors={declaredErrors}
            onChange={handleDeclaredChange}
            disabled={isUploading}
            idPrefix="upload-declared"
          />
        )}

        {uploaded && (
          <p className="text-xs text-muted-foreground">
            {t("organization:declared.reupload_notice")}
          </p>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
    </>
  );

  const resultContent = uploaded ? (
    <VerificationResultPanel
      subjectType="org_document"
      subjectId={uploaded.id}
      initial={uploaded.verification}
      uploadKey={uploadCount}
      documentStatus={uploaded.status}
      onFix={() => setShowResult(false)}
      onDone={handleClose}
      className="py-2"
    />
  ) : null;
  const showingResult = showResult && !!resultContent;

  function getFileIcon() {
    return <FileText className="h-5 w-5 text-muted-foreground" />;
  }

  const footerContent = (
    <>
      <Button variant="outline" onClick={handleClose} disabled={isUploading}>
        {t("common:buttons.cancel")}
      </Button>
      <Button
        onClick={handleUpload}
        disabled={(!selectedFile && !uploaded) || !documentType || isUploading}
        className="min-w-[140px] bg-primary hover:bg-primary/90"
      >
        {isUploading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            {t("organization:upload_modal.uploading")}
          </>
        ) : (
          <>
            <FileText className="h-4 w-4 mr-2" />
            {t("organization:upload_modal.title")}
          </>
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
          className="rounded-t-2xl border-t flex flex-col p-0 pb-safe"
        >
          {/* Handle bar */}
          <div className="flex justify-center pt-3 pb-1">
            <div className="w-12 h-1 rounded-full bg-muted-foreground/30" />
          </div>
          <SheetHeader className="px-6 pb-2 text-left">
            <div className="flex items-start justify-between gap-4 pr-8">
              <SheetTitle className="text-xl font-bold">
                {t("organization:upload_modal.title")}
              </SheetTitle>
            </div>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto px-6 pb-4">
            {showingResult ? resultContent : formContent}
          </div>
          {!showingResult && (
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
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">{t("organization:upload_modal.title")}</DialogTitle>
        </DialogHeader>
        {showingResult ? (
          resultContent
        ) : (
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
