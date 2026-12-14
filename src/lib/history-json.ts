export type HistoryJsonChange = { key: string; oldValue: unknown; newValue: unknown };

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function equal(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return left.length === right.length && left.every((value, index) => equal(value, right[index]));
  }
  if (isObject(left) && isObject(right)) {
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    return leftKeys.length === rightKeys.length && leftKeys.every((key) => key in right && equal(left[key], right[key]));
  }
  return false;
}

function childKey(parent: string, key: string | number): string {
  return typeof key === "number" ? `${parent}[${key}]` : parent ? `${parent}.${key}` : key;
}

function collectChanges(oldValue: unknown, newValue: unknown, key: string, changes: HistoryJsonChange[]) {
  if (equal(oldValue, newValue)) return;
  const oldContainer = isObject(oldValue) || Array.isArray(oldValue);
  const newContainer = isObject(newValue) || Array.isArray(newValue);
  const missingSide = oldValue === null || oldValue === undefined || newValue === null || newValue === undefined;
  if ((oldContainer || newContainer) && (missingSide || (isObject(oldValue) && isObject(newValue)) || (Array.isArray(oldValue) && Array.isArray(newValue)))) {
    const oldEntries = oldContainer ? Object.entries(oldValue) : [];
    const newEntries = newContainer ? Object.entries(newValue) : [];
    const keys = [...new Set([...oldEntries.map(([child]) => child), ...newEntries.map(([child]) => child)])];
    for (const child of keys) {
      const oldChild = oldContainer ? (oldValue as Record<string, unknown>)[child] : undefined;
      const newChild = newContainer ? (newValue as Record<string, unknown>)[child] : undefined;
      collectChanges(oldChild, newChild, childKey(key, Array.isArray(oldValue) || Array.isArray(newValue) ? Number(child) : child), changes);
    }
    return;
  }
  changes.push({ key: key || "(value)", oldValue, newValue });
}

/** Leaf-level changed keys for JSON objects/arrays; null when this is not a JSON container change. */
export function changedJsonKeys(oldValue: unknown, newValue: unknown): HistoryJsonChange[] | null {
  if (!isObject(oldValue) && !Array.isArray(oldValue) && !isObject(newValue) && !Array.isArray(newValue)) return null;
  const changes: HistoryJsonChange[] = [];
  collectChanges(oldValue, newValue, "", changes);
  return changes;
}

export function formatHistoryJsonValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "(empty)";
  return typeof value === "string" ? value : JSON.stringify(value);
}
