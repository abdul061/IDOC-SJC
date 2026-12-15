# IDOC – Academic Management, Timetable Rotation & Admin Portal Documentation

## 1. Admin Provisioning Procedure

Administrator accounts cannot be self-registered through `/api/auth/register`. Provision an administrator directly on the backend using the CLI script:

```bash
cd IDOC-BACKEND-main
npm run create-admin -- --name "Institution Admin" --email "admin@institution.edu" --password "StrongPassword123!"
```

Alternatively, pass `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` as environment variables or enter them interactively when prompted.
- Minimum password length: 8 characters (hashed with `bcryptjs`, cost 12).
- Existing non-admin accounts are never silently elevated.

---

## 2. Environment Variables

Existing `.env` and `.env.example` configurations remain intact. Optional additions:

- **`CORS_ORIGIN`** *(Backend, optional)*: Comma-separated list of additional allowed CORS origins (in addition to `https://idoc-sjc.onrender.com`, `http://localhost:3000`, and `http://127.0.0.1:3000`).
- **`ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD`** *(CLI provisioning only, optional)*: Used when running `npm run create-admin` non-interactively.

---

## 3. API Endpoints

All `/api/academic/*` routes require a valid JWT `Authorization: Bearer <token>`.

### Admin-Only Endpoints (`role === "admin"`)
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/academic/day-order-settings` | Fetch active and all academic-year day-order configurations |
| `POST` / `PUT` | `/api/academic/day-order-settings` | Create/update day-order configuration (`academicYear`, `startingDate`, `startingDayOrder` 1–6, `totalDayOrders`, `isActive`) |
| `GET` | `/api/academic/day-order-preview` | Preview derived rotation sequence (including skipped holidays) using the real backend algorithm |
| `GET` | `/api/academic/admin/stats` | Real-time admin dashboard stats (working days, holidays, upcoming events, current day order, status) |
| `POST` | `/api/academic/calendar/entries` | Create an authoritative institutional calendar entry (`WORKING`, `HOLIDAY`, `SPECIAL_WORKING`) |
| `PUT` / `PATCH` | `/api/academic/calendar/entries/:id` | Update an existing institutional calendar entry |
| `DELETE` | `/api/academic/calendar/entries/:id` | Cancel/delete an institutional calendar entry (reverts date to default working-week policy) |
| `PUT` | `/api/academic/calendar/working-weekdays` | Configure normal working weekdays (`0`–`6`) without overriding explicit date entries |

### Shared Read Endpoints (Admin, HOD, Staff, Student)
| Method | Path | Description |
|---|---|---|
| `GET` | `/api/academic/day-order` | Get authoritative day order & working status for a date (`YYYY-MM-DD`, defaults to today IST) |
| `GET` | `/api/academic/academic-calendar-by-date` | Get full institutional calendar details for a date |
| `GET` | `/api/academic-calendar-by-date` | Root `/api` alias for date lookup |
| `GET` | `/api/academic/calendar/month` | Monthly calendar grid with derived day orders, statuses, and event metadata |
| `GET` | `/api/academic/calendar/events` | Upcoming holidays, special working days, and academic events |
| `GET` | `/api/academic/today-timetable` | Role-scoped today's timetable for the active day order (returns `"No regular classes today."` on holidays) |
| `GET` | `/api/auth/me` | Fetch the authenticated user's profile (`id`, `name`, `email`, `role`) |

---

## 4. Database Model Changes

- **`DayOrderSettings`** (`IDOC-BACKEND-main/src/models/DayOrderSettings.js`):
  - Fixed `{ timestamps: true }`.
  - Added `startingDateKey` (`YYYY-MM-DD`) and `updatedBy`.
  - Enforced integer validation for `startingDayOrder` (1–6) and `totalDayOrders` (default `6`), unique index on `academicYear`, and index on `{ isActive: 1, updatedAt: -1 }`.
- **`CalendarException`** (`IDOC-BACKEND-main/src/models/CalendarException.js`):
  - Added `dateKey` (`YYYY-MM-DD`), `status` (`"WORKING" | "HOLIDAY" | "SPECIAL_WORKING"`), `eventName`, `holidayName`, `reason`, `category`, and `updatedBy`.
  - Added `"working-day"` to `kind` enum and a partial unique index on `{ calendar: 1, dateKey: 1, section: 1 }` where `cancelledAt: null`.
- **`Timetable`** (`IDOC-BACKEND-main/src/models/Timetable.js`):
  - Added optional `dayOrder` (`1`–`6`) to `entrySchema` while preserving `weekday` (`0`–`6`) for backward compatibility with existing records.

---

## 5. Academic Calendar Setup & Day-Order Initialization

1. Sign in at `/admin/login` with a provisioned administrator account.
2. Open **Academic Calendar** (`/admin/academic-calendar`) to review or configure the normal working weekdays (e.g., Monday–Friday or Monday–Saturday; Sundays are not silently excluded if enabled).
3. Click any date on the calendar (or use the quick-entry form) to declare `HOLIDAY`, `SPECIAL_WORKING`, or `WORKING` entries with holiday/event names, reasons, and descriptions.
4. Open **Day Order Settings** (`/admin/day-order-settings`):
   - Select the academic year (e.g., `2026-2027`).
   - Pick a valid working starting date (e.g., `2026-12-15`).
   - Choose the starting day order (`1`–`6`).
   - Click **Preview Rotation** to verify holidays are skipped and Day Order 6 wraps back to Day Order 1.
   - Click **Save Configuration**.
5. All dates are normalized in `Asia/Kolkata` (`YYYY-MM-DD`) and day orders are derived dynamically on the backend (`dayOrder = ((startingDayOrder - 1 + workingDaysElapsed) % 6) + 1`), ensuring retroactive calendar edits immediately recalculate all future day orders.

---

## 6. Frontend Routes

- `/admin/login` — Administrator sign-in portal
- `/admin/dashboard` — Admin overview, stats, quick holiday/event creation, announcements
- `/admin/academic-calendar` — Interactive institutional calendar, date editor, working-weekday policy
- `/admin/day-order-settings` — Six-day rotation configuration & 14-day backend preview
- `/student` & `/student/timetable` — Student welcome, current day order, class-specific today's timetable, read-only calendar, upcoming events
- `/staff` & `/staff/timetable` — Faculty current day order, isolated own teaching timetable, read-only calendar
- `/hod`, `/hod/timetable`, `/hod/timetable/working-days` — HOD department overview, Day Order 1–6 class timetable editor, read-only institutional calendar

---

## 7. Role Permissions Matrix

| Feature | Admin | HOD | Faculty | Student |
|---|---|---|---|---|
| View academic calendar & day order | Yes | Yes | Yes | Yes |
| View own / permitted timetable | Yes | Department | Own entries | Own class |
| Edit institution calendar / holidays / working days | Yes | No | No | No |
| Change day-order settings | Yes | No | No | No |
| Manage department timetables & announcements | Yes | Department | Assigned classes (draft) | No |

---

## 8. Migration & Deployment Notes

- **Migration**: Existing `AcademicCalendar`, `CalendarException`, `DayOrderSettings`, and `Timetable` documents remain fully compatible. Legacy `CalendarException` records without `dateKey` or `status` are automatically normalized at read time from `date` (in `Asia/Kolkata`) and `kind`.
- **Deployment**: Existing `next.config.ts`, `server.js` Vercel serverless export, and `.env` structures are preserved. Do not commit `.env` files or secrets.
