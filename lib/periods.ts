export type Period = "manha" | "tarde" | "noite" | "other";

export const PERIOD_LABELS: Record<Period, string> = {
  manha: "Manhã",
  tarde: "Tarde",
  noite: "Noite",
  other: "Sem horário",
};

export const PERIOD_ORDER: Period[] = ["manha", "tarde", "noite", "other"];

// Times from 00:00–05:59 are treated as "after midnight" (continuation of night)
// so they sort after 23:59 rather than before 06:00
export function sortKey(time: string | null | undefined): number {
  if (!time) return Infinity;
  const [h, m] = time.split(":").map(Number);
  const adj = h < 6 ? h + 24 : h;
  return adj * 60 + (m || 0);
}

export function getPeriod(time: string | null | undefined): Period {
  if (!time) return "other";
  const [h] = time.split(":").map(Number);
  const adj = h < 6 ? h + 24 : h;
  if (adj >= 6 && adj < 12) return "manha";
  if (adj >= 12 && adj < 18) return "tarde";
  return "noite"; // 18:00-23:59 and 00:00-05:59 (adjusted 24:00-29:59)
}

export function groupAndSort<T extends { scheduledTime?: string | null }>(
  tasks: T[]
): Record<Period, T[]> {
  const sorted = [...tasks].sort(
    (a, b) => sortKey(a.scheduledTime) - sortKey(b.scheduledTime)
  );
  const grouped: Record<Period, T[]> = { manha: [], tarde: [], noite: [], other: [] };
  for (const task of sorted) {
    grouped[getPeriod(task.scheduledTime)].push(task);
  }
  return grouped;
}
