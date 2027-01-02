// Yearly patches: one Patch record per edition (year or season), tied together by
// a shared `seriesKey`. Pure functions only — the Lambdas in amplify/functions
// import this file too, so it must not pull in React or Amplify.

export type YearlyFields = {
  name?: string | null;
  status?: string | null;
  seriesKey?: string | null;
  yearLabel?: string | null;
  /** First and last day that count, as YYYY-MM-DD. */
  startDate?: string | null;
  endDate?: string | null;
};

type Edition = YearlyFields & { id: string };

/** Today as YYYY-MM-DD in the time zone hikes are judged in. */
export function todayYmd(tz = 'America/New_York'): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// Missing status means published, as on the home page.
const isPublished = (p: YearlyFields) => !p.status || p.status === 'PUBLISHED';

const byStart = (a: YearlyFields, b: YearlyFields) =>
  (a.startDate ?? '').localeCompare(b.startDate ?? '');

/** Published editions of one series, newest first. */
export function editionsOf<T extends Edition>(patches: T[], seriesKey: string): T[] {
  return patches
    .filter((p) => p.seriesKey === seriesKey && isPublished(p))
    .sort((a, b) => byStart(b, a));
}

/**
 * The edition to show in lists: the newest one that has started. An ended edition
 * stays current until its successor starts, and one published early waits its turn.
 */
export function currentEdition<T extends Edition>(editions: T[], today = todayYmd()): T | undefined {
  const newestFirst = [...editions].sort((a, b) => byStart(b, a));
  return newestFirst.find((p) => (p.startDate ?? '') <= today) ?? newestFirst[newestFirst.length - 1];
}

/** Ids of published editions that lists should leave out. Drafts are never included. */
export function otherEditionIds(patches: Edition[], today = todayYmd()): Set<string> {
  const hidden = new Set<string>();
  const keys = new Set(patches.map((p) => p.seriesKey).filter((k): k is string => !!k));
  for (const key of keys) {
    const editions = editionsOf(patches, key);
    const current = currentEdition(editions, today);
    for (const p of editions) if (p.id !== current?.id) hidden.add(p.id);
  }
  return hidden;
}

/** Patch name with its year, unless the name already includes it. */
export function patchDisplayName(p: YearlyFields | null | undefined): string {
  const name = p?.name ?? '';
  const label = p?.yearLabel?.trim();
  return !label || name.includes(label) ? name : `${name} ${label}`;
}

export type DateWindow = { startDate?: string | null; endDate?: string | null };

export const hasDateWindow = (w: DateWindow | null | undefined) => !!(w?.startDate || w?.endDate);

/** Whether a date counts toward the patch. Every date counts when there is no window. */
export function inDateWindow(date: string | null | undefined, w: DateWindow | null | undefined): boolean {
  if (!hasDateWindow(w)) return true;
  if (!date) return false;
  const day = date.slice(0, 10);
  return (!w?.startDate || day >= w.startDate) && (!w?.endDate || day <= w.endDate);
}

/**
 * A hiker's trail record as it counts toward the patch, or undefined if it doesn't.
 * Partial miles carry no date, so they count only while the window is open.
 */
export function trailInWindow<T extends { dateCompleted?: string | null }>(
  record: T | undefined,
  w: DateWindow | null | undefined,
  today = todayYmd()
): T | undefined {
  if (!record || !hasDateWindow(w)) return record;
  return inDateWindow(record.dateCompleted || today, w) ? record : undefined;
}

/** "Jan 1, 2026 – Dec 31, 2026" */
export function formatWindow(w: DateWindow): string {
  const fmt = (d?: string | null) =>
    d
      ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', {
          timeZone: 'UTC',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : '';
  if (w.startDate && w.endDate) return `${fmt(w.startDate)} – ${fmt(w.endDate)}`;
  return w.startDate ? `from ${fmt(w.startDate)}` : `through ${fmt(w.endDate)}`;
}

/** Same day next year; Feb 29 becomes Feb 28. */
export function addYear(ymd: string): string {
  const [y, m, d] = ymd.split('-');
  return `${Number(y) + 1}-${m}-${m === '02' && d === '29' ? '28' : d}`;
}
