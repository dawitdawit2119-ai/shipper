import enCommon from "./en/common.json";
import enAuth from "./en/auth.json";
import enShipment from "./en/shipment.json";
import enContainer from "./en/container.json";
import enOrganization from "./en/organization.json";
import enDashboard from "./en/dashboard.json";
import enValidation from "./en/validation.json";

import amCommon from "./am/common.json";
import amAuth from "./am/auth.json";
import amShipment from "./am/shipment.json";
import amContainer from "./am/container.json";
import amOrganization from "./am/organization.json";
import amDashboard from "./am/dashboard.json";
import amValidation from "./am/validation.json";

import soCommon from "./so/common.json";
import soAuth from "./so/auth.json";
import soShipment from "./so/shipment.json";
import soContainer from "./so/container.json";
import soOrganization from "./so/organization.json";
import soDashboard from "./so/dashboard.json";
import soValidation from "./so/validation.json";

import tiCommon from "./ti/common.json";
import tiAuth from "./ti/auth.json";
import tiShipment from "./ti/shipment.json";
import tiContainer from "./ti/container.json";
import tiOrganization from "./ti/organization.json";
import tiDashboard from "./ti/dashboard.json";
import tiValidation from "./ti/validation.json";

import omCommon from "./om/common.json";
import omAuth from "./om/auth.json";
import omShipment from "./om/shipment.json";
import omContainer from "./om/container.json";
import omOrganization from "./om/organization.json";
import omDashboard from "./om/dashboard.json";
import omValidation from "./om/validation.json";

import enOnboarding from "./en/onboarding.json";
import enFinance from "./en/finance.json";
import enOperations from "./en/operations.json";
import enClaims from "./en/claims.json";
import enSettings from "./en/settings.json";
import amOnboarding from "./am/onboarding.json";
import amFinance from "./am/finance.json";
import amOperations from "./am/operations.json";
import amClaims from "./am/claims.json";
import amSettings from "./am/settings.json";
import soOnboarding from "./so/onboarding.json";
import soFinance from "./so/finance.json";
import soOperations from "./so/operations.json";
import soClaims from "./so/claims.json";
import soSettings from "./so/settings.json";
import tiOnboarding from "./ti/onboarding.json";
import tiFinance from "./ti/finance.json";
import tiOperations from "./ti/operations.json";
import tiClaims from "./ti/claims.json";
import tiSettings from "./ti/settings.json";
import omOnboarding from "./om/onboarding.json";
import omFinance from "./om/finance.json";
import omOperations from "./om/operations.json";
import omClaims from "./om/claims.json";
import omSettings from "./om/settings.json";

export const resources = {
  en: {
    common: enCommon,
    auth: enAuth,
    shipment: enShipment,
    container: enContainer,
    organization: enOrganization,
    dashboard: enDashboard,
    validation: enValidation,
    onboarding: enOnboarding,
    finance: enFinance,
    operations: enOperations,
    claims: enClaims,
    settings: enSettings,
  },
  am: {
    common: amCommon,
    auth: amAuth,
    shipment: amShipment,
    container: amContainer,
    organization: amOrganization,
    dashboard: amDashboard,
    validation: amValidation,
    onboarding: amOnboarding,
    finance: amFinance,
    operations: amOperations,
    claims: amClaims,
    settings: amSettings,
  },
  so: {
    common: soCommon,
    auth: soAuth,
    shipment: soShipment,
    container: soContainer,
    organization: soOrganization,
    dashboard: soDashboard,
    validation: soValidation,
    onboarding: soOnboarding,
    finance: soFinance,
    operations: soOperations,
    claims: soClaims,
    settings: soSettings,
  },
  ti: {
    common: tiCommon,
    auth: tiAuth,
    shipment: tiShipment,
    container: tiContainer,
    organization: tiOrganization,
    dashboard: tiDashboard,
    validation: tiValidation,
    onboarding: tiOnboarding,
    finance: tiFinance,
    operations: tiOperations,
    claims: tiClaims,
    settings: tiSettings,
  },
  om: {
    common: omCommon,
    auth: omAuth,
    shipment: omShipment,
    container: omContainer,
    organization: omOrganization,
    dashboard: omDashboard,
    validation: omValidation,
    onboarding: omOnboarding,
    finance: omFinance,
    operations: omOperations,
    claims: omClaims,
    settings: omSettings,
  },
} as const;
