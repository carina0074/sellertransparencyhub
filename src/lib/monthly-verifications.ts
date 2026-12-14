export type MonthlyVerification = {
  id: string;
  /** First day of the verification month, stored as YYYY-MM-01. */
  month: string;
  date_completed: string;
  records_checked: number;
  records_updated: number;
  corrections_issued: number;
  notes: string | null;
  created_at: string;
};

export type MonthlyVerificationInput = {
  month: string;
  date_completed: string;
  records_checked: number;
  records_updated: number;
  corrections_issued: number;
  notes?: string | null;
};

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function normalizeMonthlyVerificationInput(input: MonthlyVerificationInput) {
  const month = /^\d{4}-\d{2}$/.test(input.month) ? `${input.month}-01` : input.month;
  if (!isIsoDate(month) || !month.endsWith("-01")) throw new Error("Choose a valid verification month.");
  if (!isIsoDate(input.date_completed)) throw new Error("Choose a valid completion date.");
  for (const [label, value] of [
    ["Records checked", input.records_checked],
    ["Records updated", input.records_updated],
    ["Corrections issued", input.corrections_issued],
  ] as const) {
    if (!Number.isInteger(value) || value < 0) throw new Error(`${label} must be a non-negative whole number.`);
  }
  const notes = input.notes?.trim() || null;
  if (notes && notes.length > 2000) throw new Error("Notes must be 2,000 characters or fewer.");
  return { ...input, month, notes };
}

/** Monthly entries are newest first, with completion date breaking month ties. */
export function sortMonthlyVerifications<T extends Pick<MonthlyVerification, "month" | "date_completed" | "id">>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) =>
    b.month.localeCompare(a.month) || b.date_completed.localeCompare(a.date_completed) || a.id.localeCompare(b.id),
  );
}

/** The latest log completion date, or the existing record-derived fallback. */
export function latestVerificationDate(
  entries: readonly Pick<MonthlyVerification, "month" | "date_completed" | "id">[],
  fallback: string | null,
): string | null {
  return sortMonthlyVerifications(entries)[0]?.date_completed ?? fallback;
}

export function formatVerificationMonth(month: string): string {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${month}T00:00:00Z`));
}
