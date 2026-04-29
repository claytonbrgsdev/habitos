# Hábitos

A full-stack habit and therapy tracking app built for use between a patient and their therapist. The patient manages a weekly schedule of habits and goals; the therapist reviews progress and adds clinical observations — all in one shared tool.

Built as a personal project and portfolio piece. Self-hostable, open source.

---

## Features

**Patient**
- Weekly calendar with daily habit tracking (morning / afternoon / evening periods)
- Fixed daily habits (wake-up, medication, bedtime) with target + actual time logging
- Custom tasks per day, editable inline
- Job application tracker — log applications (company, role, link, notes), requires ≥ 3 per session to mark task complete
- Dashboard with today's progress and weekly stats
- Goal tracking with weekly notes

**Therapist**
- Read patient weekly notes per goal
- Write clinical observations per goal per week
- Weekly task completion overview (Planejador)

**General**
- Role-based access (PATIENT / THERAPIST)
- Monochrome bold typography design
- Mobile-first (snap-scroll calendar, bottom navigation, iOS zoom-prevention)
- Day view and week view for the schedule

---

## Tech Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router, Server Components) |
| Language | TypeScript |
| Database | PostgreSQL via Prisma ORM |
| Auth | Custom JWT (jose) + httpOnly cookie |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Deployment | Vercel |

---

## Getting Started

### Prerequisites

- Node.js 20+
- A PostgreSQL database (recommended: [Neon](https://neon.tech) — free tier works)

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/habitos.git
cd habitos
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local` with your database credentials and a JWT secret:

```env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
JWT_SECRET="a-random-string-of-at-least-32-characters"
```

> **Neon setup**: Create a project at [neon.tech](https://neon.tech) → copy the pooled connection string as `DATABASE_URL` and the direct connection string as `DIRECT_URL`.
>
> To generate a secure JWT secret: `openssl rand -base64 32`

### 3. Run database migrations

```bash
npx prisma migrate deploy
```

### 4. Seed demo data

```bash
npm run seed
```

This creates two demo accounts for the current week:

| Role | Email | Password |
|---|---|---|
| Patient | `paciente@exemplo.com` | `senha123` |
| Therapist | `terapeuta@exemplo.com` | `senha123` |

> Change these credentials after first login via **Configurações**.

### 5. Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Deploy to Vercel

1. Push this repo to GitHub
2. Import the project at [vercel.com/new](https://vercel.com/new)
3. Add the three environment variables from `.env.example` in the Vercel dashboard
4. Deploy — migrations and Prisma client generation run automatically via the build script

---

## Customising Fixed Habits

The app ships with these fixed daily habits (defined in `lib/types.ts`):

| Key | Label | Days |
|---|---|---|
| `WAKE_UP` | Hora de acordar | All |
| `MED_1` | Medicação 1 | All |
| `MED_2` | Medicação 2 | All |
| `CAT_CARE` | Cuidar dos gatos | All |
| `EMAIL_CHECK` | Checar e-mail e Linkedin | All |
| `JOB_APPLY` | Aplicar para vagas | Mon / Wed / Fri |
| `BEDTIME` | Hora de dormir | All |

To add, remove, or rename habits: update `FixedHabitType` and `FIXED_HABIT_LABELS` in `lib/types.ts`, then update `lib/schedule.ts` for default times and day restrictions.

---

## Project Structure

```
app/
  api/           # REST API routes (tarefas, semanas, vagas, metas, auth)
  dashboard/     # Patient + therapist views
    cronograma/  # Weekly/daily calendar
    metas/       # Goals (patient)
    planejador/  # Planner (therapist)
    vagas/       # Job applications tracker
components/
  calendar/      # WeeklyCalendar, DayColumn, DailyView, TaskCard
  layout/        # Sidebar, BottomNav
lib/
  auth.ts        # JWT session helpers
  db.ts          # Prisma client singleton
  periods.ts     # Morning/afternoon/evening grouping logic
  schedule.ts    # Week schedule creation (shared by API + dashboard)
  types.ts       # Shared TypeScript types and constants
prisma/
  schema.prisma  # Database schema
  seed.ts        # Demo data seed
```

---

## License

MIT
