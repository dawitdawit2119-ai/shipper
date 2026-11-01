/**
 * ISO 6346 container numbers: 3-letter owner code + category letter + 6-digit serial + check digit,
 * e.g. MSKU1234565. The backend check (`container_check_digit`) is authoritative; this is only an
 * early hint for the uploader.
 */

/** Uppercase and drop spaces / separators, as the user types. */
export function normalizeContainerNumber(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Letter values: A=10 … Z=38, skipping multiples of 11. */
const LETTER_VALUES: Record<string, number> = (() => {
  const map: Record<string, number> = {};
  let value = 10;
  for (let code = 65; code <= 90; code++) {
    if (value % 11 === 0) value++;
    map[String.fromCharCode(code)] = value;
    value++;
  }
  return map;
})();

const FORMAT = /^[A-Z]{4}\d{7}$/;

/** Check digit (0-9) for the first 10 characters, or null if they are not well-formed. */
export function iso6346CheckDigit(first10: string): number | null {
  if (!/^[A-Z]{4}\d{6}$/.test(first10)) return null;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = first10[i];
    const v = i < 4 ? LETTER_VALUES[ch] : Number(ch);
    sum += v * 2 ** i;
  }
  return (sum % 11) % 10;
}

export type ContainerNumberProblem = "format" | "check_digit" | null;

/** null when valid, otherwise what looks wrong. Expects a normalized value. */
export function containerNumberProblem(value: string): ContainerNumberProblem {
  if (!FORMAT.test(value)) return "format";
  const expected = iso6346CheckDigit(value.slice(0, 10));
  return expected === Number(value[10]) ? null : "check_digit";
}

export function isValidContainerNumber(value: string): boolean {
  return containerNumberProblem(normalizeContainerNumber(value)) === null;
}
