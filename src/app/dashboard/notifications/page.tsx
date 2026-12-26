"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  XCircle,
  BellOff,
  MessageCircle,
  Phone,
  RefreshCw,
  Settings,
} from "lucide-react";
import { LoadingState, ErrorBanner, EmptyState } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";
import type { NotificationInfo } from "@/lib/types";

const STATUS = {
  sent: { label: "Sent", classes: "bg-green-50 text-success ring-green-200", Icon: CheckCircle2 },
  failed: { label: "Failed", classes: "bg-red-50 text-danger ring-red-200", Icon: XCircle },
  skipped: { label: "Skipped", classes: "bg-slate-100 text-muted ring-slate-200", Icon: BellOff },
} as const;

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not load notifications.");
      setItems(data.notifications ?? []);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            Parent Notifications
          </h1>
          <p className="mt-1 text-sm text-muted">
            Entry and leave messages sent to parents. If a student has a parent
            WhatsApp number the message goes to WhatsApp, otherwise by SMS.
          </p>
        </div>
        <div className="flex gap-2.5">
          <Link href="/dashboard/settings" className="btn-secondary">
            <Settings size={16} /> Notification Settings
          </Link>
          <button onClick={load} className="btn-secondary">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="mt-4">
        <ErrorBanner message={error} />
      </div>

      <div className="card mt-4 overflow-hidden">
        {loading && items.length === 0 ? (
          <LoadingState label="Loading notifications..." />
        ) : items.length === 0 ? (
          <EmptyState
            title="No parent messages yet"
            message="When a student scans for entry or leave, the parent message and its delivery status will appear here. Configure WhatsApp or SMS in Settings and environment variables first."
            action={
              <Link href="/dashboard/settings" className="btn-primary">
                <Bell size={16} /> Open Settings
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-primary-faint/70 text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3.5 font-bold">Time</th>
                  <th className="px-4 py-3.5 font-bold">Student</th>
                  <th className="px-4 py-3.5 font-bold">Type</th>
                  <th className="px-4 py-3.5 font-bold">Channel</th>
                  <th className="px-4 py-3.5 font-bold">Message</th>
                  <th className="px-5 py-3.5 font-bold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((n) => {
                  const st = STATUS[n.status];
                  return (
                    <tr key={n.id} className="transition hover:bg-primary-faint/50">
                      <td className="whitespace-nowrap px-5 py-3.5 font-medium text-ink-soft">
                        {formatDateTime(n.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-ink">{n.studentName || "Test message"}</p>
                        {n.studentId && (
                          <p className="font-mono text-xs font-semibold text-primary-dark">{n.studentId}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-semibold capitalize text-ink-soft">{n.type}</td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1.5 font-medium text-ink-soft">
                          {n.channel === "whatsapp" ? (
                            <MessageCircle size={14} className="text-success" />
                          ) : (
                            <Phone size={14} className="text-primary" />
                          )}
                          {n.channel === "whatsapp" ? "WhatsApp" : "SMS"}
                        </span>
                        <p className="mt-0.5 text-xs text-muted">{n.to}</p>
                      </td>
                      <td className="max-w-[340px] px-4 py-3.5 text-ink-soft">
                        <p>{n.message}</p>
                        {n.detail && <p className="mt-1 text-xs text-muted">{n.detail}</p>}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${st.classes}`}>
                          <st.Icon size={13} strokeWidth={2.4} />
                          {st.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
