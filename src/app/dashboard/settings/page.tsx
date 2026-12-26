"use client";

import { useEffect, useState } from "react";
import {
  Clock3,
  CalendarOff,
  Plus,
  Trash2,
  Save,
  Loader2,
  Building2,
  CalendarDays,
  Bell,
  MessageCircle,
  Phone,
  Send,
  CheckCircle2,
  BellOff,
} from "lucide-react";
import { LoadingState, ErrorBanner, SuccessBanner } from "@/components/ui";
import { DAY_NAMES, formatTime12h } from "@/lib/utils";
import type { SchoolInfo } from "@/lib/types";

export default function SettingsPage() {
  const [school, setSchool] = useState<SchoolInfo | null>(null);
  const [schoolStartTime, setSchoolStartTime] = useState("08:00");
  const [lateAfterTime, setLateAfterTime] = useState("08:15");
  const [weeklyOffDays, setWeeklyOffDays] = useState<number[]>([5, 6]);
  const [holidays, setHolidays] = useState<string[]>([]);
  const [newHoliday, setNewHoliday] = useState("");
  const [notifyEntry, setNotifyEntry] = useState(true);
  const [notifyLeave, setNotifyLeave] = useState(true);
  const [providers, setProviders] = useState<{
    whatsappProvider: "gateway" | "meta";
    whatsappGatewayConfigured: boolean;
    whatsappMetaConfigured: boolean;
    whatsappConfigured: boolean;
    whatsappTemplateConfigured: boolean;
    smsConfigured: boolean;
  } | null>(null);
  const [testPhone, setTestPhone] = useState("");
  const [testWhatsapp, setTestWhatsapp] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(data.error || "Could not load settings.");
        const s: SchoolInfo = data.school;
        setSchool(s);
        setSchoolStartTime(s.settings.schoolStartTime);
        setLateAfterTime(s.settings.lateAfterTime);
        setWeeklyOffDays(s.settings.weeklyOffDays);
        setHolidays(s.settings.holidays);
        setNotifyEntry(s.settings.notifyEntry ?? true);
        setNotifyLeave(s.settings.notifyLeave ?? true);
        if (data.providers) setProviders(data.providers);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Could not load settings.")
      )
      .finally(() => setLoading(false));
  }, []);

  function toggleDay(day: number) {
    setWeeklyOffDays((days) =>
      days.includes(day) ? days.filter((d) => d !== day) : [...days, day].sort()
    );
    setSuccess("");
  }

  function addHoliday() {
    if (!newHoliday) return;
    if (holidays.includes(newHoliday)) {
      setError("That holiday date is already added.");
      return;
    }
    setHolidays((h) => [...h, newHoliday].sort());
    setNewHoliday("");
    setError("");
    setSuccess("");
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolStartTime,
          lateAfterTime,
          weeklyOffDays,
          holidays,
          notifyEntry,
          notifyLeave,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save settings.");
      setSchool(data.school);
      if (data.providers) setProviders(data.providers);
      setSuccess("Settings saved. The scanner will use the new time and off days from now on.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function sendTest() {
    setError("");
    setTestResult("");
    setTesting(true);
    try {
      const res = await fetch("/api/settings/test-notification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guardianPhone: testPhone, whatsappPhone: testWhatsapp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not send the test message.");
      const n = data.notification;
      const via = n.channel === "whatsapp" ? "WhatsApp" : "SMS";
      setTestResult(
        n.status === "sent"
          ? `Test message sent via ${via}. Check the phone.`
          : n.status === "skipped"
            ? `Test message skipped via ${via}: ${n.detail}`
            : `Test message failed via ${via}: ${n.detail}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the test message.");
    } finally {
      setTesting(false);
    }
  }

  if (loading) {
    return (
      <div className="card">
        <LoadingState label="Loading settings..." />
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">Settings</h1>
      <p className="mt-1 text-sm text-muted">
        Set the school time, late cutoff and off days. The QR scanner uses
        these settings to mark present, late, or closed.
      </p>

      {school && (
        <div className="card mt-6 flex flex-wrap items-center gap-4 p-5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-faint text-primary">
            <Building2 size={24} />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-extrabold text-ink">{school.name}</p>
            <p className="text-sm text-muted">
              {school.location} · EIIN {school.eiin} · {school.email}
            </p>
          </div>
        </div>
      )}

      <form onSubmit={onSave} className="mt-4 space-y-4">
        <ErrorBanner message={error} />
        <SuccessBanner message={success} />

        {/* School time */}
        <section className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
            <Clock3 size={19} className="text-primary" />
            School Time
          </h2>
          <p className="mt-1 text-sm text-muted">
            Students who scan after the late cutoff are marked{" "}
            <strong className="text-warning">Late</strong> instead of Present.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="start">School Start Time</label>
              <input id="start" type="time" required className="input"
                value={schoolStartTime}
                onChange={(e) => { setSchoolStartTime(e.target.value); setSuccess(""); }} />
              <p className="mt-1.5 text-xs text-muted">{formatTime12h(schoolStartTime)}</p>
            </div>
            <div>
              <label className="label" htmlFor="late">Late After (cutoff)</label>
              <input id="late" type="time" required className="input"
                value={lateAfterTime}
                onChange={(e) => { setLateAfterTime(e.target.value); setSuccess(""); }} />
              <p className="mt-1.5 text-xs text-muted">
                Scans after {formatTime12h(lateAfterTime)} count as late.
              </p>
            </div>
          </div>
        </section>

        {/* Weekly off days */}
        <section className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
            <CalendarOff size={19} className="text-primary" />
            Weekly Off Days
          </h2>
          <p className="mt-1 text-sm text-muted">
            On off days the scanner shows a closed notice and attendance
            cannot be marked.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {DAY_NAMES.map((name, day) => {
              const active = weeklyOffDays.includes(day);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => toggleDay(day)}
                  aria-pressed={active}
                  className={`rounded-xl px-4 py-2.5 text-sm font-bold ring-1 transition active:scale-95 ${
                    active
                      ? "bg-primary text-white ring-primary"
                      : "bg-white text-ink-soft ring-line hover:ring-primary/50 hover:text-primary"
                  }`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </section>

        {/* Holidays */}
        <section className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
            <CalendarDays size={19} className="text-primary" />
            Holiday Dates
          </h2>
          <p className="mt-1 text-sm text-muted">
            Add specific holidays such as Eid, Puja or national days.
            Attendance stays closed on these dates.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <input type="date" className="input w-auto" value={newHoliday}
              onChange={(e) => setNewHoliday(e.target.value)} />
            <button type="button" onClick={addHoliday} disabled={!newHoliday} className="btn-secondary">
              <Plus size={16} /> Add Holiday
            </button>
          </div>
          {holidays.length === 0 ? (
            <p className="mt-4 text-sm text-muted">No holiday dates added yet.</p>
          ) : (
            <ul className="mt-4 flex flex-wrap gap-2.5">
              {holidays.map((h) => (
                <li key={h} className="flex items-center gap-2 rounded-xl bg-primary-faint py-2 pl-3.5 pr-2 text-sm font-bold text-primary-dark animate-scale-in">
                  {h}
                  <button
                    type="button"
                    onClick={() => { setHolidays((list) => list.filter((x) => x !== h)); setSuccess(""); }}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-muted hover:bg-red-50 hover:text-danger"
                    aria-label={`Remove holiday ${h}`}
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Parent notifications */}
        <section className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-ink">
            <Bell size={19} className="text-primary" />
            Parent Notifications
          </h2>
          <p className="mt-1 text-sm text-muted">
            On a successful entry or leave scan, the parent gets a message with
            the student name, roll and exact time. If the student has a parent
            WhatsApp number, the message goes to WhatsApp; otherwise it goes
            by normal SMS. Provider keys are set in environment variables
            (see README) - they are never shown here.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[
              {
                label: "Entry notifications",
                desc: "Message parent when the student is marked Present",
                value: notifyEntry,
                set: setNotifyEntry,
              },
              {
                label: "Leave notifications",
                desc: "Message parent when the student leaves school",
                value: notifyLeave,
                set: setNotifyLeave,
              },
            ].map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => { t.set(!t.value); setSuccess(""); }}
                aria-pressed={t.value}
                className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left ring-1 transition active:scale-[0.99] ${
                  t.value ? "bg-primary-faint ring-primary/40" : "bg-white ring-line"
                }`}
              >
                <span>
                  <span className="block text-sm font-bold text-ink">{t.label}</span>
                  <span className="mt-0.5 block text-xs text-muted">{t.desc}</span>
                </span>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${t.value ? "bg-primary text-white" : "bg-slate-100 text-muted"}`}>
                  {t.value ? "ON" : "OFF"}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-line">
              <MessageCircle size={19} className="shrink-0 text-success" />
              <div className="text-sm">
                <p className="font-bold text-ink">WhatsApp provider</p>
                <p className="text-xs text-muted">
                  {providers?.whatsappProvider === "gateway"
                    ? providers.whatsappGatewayConfigured
                      ? "Configured - free gateway on school PC (unofficial, ban risk)"
                      : "Free gateway selected but not configured - set WHATSAPP_GATEWAY_URL and WHATSAPP_GATEWAY_SECRET"
                    : providers?.whatsappConfigured
                      ? providers.whatsappTemplateConfigured
                        ? "Configured - Meta API, with approved template"
                        : "Configured - Meta API (text messages; add a template for outside 24h)"
                      : "Not configured - set WHATSAPP_PROVIDER plus gateway or Meta API variables"}
                </p>
              </div>
              {providers?.whatsappConfigured ? (
                <CheckCircle2 size={18} className="ml-auto shrink-0 text-success" />
              ) : (
                <BellOff size={18} className="ml-auto shrink-0 text-muted" />
              )}
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-line">
              <Phone size={19} className="shrink-0 text-primary" />
              <div className="text-sm">
                <p className="font-bold text-ink">SMS provider</p>
                <p className="text-xs text-muted">
                  {providers?.smsConfigured
                    ? "Configured"
                    : "Not configured - set SMS_API_KEY and SMS_SENDER_ID"}
                </p>
              </div>
              {providers?.smsConfigured ? (
                <CheckCircle2 size={18} className="ml-auto shrink-0 text-success" />
              ) : (
                <BellOff size={18} className="ml-auto shrink-0 text-muted" />
              )}
            </div>
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <p className="text-sm font-bold text-ink">Send a test message</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Uses the same channel logic: WhatsApp number filled = WhatsApp,
              otherwise SMS. If providers are live this sends a real message
              and can cost money.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <input className="input" placeholder="Normal mobile 01XXXXXXXXX"
                value={testPhone} onChange={(e) => setTestPhone(e.target.value)} inputMode="tel" />
              <input className="input" placeholder="WhatsApp number (optional)"
                value={testWhatsapp} onChange={(e) => setTestWhatsapp(e.target.value)} inputMode="tel" />
              <button type="button" onClick={sendTest} disabled={testing || (!testPhone && !testWhatsapp)} className="btn-secondary">
                {testing ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                Send Test
              </button>
            </div>
            {testResult && (
              <p className="mt-3 rounded-xl bg-primary-faint px-4 py-3 text-sm font-medium text-primary-dark animate-fade-in">
                {testResult}
              </p>
            )}
          </div>
        </section>

        <button type="submit" disabled={saving} className="btn-primary px-6 py-3">
          {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
          Save Settings
        </button>
      </form>
    </div>
  );
}
