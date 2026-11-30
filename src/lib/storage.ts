import { starterData } from "./data";
import type { BatteryData } from "./types";

const DATA_KEY = "cellpass:documents:v3";

export function loadWorkingData(): BatteryData {
  try {
    const stored = localStorage.getItem(DATA_KEY);
    if (!stored) return starterData;
    const parsed = JSON.parse(stored) as BatteryData;
    if (parsed.version !== 3 || !Array.isArray(parsed.products)) {
      return starterData;
    }
    return parsed;
  } catch {
    return starterData;
  }
}

export function saveWorkingData(data: BatteryData): void {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
}
