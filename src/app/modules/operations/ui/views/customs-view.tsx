"use client";

import { useTranslation } from "react-i18next";
import { ShipScopedView } from "./ship-scoped-view";
import { ShipCustomsCard } from "../components/customs/ship-customs-card";

export function CustomsView() {
  const { t } = useTranslation(["operations"]);
  return (
    <ShipScopedView
      title={t("operations:customs.page_title")}
      subtitle={t("operations:customs.page_subtitle")}
    >
      {(shipId) => <ShipCustomsCard key={shipId} shipId={shipId} />}
    </ShipScopedView>
  );
}
