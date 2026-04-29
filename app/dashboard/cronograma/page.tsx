import { prisma } from "@/lib/db";
import { format, startOfWeek } from "date-fns";
import { CalendarClient } from "./CalendarClient";

function getCurrentWeekStart() {
  const mon = startOfWeek(new Date(), { weekStartsOn: 1 });
  return format(mon, "yyyy-MM-dd");
}

export default async function CronogramaPage() {
  const weekStart = getCurrentWeekStart();

  let schedule = await prisma.weeklySchedule.findFirst({
    where: { weekStart },
    include: { tasks: { orderBy: [{ dayIndex: "asc" }, { sortOrder: "asc" }] } },
  });

  // If no schedule, return null — CalendarClient will create it via API
  const scheduleWithTasks = schedule ?? null;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-hidden min-h-0">
        <CalendarClient initialSchedule={scheduleWithTasks} initialWeekStart={weekStart} />
      </div>
    </div>
  );
}
