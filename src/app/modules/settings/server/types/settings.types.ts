// Mirrors ContactPreference* / PhoneVerification* / TelegramLinkCode* in src/api/schemas/engagement.py

export type PreferenceScope = "me" | "organization";

export const NOTIFICATION_LANGUAGES = ["am", "en"] as const;
export type NotificationLanguage = (typeof NOTIFICATION_LANGUAGES)[number];

export type ContactPreference = {
  owner_type: "user" | "driver" | "organization";
  owner_id: number;
  /** Effective phone (preference phone, or the account phone). */
  phone: string | null;
  /** false while a newly entered phone awaits the OTP (SMS still goes to the old/account phone). */
  phone_verified: boolean;
  language: NotificationLanguage;
  sms_enabled: boolean;
  telegram_enabled: boolean;
  email_enabled: boolean;
  telegram_linked: boolean;
  quiet_hours_start: number | null; // 0..23 local hour
  quiet_hours_end: number | null;
};

export type ContactPreferenceUpdate = {
  phone?: string; // E.164 or Ethiopian local; "" clears
  language?: NotificationLanguage;
  sms_enabled?: boolean;
  telegram_enabled?: boolean;
  email_enabled?: boolean;
  quiet_hours_start?: number;
  quiet_hours_end?: number;
  clear_quiet_hours?: boolean;
};

export type PhoneVerificationRequestResult = {
  phone_masked: string;
  expires_at: string;
  resend_after_seconds: number;
};

export type TelegramLinkCode = {
  code: string;
  deep_link: string | null;
  expires_at: string;
};

/** Backend error codes this module handles explicitly. */
export type OtpErrorCode =
  | "OTP_RESEND_TOO_SOON"
  | "OTP_TOO_MANY_REQUESTS"
  | "OTP_INVALID"
  | "OTP_EXPIRED"
  | "OTP_LOCKED"
  | "OTP_NOT_FOUND"
  | "OTP_PHONE_CHANGED"
  | "OTP_SEND_FAILED"
  | "PHONE_NOT_SET"
  | "PHONE_ALREADY_VERIFIED";
