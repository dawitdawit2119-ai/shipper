import type { TFunction } from "i18next";
import { humanize } from "@/app/modules/dashboard/ui/lib/display";

export function tagLabel(t: TFunction, tag: string): string {
  return t(`dashboard:ratings.tags.${tag}`, { defaultValue: humanize(tag) });
}
