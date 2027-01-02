export const NEW_YEAR_STORAGE_KEY_PREFIX = "connectwm-new-year-greeted-";

export interface NewYearState {
  active: boolean;
  year: number;
}

export function getNewYearState(
  now: Date = new Date(),
  search: string = typeof window !== "undefined" ? window.location.search : ""
): NewYearState {
  const month = now.getMonth(); // 0 = Jan, 11 = Dec
  const day = now.getDate();
  const isLateDec = month === 11 && day >= 28;
  const isJanuary = month === 0;
  const forced = new URLSearchParams(search).get("newyear") === "1";

  const year = isLateDec ? now.getFullYear() + 1 : now.getFullYear();
  return {
    active: isLateDec || isJanuary || forced,
    year,
  };
}

export function hasSeenNewYearBurst(year: number): boolean {
  try {
    return (
      window.localStorage.getItem(`${NEW_YEAR_STORAGE_KEY_PREFIX}${year}`) ===
      "1"
    );
  } catch {
    return true;
  }
}

export function markNewYearBurstSeen(year: number): void {
  try {
    window.localStorage.setItem(`${NEW_YEAR_STORAGE_KEY_PREFIX}${year}`, "1");
  } catch {
    // Ignore storage errors in restricted environments
  }
}
