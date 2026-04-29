import { prisma } from "@/lib/db";
import { FIXED_HABIT_ORDER, FIXED_HABIT_LABELS } from "@/lib/types";

const JOB_APPLY_DAYS = new Set([0, 2, 4]);
const FIXED_DEFAULTS: Partial<Record<string, string>> = {
  WAKE_UP: "10:30",
  CAT_CARE: "18:30",
  JOB_APPLY: "14:00",
  BEDTIME: "03:30",
};

export async function ensureWeekSchedule(weekStart: string) {
  const existing = await prisma.weeklySchedule.findFirst({
    where: { weekStart },
    include: { tasks: { orderBy: [{ dayIndex: "asc" }, { sortOrder: "asc" }] } },
  });
  if (existing) return existing;

  const schedule = await prisma.weeklySchedule.create({ data: { weekStart } });

  const fixedTasks = [];
  for (let day = 0; day < 7; day++) {
    for (let i = 0; i < FIXED_HABIT_ORDER.length; i++) {
      const type = FIXED_HABIT_ORDER[i];
      if (type === "JOB_APPLY" && !JOB_APPLY_DAYS.has(day)) continue;
      fixedTasks.push({
        scheduleId: schedule.id,
        dayIndex: day,
        title: FIXED_HABIT_LABELS[type],
        isFixed: true,
        fixedHabitType: type,
        repeatFreq: "DAILY",
        scheduledTime: FIXED_DEFAULTS[type] ?? null,
        sortOrder: i,
      });
    }
  }
  await prisma.task.createMany({ data: fixedTasks });

  return prisma.weeklySchedule.findUnique({
    where: { id: schedule.id },
    include: { tasks: { orderBy: [{ dayIndex: "asc" }, { sortOrder: "asc" }] } },
  });
}
