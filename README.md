# Student Attendance System

A complete QR-based student attendance system for schools and colleges, built with **Next.js (App Router) + TypeScript + MongoDB (Mongoose) + Tailwind CSS**. Professional icons from `lucide-react`, no emojis, smooth transition animations throughout. The system starts completely empty — there is no demo or sample data anywhere.

## How it works

1. **Register your school** with school name, location, EIIN number, email and password. After registration you are **logged in automatically** and taken to the dashboard.
2. **Add students** class by class: name, class, group, roll, father name, mother name, parents/guardian mobile number, picture, gender, date of birth, blood group and address. Everything is saved on the server (MongoDB). Students can be **edited** and **deleted** any time.
3. When a student is added, a **unique student ID** (for example `STU-2026-K7QX4M`) is assigned automatically. That ID never changes, even after editing.
4. On the **Students page** you can search and filter by class/group. The list shows name, roll, father name and class, with two options per student:
   - **Show QR** — opens the QR code generated from the student ID. The QR can be **downloaded as a PNG**.
   - **ID Card** — creates a printable student ID card (photo, name, class, roll, father name, guardian phone, school name, EIIN and QR code). Print it or download the QR from there.
5. **Attendance by scanning:** when a student arrives at school, they show the ID card QR code to the camera on the **QR Scanner** page. The scan marks the student **present** for that day on the server and a **beep sound** plays. Scanning again the same day shows "Already Present" with a different beep — duplicates are impossible (unique database index per student per day).
6. **Attendance page** shows the full day report: present, late and absent (no scan = absent), with date, class and group filters and guardian phone numbers.
7. **Settings page:** school start time, **late cutoff time** (scans after it are marked Late), **weekly off days** and specific **holiday dates**. On off days the scanner shows a closed notice and attendance cannot be marked.
8. **Dashboard:** total students, classes, present/late/absent today, attendance rate, class-wise summary and recent scans.

Every school account is fully separate: students, attendance and settings always belong to the logged-in school and never mix with another school.

## Color palette

The whole design uses one palette, defined in `tailwind.config.ts`:

| Role | Color | Hex |
| --- | --- | --- |
| Primary (actions, brand) | Deep Teal | `#0F766E` |
| Primary dark (hover) | Deep Teal Dark | `#115E59` |
| Primary soft (soft backgrounds) | Pale Teal | `#CCFBF1` |
| Ink (sidebar, headings, ID card) | Deep Navy | `#0B1220` |
| Background | Mist | `#F4F7F7` |
| Surface (cards) | White | `#FFFFFF` |
| Muted text | Slate | `#64748B` |
| Border | Light Slate | `#E2E8F0` |
| Success / Present | Green | `#15803D` |
| Warning / Late | Amber | `#D97706` |
| Danger / Absent | Red | `#DC2626` |
| Info | Blue | `#2563EB` |

Solid colors only, no gradients. Fonts: Plus Jakarta Sans for headings, Inter for body text.

## Setup

Requirements: Node.js 18.18+ and MongoDB (local install or free MongoDB Atlas cluster).

```bash
npm install
cp .env.example .env.local
```

Edit `.env.local`:

```env
# Local MongoDB:
MONGODB_URI=mongodb://127.0.0.1:27017/student-attendance
# Or MongoDB Atlas:
# MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/student-attendance

# Long random secret for login tokens:
# node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=your-long-random-secret
```

Run in development:

```bash
npm run dev
```

Open http://localhost:3000 — register your school and start adding students.

Production build:

```bash
npm run build
npm run start
```

## Camera options for the scanner

### Built-in / laptop camera
Open **Dashboard → QR Scanner**, press **Start Camera**, allow camera permission, and hold the ID card QR in front of the camera.

### External USB camera
1. Connect the external camera to the computer before opening the scanner page.
2. On the scanner page, use the **Select Camera** dropdown — the external camera appears in the list by its device name.
3. Select it (the scanner restarts on that camera automatically) and press **Start Camera** if needed.
4. If the camera does not appear, unplug/replug it, then reload the page and allow camera permission. Make sure no other app (Zoom, Meet, Camera app) is using it.

### Another mobile phone camera
The scanner page works in a mobile browser, so any phone can be the gate scanner:

1. Deploy the app (for example on Vercel) so it has an **HTTPS** address. Browsers only allow camera access on HTTPS or `localhost` — this is a browser security rule, so a plain `http://192.168.x.x` address on the phone will not get camera permission.
2. On the phone, open the deployed site, log in with the school account, and open **QR Scanner**.
3. Select the **back camera**, press **Start Camera**, and scan student ID cards at the gate. Attendance is saved to the same server instantly, and the dashboard on the computer shows it on refresh.

Tip: keep the scanner phone plugged into a charger at the gate and turn the beep sound on so the guard/teacher hears each successful scan.

## Project structure

```
src/
  app/
    page.tsx                  Redirects to /login or /dashboard
    login/  register/         School login and registration
    dashboard/
      page.tsx                Overview stats, class summary, recent scans
      students/               Search/filter list, Show QR, ID Card, edit, delete
      students/add/           Add student form
      students/[id]/edit/     Edit student form
      scanner/                Camera QR scanner with beep + camera selection
      attendance/             Daily present/late/absent report
      settings/               School time, late cutoff, off days, holidays
    api/
      auth/                   register (auto-login), login, logout, me
      students/               list/search/filter, create, get, update, delete
      attendance/             daily report + scan endpoint
      settings/               get/update school settings
      dashboard/              overview statistics
  components/                 Sidebar layout pieces, student form, QR + ID card, UI
  lib/                        MongoDB connection, models, auth (JWT cookie), utils
  middleware.ts               Protects /dashboard routes
```

## Tech notes

- **Auth:** passwords hashed with bcrypt; login session is a JWT in an httpOnly cookie; dashboard and API routes are guarded.
- **Student picture:** uploaded images are resized in the browser (max 480px JPEG) and stored as a data URL in MongoDB, with a server-side size guard — no separate file storage needed.
- **QR code:** generated with the `qrcode` package from the student ID; scanned with `html5-qrcode` (camera device selection included for external cameras).
- **Time zone:** school-day dates and late calculation use Asia/Dhaka time.
- **Double-scan protection:** a unique index on (school, student, date) guarantees one attendance record per student per day.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
