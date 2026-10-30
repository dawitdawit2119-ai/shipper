"use client";

import { useTranslation } from "react-i18next";
import { ShipScopedView } from "./ship-scoped-view";
import { ShipDocumentVaultCard } from "../components/vault/ship-document-vault-card";

export function DocumentsView() {
  const { t } = useTranslation(["operations"]);
  return (
    <ShipScopedView
      title={t("operations:documents.page_title")}
      subtitle={t("operations:documents.page_subtitle")}
    >
      {(shipId) => <ShipDocumentVaultCard key={shipId} shipId={shipId} />}
    </ShipScopedView>
  );
}
