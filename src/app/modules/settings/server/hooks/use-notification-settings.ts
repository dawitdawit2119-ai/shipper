"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "../api/notifications.api";
import type {
  ContactPreference,
  ContactPreferenceUpdate,
  PreferenceScope,
} from "../types/settings.types";

export const settingsKeys = {
  preferences: (scope: PreferenceScope) => ["notification-preferences", scope] as const,
};

export function useContactPreferences(scope: PreferenceScope) {
  return useQuery({
    queryKey: settingsKeys.preferences(scope),
    queryFn: () => notificationsApi.getPreferences(scope),
    staleTime: 60_000,
  });
}

function useSetPreference(scope: PreferenceScope) {
  const qc = useQueryClient();
  return (pref: ContactPreference) => qc.setQueryData(settingsKeys.preferences(scope), pref);
}

export function useUpdateContactPreferences(scope: PreferenceScope) {
  const set = useSetPreference(scope);
  return useMutation({
    mutationFn: (payload: ContactPreferenceUpdate) => notificationsApi.updatePreferences(scope, payload),
    onSuccess: (res) => set(res.preference),
  });
}

export function useRequestPhoneCode(scope: PreferenceScope) {
  return useMutation({ mutationFn: () => notificationsApi.requestPhoneCode(scope) });
}

export function useConfirmPhoneCode(scope: PreferenceScope) {
  const set = useSetPreference(scope);
  return useMutation({
    mutationFn: (code: string) => notificationsApi.confirmPhoneCode(scope, code),
    onSuccess: (pref) => set(pref),
  });
}

export function useTelegramLinkCode() {
  return useMutation({ mutationFn: () => notificationsApi.createTelegramLinkCode() });
}

export function useUnlinkTelegram() {
  const set = useSetPreference("me");
  return useMutation({
    mutationFn: () => notificationsApi.unlinkTelegram(),
    onSuccess: (pref) => set(pref),
  });
}
