# Student Attendance System

A complete QR-based student attendance system for schools and colleges, built with **Next.js (App Router) + TypeScript + MongoDB (Mongoose) + Tailwind CSS**. Professional icons from `lucide-react`, no emojis, smooth transition animations throughout. The system starts completely empty — there is no demo or sample data anywhere.

## How it works

1. **Register your school** with school name, location, EIIN number, email and password. After registration you are **logged in automatically** and taken to the dashboard.
2. **Add students** class by class: name, class, group, roll, father name, mother name, parents/guardian mobile number (normal number for SMS), optional parent WhatsApp number, picture, gender, date of birth, blood group and address. Everything is saved on the server (MongoDB). Students can be **edited** and **deleted** any time.
3. When a student is added, a **unique student ID** (for example `STU-2026-K7QX4M`) is assigned automatically. That ID never changes, even after editing.
4. On the **Students page** you can search and filter by class/group. The list shows name, roll, father name and class, with two options per student:
   - **Show QR** — opens the QR code generated from the student ID. The QR can be **downloaded as a PNG**.
   - **ID Card** — creates a printable student ID card (photo, name, class, roll, father name, guardian phone, school name, EIIN and QR code). Print it or download the QR from there.
5. **Attendance by scanning:** when a student arrives at school, they show the ID card QR code to the camera on the **QR Scanner** page in **Entry (Present)** mode. The scan marks the student **present** for that day on the server and a **beep sound** plays. Scanning again the same day shows "Already Present" with a different beep — duplicates are impossible (unique database index per student per day).
6. **Leave (Exit) scanning:** after school, switch the scanner to **Leave (Exit)** mode and scan the ID card again. The leave time is saved, a beep plays, and the parent is messaged. Scanning leave twice shows "Already Left" with the leave time; scanning leave without an entry that day shows "No Entry Found Today". No duplicate messages are sent.
7. **Parent notifications:** on a successful entry and a successful leave scan, the parent automatically gets a message with the student name, roll, class and the exact time with seconds, for example: `Asad Blue Sky School and College: Rahim Uddin (Roll: 12, Class: 6) is Present at 08:05:32 AM, 27 Dec 2026.` and `... has Left school at 02:15:10 PM, 27 Dec 2026.` See the notification section below for WhatsApp vs SMS setup. Delivery status for every message is on the **Notifications** page.
8. **Attendance page** shows the full day report: present, late, left and absent (no entry scan = absent), with entry time, leave time, date/class/group filters and guardian phone numbers.
9. **Settings page:** school start time, **late cutoff time** (scans after it are marked Late), **weekly off days** and specific **holiday dates**. On off days the scanner shows a closed notice and attendance cannot be marked.
10. **Dashboard:** total students, classes, present/late/left/absent today, attendance rate, class-wise summary and recent scans.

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


## Parent notifications (WhatsApp / SMS)

### How the channel is chosen

When adding or editing a student there are two numbers:

- **Parents / Guardian Mobile Number** (required) — the normal number. Parent **SMS** goes here.
- **Parent WhatsApp Number** (optional) — fill it only if the parent uses WhatsApp on that number.

When an entry or leave scan succeeds, the system checks the student record:
**WhatsApp number present -> WhatsApp message; no WhatsApp number -> normal SMS.**
Numbers are saved in international format (`+8801XXXXXXXXX`); typing `01XXXXXXXXX` is fine.
Existing students keep working — without a WhatsApp number they simply get SMS.

Messages are sent **only** on a successful entry/leave, never on duplicate scans
("Already Present" / "Already Left") or errors. If the provider is not configured
or the provider fails, attendance still succeeds and the message is logged as
**skipped/failed** on the **Notifications** page. Entry and leave notifications
can be turned on/off separately in **Settings**, where there is also a
**test message** button (it sends a real message and can cost money when providers are live).

### WhatsApp provider choice

Set `WHATSAPP_PROVIDER` to choose how WhatsApp messages are sent:

- `gateway` — free unofficial gateway service on a school PC (below).
- `meta` — official Meta WhatsApp Cloud API, per-message cost (further below).

If `WHATSAPP_PROVIDER` is left empty, the gateway is used when its variables
are configured, otherwise Meta.

### WhatsApp setup option A (free gateway — unofficial, ban risk)

A separate small service, the **whatsapp-gateway** project, runs on a school
PC that stays on during school hours. It pairs with a WhatsApp number by QR
scan (WhatsApp > Linked Devices) and sends parent messages from that number
for free. The Vercel-hosted site reaches it through a free **Cloudflare
Tunnel**.

> **Ban risk:** this is WhatsApp Web automation, not an official API.
> WhatsApp can restrict or permanently ban the paired number. Always pair a
> **separate number**, never the school's main number or a personal number.
> If the number is banned, WhatsApp messages stop until a new number is
> paired; attendance itself keeps working.

1. On the school PC, set up and start the whatsapp-gateway service
   (`npm install`, set `GATEWAY_SECRET` in its `.env`, `npm start`), then open
   `http://localhost:8790`, unlock with the secret, and scan the QR code with
   the separate number's WhatsApp (Linked Devices). Full steps are in the
   gateway project's README.
2. Expose it with Cloudflare Tunnel: `cloudflared tunnel --url http://localhost:8790`
   for a quick test (address changes on restart), or a named tunnel with a
   permanent hostname such as `whatsapp.yourschool.edu.bd` for daily use.
3. Set environment variables here (and in Vercel):
   `WHATSAPP_PROVIDER=gateway`, `WHATSAPP_GATEWAY_URL=https://whatsapp.yourschool.edu.bd`,
   `WHATSAPP_GATEWAY_SECRET=` the same secret as the gateway's `GATEWAY_SECRET`.
4. Redeploy on Vercel, then use the Settings **Send Test** button.

The PC and tunnel must stay on during school hours; if they are off, messages
are logged as failed and attendance still succeeds.

### WhatsApp setup option B (Meta WhatsApp Cloud API — official)

The official API has no ban risk and needs no school PC, but Meta charges
per message:

1. Create a Meta developer app and a **WhatsApp Business Account** at developers.facebook.com, and add a dedicated business phone number (it cannot be a number already used in the normal WhatsApp app).
2. Copy the **access token** and **Phone Number ID** into environment variables:
   `WHATSAPP_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`.
3. **Cost:** Meta charges per delivered message. In Bangladesh, utility/authentication messages are roughly **US$0.0037 (about 0.46 taka)** per message and marketing about US$0.0732 (about 9 taka) — check Meta's current rate card, prices change. A payment method on the Meta account is required.
4. **Template (important):** outside the 24-hour window after a parent last messaged you, WhatsApp only allows pre-approved **template** messages; plain text will fail. Create and get approved a utility template with 6 body parameters, for example:
   `{{1}}: {{2}} (Roll: {{3}}, Class: {{4}}) is {{5}} at {{6}}.`
   ({{1}} school, {{2}} student, {{3}} roll, {{4}} class, {{5}} Present/Left, {{6}} time with seconds and date.)
   Then set `WHATSAPP_TEMPLATE_NAME` to the template name and `WHATSAPP_TEMPLATE_LANGUAGE` to its language code (for example `en` or `bn`). If no template name is set, the system sends plain text, which only works inside the 24-hour window.

### SMS setup (Bangladesh gateway)

SMS needs a paid gateway account — it is not free:

1. Open an account with a Bangladesh SMS gateway (the code is ready for the **BulkSMSBD-style** HTTP API), buy balance, and get an approved **Sender ID** (masking/non-masking as per BTRC rules).
2. Set environment variables: `SMS_API_KEY`, `SMS_SENDER_ID`, and optionally `SMS_API_URL` (default `https://bulksmsbd.net/api/smsapi`).
3. Typical cost is a fraction of a taka to about 1 taka per SMS depending on masking and volume — check your gateway's price list. The SMS sender code is isolated in `src/lib/notify.ts` (`sendSms`) so another provider can be swapped in easily.

### Vercel deployment for notifications

Add the same variables in **Vercel -> Project -> Settings -> Environment Variables**
(for the free gateway: `WHATSAPP_PROVIDER`, `WHATSAPP_GATEWAY_URL`,
`WHATSAPP_GATEWAY_SECRET`; for Meta: `WHATSAPP_ACCESS_TOKEN`,
`WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE_NAME`,
`WHATSAPP_TEMPLATE_LANGUAGE`; plus `SMS_API_KEY`, `SMS_SENDER_ID`, `SMS_API_URL`),
then **redeploy** — environment changes do not apply to the already-deployed site.
For the free gateway, `WHATSAPP_GATEWAY_URL` must be the public Cloudflare
Tunnel address of the school PC, not `localhost`.
MongoDB Atlas **Network Access** must still allow `0.0.0.0/0` for Vercel.
Never commit real keys to GitHub; `.env.local` is git-ignored.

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
      scanner/                Camera QR scanner, Entry/Leave modes, beep + camera selection
      notifications/          Parent message log (WhatsApp/SMS delivery status)
      attendance/             Daily present/late/left/absent report with entry + leave times
      settings/               School time, off days, holidays, parent notification toggles + test
    api/
      auth/                   register (auto-login), login, logout, me
      students/               list/search/filter, create, get, update, delete
      attendance/             daily report + scan endpoint
      settings/               get/update school settings
      dashboard/              overview statistics
  components/                 Sidebar layout pieces, student form, QR + ID card, UI
  lib/                        MongoDB connection, models, auth (JWT cookie), utils, notify.ts (WhatsApp/SMS)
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
