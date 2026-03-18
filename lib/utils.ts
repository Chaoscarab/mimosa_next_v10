import { twMerge } from "tailwind-merge";

type ClassValue = string | undefined | null | false | Record<string, boolean> | ClassValue[];

function clsx(...inputs: ClassValue[]): string {
  return inputs
    .flat(Infinity as 1)
    .filter((x): x is string | Record<string, boolean> => !!x)
    .map((x) =>
      typeof x === "string"
        ? x
        : Object.entries(x)
            .filter(([, v]) => v)
            .map(([k]) => k)
            .join(" ")
    )
    .join(" ");
}

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(...inputs));
}

/**
 * Convert a naive date-time string (e.g. "2026-03-20T14:00") representing
 * wall-clock time in the given IANA timezone into a proper UTC Date.
 */
export function zonedTimeToUtc(naive: string, timeZone: string): Date {
  const asUtc = new Date(naive + 'Z');

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(asUtc);

  const get = (type: string) => {
    const v = parts.find((p) => p.type === type)?.value ?? '0';
    return parseInt(v, 10);
  };

  const localAtUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour') === 24 ? 0 : get('hour'),
    get('minute'),
    get('second'),
  );

  // offset = what-the-tz-thinks-it-is minus actual-utc
  const offsetMs = localAtUtc - asUtc.getTime();
  return new Date(asUtc.getTime() - offsetMs);
}

/**
 * Convert a UTC Date to date ("YYYY-MM-DD") and time ("HH:MM") strings
 * in the given IANA timezone.
 */
export function utcToZonedParts(
  utcDate: Date,
  timeZone: string,
): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(utcDate);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';

  const year = get('year');
  const month = get('month');
  const day = get('day');
  let hour = get('hour');
  const minute = get('minute');

  if (hour === '24') hour = '00';

  return {
    date: `${year}-${month}-${day}`,
    time: `${hour}:${minute}`,
  };
}
