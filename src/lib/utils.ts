import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, isValid, parseISO } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Avoids RangeError / crashes when API or local data has missing or invalid ISO dates. */
export function formatSafeDate(
  iso: string | undefined,
  dateFormat: string,
  fallback = "—"
): string {
  if (!iso) return fallback;
  try {
    const d = parseISO(iso);
    if (!isValid(d)) return fallback;
    return format(d, dateFormat);
  } catch {
    return fallback;
  }
}
