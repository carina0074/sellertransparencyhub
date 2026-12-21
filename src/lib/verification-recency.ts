/** Inclusive calendar-day window; future and invalid verification dates never qualify. */
export function isRecentlyVerified(lastVerified: string, today: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lastVerified)) return false;
  const verified = Date.parse(`${lastVerified}T00:00:00Z`);
  const current = Date.parse(`${today}T00:00:00Z`);
  const age = (current - verified) / 86_400_000;
  return Number.isFinite(age) && age >= 0 && age <= 35;
}