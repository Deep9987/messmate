# MessMate 🍛

**Cook for the students who are actually coming.**

MessMate is a full-stack web app for hostel and PG messes. Students skip meals in one tap, MessMate predicts how many students will eat each meal, and the mess manager sees exactly how much food to cook. Leftovers are logged after every meal, so the reduction in waste can be measured.

> BCA project · Next.js + Node.js (Express) + PostgreSQL · deployed on Vercel
>
> **Live:** https://messmate-lilac.vercel.app · **Code:** https://github.com/batramihir123/messmate

---

## 1. The problem

A hostel mess cooks for everyone on the register. On any given day many students skip a meal because they go home, eat outside or sleep through breakfast, and nobody tells the kitchen. The extra food is thrown away. The mess has no data on:

- how many students will actually come to a particular meal,
- which dishes students skip,
- how much food is being wasted.

## 2. The solution

| Who | What they do in MessMate |
|---|---|
| **Student** | Sees the menu, skips meals before a cutoff (with an optional reason), plans the whole week, shows a daily QR pass at the counter, rates meals |
| **Mess manager** | Sees the predicted headcount and how many kg to cook, with a step-by-step explanation; scans QR passes; logs leftovers; edits the weekly menu; marks exams and holidays; views waste, accuracy and dish popularity charts |

## 3. Features

- **One-tap opt-out** with cutoffs (breakfast: 10 PM the night before, lunch: 10 AM, dinner: 4 PM, all in IST)
- **Week planner**: skip any meal in the next 7 days
- **Explainable headcount prediction**: every number is broken down step by step (see section 5)
- **Recommended cooking quantity** in kg, and the saving compared with cooking for everyone
- **Daily rotating QR pass**: an HMAC-signed code that changes every day, so a screenshot from yesterday is rejected
- **Counter scanner**: uses the phone or laptop camera, with roll-number entry as a fallback. Detects duplicate check-ins and students who opted out
- **Leftover logging** after each meal
- **Dashboard**: waste trend before and after launch, predicted vs actual headcount, an attendance heatmap (weekday × meal), dish popularity, and student feedback
- **Mess calendar**: exams, holidays and fests automatically adjust predictions
- **Weekly menu editor**: changes apply to future meals
- **Student list** with a "planning score" (how many of their skipped meals they told the mess about)
- **JWT authentication** with two roles (student / manager) and bcrypt-hashed passwords
- **Self-seeding demo**: 200 students and 90 days of realistic history, created automatically on the first request

## 4. Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Charts / UI | Recharts, lucide-react icons, sonner toasts, SWR for data fetching |
| QR | `qrcode.react` (generate), `@yudiel/react-qr-scanner` (camera scanning) |
| Backend | Node.js, Express 5, TypeScript, Zod (input validation) |
| Auth | JSON Web Tokens + bcrypt |
| Database | PostgreSQL (Neon in production, PGlite locally), node-postgres (`pg`) with plain SQL |
| Hosting | Vercel (frontend and backend deployed together as Vercel Services) |

No paid APIs, no API keys and no AI credits are needed.

### Architecture

```
 Browser (student phone / manager laptop)
        │  HTTPS
        ▼
 ┌──────────────────────── Vercel ────────────────────────┐
 │  /           → web/     Next.js frontend (React pages)  │
 │  /api/*      → server/  Express REST API               │
 └───────────────────────────┬────────────────────────────┘
                             │ SQL (pg)
                             ▼
                    PostgreSQL (Neon)
```

### Folder structure

```
messmate/
├── vercel.json            # routes /api/* to the backend, everything else to the frontend
├── web/                   # Next.js frontend
│   └── src/
│       ├── app/           # pages: landing, login, register, student/*, manager/*
│       ├── components/    # UI kit, charts, app shell
│       └── lib/           # API client, auth context, date helpers
└── server/                # Express backend
    └── src/
        ├── index.ts       # Vercel entry (exports the app)
        ├── dev.ts         # local server on port 4000
        ├── app.ts         # Express app, middleware, error handling
        ├── routes/        # auth, student, manager, public
        └── lib/
            ├── db.ts          # PostgreSQL pool + schema (CREATE TABLE …)
            ├── predictor.ts   # the headcount prediction model
            ├── meals.ts       # meal sessions, history, keeping the demo fresh
            ├── analytics.ts   # waste, accuracy, heatmap, dish popularity
            ├── simulate.ts    # realistic student behaviour simulator (demo data)
            └── seed.ts        # creates the demo hostel
```

### Database schema

| Table | Purpose | Key columns |
|---|---|---|
| `users` | Students and the manager | `email` (unique), `password_hash`, `role`, `roll_no`, `room_no`, `diet`, `qr_secret` |
| `menu_template` | Weekly menu | PK (`day_of_week`, `meal_type`), `main_dish`, `items` |
| `meal_sessions` | One row per meal per day | unique (`date`, `meal_type`), `status`, `enrolled`, `predicted_count`, `cooked_kg`, `leftover_kg` |
| `opt_outs` | Student skipped a meal | PK (`user_id`, `session_id`), `reason` |
| `attendance` | QR check-ins | PK (`user_id`, `session_id`), `scanned_at` |
| `feedback` | Meal ratings | PK (`user_id`, `session_id`), `rating` 1–5, `comment` |
| `calendar_events` | Exams, holidays, fests | `start_date`, `end_date`, `factor` |
| `app_meta` | Settings such as the launch date | `key`, `value` |

The composite primary keys stop a student from opting out, checking in or rating the same meal twice.

## 5. How the prediction works

```
expected plates = (enrolled − opt-outs) × show-up rate × dish factor × event factor
```

1. **Opt-outs**: students who said they won't come. Before the cutoff, MessMate also expects the usual number of late opt-outs, based on the same weekdays in the past.
2. **Show-up rate**: of the students who did *not* opt out, the share who actually came. It is a **weighted moving average of the last 4 same weekdays** for that meal, with weights 4, 3, 2 and 1, so recent weeks count more. Exam and holiday days are excluded because they are not normal days.
3. **Dish factor**: if today's main dish differs from the dish served on those weekdays (because the menu changed), the prediction is adjusted by how popular each dish has been.
4. **Event factor**: set by the manager in the calendar (for example exams ×1.08, holiday ×0.35).
5. **Range**: ±1.5 standard deviations of the past show-up rates.
6. **Food to cook** = expected plates × kg per plate × 1.05 (a 5% safety buffer).

The model is deliberately simple and transparent: the manager can verify every number on the "Why this number?" panel. Accuracy is measured by **back-testing**: each completed meal stores what was predicted, and the dashboard compares it with the actual check-ins.

## 6. About the demo data

The demo hostel ("Sunrise Hostel Mess") is **simulated**, and the app says so on the landing page. `server/src/lib/simulate.ts` gives each of the 200 students their own habits (breakfast-skipper, weekend-goer, careful planner…) and gives every dish a hidden popularity. Attendance is then drawn randomly from those probabilities. The predictor has to discover these patterns from the data; it is never told them.

- Days −90 to −46: **before MessMate** (no opt-outs; the mess cooks for almost everyone)
- Days −45 to today: **with MessMate** (opt-outs and predictions)
- The demo keeps itself up to date: when a meal finishes and nobody scanned for it, it is filled in with simulated data, so the dashboard is never stale.
- Manager dashboard → **Reset demo** recreates everything, with the history ending today.
- For a real hostel set `DEMO_MODE=false`: only real check-ins are recorded.

### Demo accounts (password `demo1234`)

| Role | Email |
|---|---|
| Student (Aarav Sharma, roll no. HS23001) | `student@messmate.app` |
| Mess manager (Rajesh Kumar) | `manager@messmate.app` |

The end-to-end walkthroughs (register → skip a dinner → manager sees it under Meals → "why?" → Who skipped) also created students on the local database only, with the same password: **Meer Batra** (`meer.batra@student.messmate.app`, HS23201, B-204) and **Mihir Batra** (`mihir.batra@student.messmate.app`, HS23202, C-112). It disappears on `npm run seed` or when the local database restarts; just register again.

## 7. Run it on your computer

Requirements: **Node.js 20 or later**. Nothing else is needed: the database runs inside Node (PGlite).

```bash
npm run setup     # installs everything
npm run dev       # starts database (5433), API (4000) and website (3000)
```

Open http://localhost:3000. The first request creates the tables and the demo data automatically.

Other commands:

```bash
npm run seed                   # wipe and recreate demo data
npm --prefix server run typecheck
npm --prefix web run build
```

## 8. Deploy (free)

1. Push this folder to a GitHub repository.
2. On vercel.com: **Add New → Project → import the repo**. Keep the root directory as `/`; Vercel reads `vercel.json` and builds both `web` and `server`.
3. In the project: **Storage → Create Database → Neon (Postgres) → Free plan → connect to the project**. This adds `DATABASE_URL` automatically.
4. (Recommended) **Settings → Environment Variables**: add `JWT_SECRET` with any long random string.
5. Redeploy. Open the site: the first visit seeds the database, which takes a few seconds.

### How this copy is deployed

- Vercel project `messmate` (team `meme-35c6`), one deployment with two services: `web` (Next.js) on `/` and `server` (Express) on `/api`.
- Database: Neon Postgres `messmate-db`, added from the Vercel Marketplace (free plan). It provides `DATABASE_URL`.
- Deployments are made from this folder with the Vercel CLI: `npx vercel@latest deploy --prod`. The GitHub repo is not connected to the Vercel project, so a push does not deploy by itself. To turn that on, link a GitHub login to the Vercel account and run `vercel git connect`.

## 9. Suggested 5-minute demo for the viva

1. **Landing page**: the problem, the one-line formula, the live numbers.
2. **Log in as the student** → skip tonight's dinner with the reason "Going home" → open **Plan week** and skip a weekend meal → open **QR pass**.
3. **Log in as the manager** (another browser or a phone) → the dashboard shows tonight's prediction. Open **"Why this number?"** and walk through each step.
4. **Scan** → scan the student's QR from the other screen (or type `HS23001`) → "Checked in". Scan again to show duplicate detection.
5. **Dashboard charts**: waste down by about half after launch, predicted vs actual, the heatmap (Sunday breakfast is low, Sunday biryani lunch is high), dish popularity (Lauki and Upma are skipped).
6. **Menu**: add an "End-semester exams" event and show the prediction going up.

## 10. Possible viva questions

- **Why not machine learning?** With a few weeks of data per meal, a transparent weighted average is more reliable and *explainable*. The manager has to trust the number. The design leaves room to swap in a regression model later.
- **How do you stop QR misuse?** The code is `MM1.<id>.<date>.<HMAC-SHA256 signature>`. The signature uses a server secret plus a per-student secret, and the date must be today. It also has a live clock on screen and rejects duplicate scans.
- **How are passwords stored?** As bcrypt hashes; plain passwords are never stored. Sessions use a signed JWT (7-day expiry) sent in the `Authorization: Bearer` header.
- **How do you avoid double opt-outs or double scans?** With composite primary keys in PostgreSQL, and `ON CONFLICT` handling.
- **What happens after the cutoff?** The API rejects opt-out changes (`400`), and the UI locks the meal.
- **Timezones?** All meal times and cutoffs are calculated in IST (UTC+5:30), even though the server runs in UTC.
- **Why Next.js and Express separately?** It gives a clear separation between frontend and backend (a REST API that a mobile app could also use), while both still deploy as one project.

## 11. Future scope

- Push or WhatsApp reminders before each cutoff
- Ingredient-level planning (kg of rice, dal and vegetables) and purchase orders
- Monthly mess bill rebates for students who skip in advance
- Multiple hostels / messes under one admin
- A regression or gradient-boosting model once a semester of data exists
- An offline-first PWA for the counter scanner
