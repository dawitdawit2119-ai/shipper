// Mirrors src/api/schemas/engagement.py (ratings) and ALLOWED_TAGS in src/services/ratings.py.
// The backend has no endpoint that lists tags, so they are kept in sync here by hand.

/** Tags a shipper may give a transporter. */
export const TRANSPORTER_RATING_TAGS = [
  "on_time",
  "late",
  "no_damage",
  "damage",
  "communication",
  "poor_communication",
  "professional_driver",
  "documents_complete",
  "good_condition_truck",
] as const;

/** Tags a transporter may give a shipper (shown on ratings I received). */
export const SHIPPER_RATING_TAGS = [
  "cargo_ready",
  "loading_delay",
  "clear_instructions",
  "fast_payment",
  "documents_ready",
] as const;

export const NEGATIVE_TAGS = new Set<string>(["late", "damage", "poor_communication", "loading_delay"]);

export const MAX_RATING_TAGS = 10;
export const MAX_RATING_COMMENT = 1000;

export type RatingTag =
  | (typeof TRANSPORTER_RATING_TAGS)[number]
  | (typeof SHIPPER_RATING_TAGS)[number];

export type RaterRole = "shipper" | "transporter";

export type Rating = {
  id: number;
  ship_id: number;
  ship_item_id: number;
  rater_organization_id: number;
  ratee_organization_id: number;
  rater_role: RaterRole;
  stars: number;
  tags: string[];
  comment: string | null;
  created_at: string;
};

export type RatingCreatePayload = {
  ship_item_id: number;
  stars: number; // 1..5
  tags: string[];
  comment?: string | null;
};

export type PendingRatingItem = {
  ship_id: number;
  ship_item_id: number;
  tracking_number: string;
  ratee_organization_id: number;
  ratee_name: string | null;
};

export type Verification = {
  verified: boolean;
  organization_type: string | null;
  required: string[];
  missing: string[];
  expires_at: string | null;
};

export type OrganizationRatingSummary = {
  organization_id: number;
  name: string | null;
  organization_type: string | null;
  average: number | null;
  count: number;
  star_counts: Record<string, number>;
  tag_counts: Record<string, number>;
  verification: Verification;
};
