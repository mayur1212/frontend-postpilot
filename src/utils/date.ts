const fallbackZone = "Asia/Kolkata";
export function deviceZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || fallbackZone;
}
export function dateParts(value: Date | string, timeZone = deviceZone()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(value));
  const get = (key: string) => parts.find((part) => part.type === key)?.value;
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

export function formatDate(value: string, timeZone?: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone,
  }).format(new Date(value));
}

export function zoneOptions(current: string) {
  return [...new Set([current, deviceZone(), fallbackZone, "UTC", "America/New_York", "America/Los_Angeles",
    "Europe/London", "Europe/Berlin", "Asia/Singapore", "Australia/Sydney",
    ...(Intl.supportedValuesOf?.("timeZone") ?? []),
  ])];
}

export function monthCells(year: number, month: number) {
  const start = new Date(Date.UTC(year, month, 1));
  const offset = (start.getUTCDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) => {
    const day = new Date(Date.UTC(year, month, i - offset + 1));
    return {
      key: day.toISOString().slice(0, 10), day: day.getUTCDate(), inMonth: day.getUTCMonth() === month,
    };
  });
}
