/** Shared helpers. All school-day logic uses Asia/Dhaka time. */

export const TIME_ZONE = "Asia/Dhaka";

/** Today's date in Dhaka as "YYYY-MM-DD". */
export function todayDhaka(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Current time in Dhaka as "HH:mm" (24h). */
export function timeDhaka(now = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
}

/** Weekday (0 = Sunday ... 6 = Saturday) for a "YYYY-MM-DD" date. */
export function weekdayOf(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export function isOffDay(
  dateStr: string,
  settings: { weeklyOffDays: number[]; holidays: string[] }
): boolean {
  return (
    settings.weeklyOffDays.includes(weekdayOf(dateStr)) ||
    settings.holidays.includes(dateStr)
  );
}

/** "08:15" -> minutes since midnight */
export function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatTime12h(t: string): string {
  const [hRaw, m] = t.split(":").map(Number);
  const suffix = hRaw >= 12 ? "PM" : "AM";
  const h = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

export function formatClock(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

/**
 * Generate a unique, human-readable student ID, e.g. STU-2026-K7QX4M.
 * The caller must check uniqueness against the database and retry.
 */
export function generateStudentId(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no confusing 0/O, 1/I/L
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const code = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  const year = todayDhaka().slice(0, 4);
  return `STU-${year}-${code}`;
}

/** QR payload: plain JSON so any scanner can read the student ID. */
export function qrPayload(studentId: string): string {
  return JSON.stringify({ type: "student-attendance", studentId });
}

/** Extract a student ID from scanned QR text (JSON payload or plain ID). */
export function parseScannedCode(text: string): string | null {
  const trimmed = text.trim();
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed.studentId === "string") {
      return parsed.studentId.trim();
    }
  } catch {
    // not JSON, fall through to plain-text handling
  }
  if (/^STU-\d{4}-[A-Z0-9]{6}$/i.test(trimmed)) return trimmed.toUpperCase();
  return null;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidTime(t: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}

export function isValidDateStr(d: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));
}

/** Max accepted picture data-URL length (~1.1 MB of base64). */
export const MAX_PICTURE_LENGTH = 1_500_000;

/**
 * Normalize a Bangladesh mobile number to +8801XXXXXXXXX.
 * Accepts 01XXXXXXXXX, 8801XXXXXXXXX, +8801XXXXXXXXX (spaces/dashes ignored).
 * Returns "" for empty input, null for an invalid number.
 */
export function normalizeBdPhone(raw: string): string | null {
  const digits = String(raw ?? "").replace(/[\s\-()]/g, "");
  if (!digits) return "";
  const m = digits.match(/^(?:\+?880|0)(1[3-9]\d{8})$/);
  return m ? `+880${m[1]}` : null;
}

/** +8801712345678 -> +88017*****678 (for notification log display) */
export function maskPhone(phone: string): string {
  if (!phone || phone.length < 8) return phone;
  return `${phone.slice(0, 6)}*****${phone.slice(-3)}`;
}

/** "08:05:32 AM, 27 Dec 2026" in Asia/Dhaka, with seconds. */
export function formatMessageTime(date: Date): string {
  const time = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true,
  }).format(date);
  const day = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE, day: "2-digit", month: "short", year: "numeric",
  }).format(date);
  return `${time}, ${day}`;
}
