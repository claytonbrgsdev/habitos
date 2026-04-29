"use client";

import { useState } from "react";
import { WeeklyCalendar, Task } from "@/components/calendar/WeeklyCalendar";

interface Schedule {
  id: string;
  weekStart: string;
  tasks: Task[];
}

interface Props {
  initialSchedule: Schedule | null;
  initialWeekStart: string;
}

export function CalendarClient({ initialSchedule, initialWeekStart }: Props) {
  const [weekStart, setWeekStart] = useState(initialWeekStart);

  return (
    <WeeklyCalendar
      initialSchedule={initialSchedule}
      weekStart={weekStart}
      onWeekChange={setWeekStart}
    />
  );
}
