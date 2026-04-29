import dotenv from "dotenv";
dotenv.config({ path: ".env" });
dotenv.config({ path: ".env.local", override: true });

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { format, startOfWeek } from "date-fns";

const prisma = new PrismaClient();

// Always seeds the current week
const WEEK_START = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");

const FIXED_HABITS = [
  { fixedHabitType: "WAKE_UP",      title: "Hora de acordar",          sortOrder: 0 },
  { fixedHabitType: "MED_1",        title: "Medicação 1",              sortOrder: 1 },
  { fixedHabitType: "MED_2",        title: "Medicação 2",              sortOrder: 2 },
  { fixedHabitType: "CAT_CARE",     title: "Cuidar dos gatos",         sortOrder: 3 },
  { fixedHabitType: "EMAIL_CHECK",  title: "Checar e-mail e Linkedin", sortOrder: 4 },
  { fixedHabitType: "JOB_APPLY",    title: "Aplicar para vagas",       sortOrder: 5 },
  { fixedHabitType: "BEDTIME",      title: "Hora de dormir",           sortOrder: 6 },
];

const JOB_APPLY_DAYS = new Set([0, 2, 4]); // Mon, Wed, Fri

const SCHEDULED_TIMES: Partial<Record<string, string>> = {
  WAKE_UP:   "08:00",
  CAT_CARE:  "18:30",
  JOB_APPLY: "14:00",
  BEDTIME:   "23:00",
};

async function main() {
  const passwordHash = await bcrypt.hash("senha123", 12);

  // Default demo accounts — change credentials after first login
  await prisma.user.upsert({
    where: { email: "paciente@exemplo.com" },
    update: {},
    create: {
      email: "paciente@exemplo.com",
      passwordHash,
      name: "Paciente",
      role: "PATIENT",
    },
  });

  await prisma.user.upsert({
    where: { email: "terapeuta@exemplo.com" },
    update: {},
    create: {
      email: "terapeuta@exemplo.com",
      passwordHash,
      name: "Terapeuta",
      role: "THERAPIST",
    },
  });

  // Skip schedule creation if already exists for this week
  const existing = await prisma.weeklySchedule.findFirst({ where: { weekStart: WEEK_START } });
  if (existing) {
    console.log(`✓ Semana ${WEEK_START} já existe — pulando criação de tarefas.`);
    return;
  }

  const schedule = await prisma.weeklySchedule.create({ data: { weekStart: WEEK_START } });

  const tasks: {
    scheduleId: string;
    dayIndex: number;
    title: string;
    scheduledTime?: string;
    category?: string;
    isFixed: boolean;
    fixedHabitType?: string;
    repeatFreq?: string;
    sortOrder: number;
  }[] = [];

  for (let day = 0; day < 7; day++) {
    for (const habit of FIXED_HABITS) {
      if (habit.fixedHabitType === "JOB_APPLY" && !JOB_APPLY_DAYS.has(day)) continue;
      tasks.push({
        scheduleId: schedule.id,
        dayIndex: day,
        title: habit.title,
        scheduledTime: SCHEDULED_TIMES[habit.fixedHabitType] ?? undefined,
        isFixed: true,
        fixedHabitType: habit.fixedHabitType,
        repeatFreq: "DAILY",
        sortOrder: habit.sortOrder,
      });
    }
  }

  // Example custom task
  tasks.push({
    scheduleId: schedule.id,
    dayIndex: 3, // Thursday
    title: "Terapia",
    scheduledTime: "16:00",
    category: "Saúde",
    isFixed: false,
    sortOrder: 10,
  });

  await prisma.task.createMany({ data: tasks });

  // Example goal
  await prisma.goal.create({
    data: {
      title: "Exemplo de meta",
      description: "Esta é uma meta de exemplo. Edite ou remova no planejador.",
      status: "ACTIVE",
    },
  });

  console.log(`✓ Seed concluído para a semana ${WEEK_START}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
