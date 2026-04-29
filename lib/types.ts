export type Role = "PATIENT" | "THERAPIST";

export type FixedHabitType = "WAKE_UP" | "MED_1" | "MED_2" | "CAT_CARE" | "EMAIL_CHECK" | "JOB_APPLY" | "BEDTIME";

export const FIXED_HABIT_LABELS: Record<FixedHabitType, string> = {
  WAKE_UP: "Acordar",
  MED_1: "Medicação 1",
  MED_2: "Medicação 2",
  CAT_CARE: "Cuidar dos gatos",
  EMAIL_CHECK: "Checar e-mail e Linkedin",
  JOB_APPLY: "Aplicar para vagas",
  BEDTIME: "Dormir",
};

export const FIXED_HABIT_ORDER: FixedHabitType[] = [
  "WAKE_UP",
  "MED_1",
  "MED_2",
  "CAT_CARE",
  "EMAIL_CHECK",
  "JOB_APPLY",
  "BEDTIME",
];

export const DAY_NAMES = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export const DAY_NAMES_FULL = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
  "Domingo",
];

export type GoalStatus = "ACTIVE" | "PAUSED" | "ACHIEVED" | "ARCHIVED";

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  ACTIVE: "Em andamento",
  PAUSED: "Pausado",
  ACHIEVED: "Alcançado",
  ARCHIVED: "Arquivado",
};
