"use client";

import { CheckCircle2, Clock3, XCircle, Inbox, Loader2, LogOut } from "lucide-react";
import type { AttendanceStatus } from "@/lib/types";

export function Avatar({
  name,
  picture,
  size = 40,
}: {
  name: string;
  picture?: string;
  size?: number;
}) {
  if (picture) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={picture}
        alt={name}
        width={size}
        height={size}
        className="shrink-0 rounded-full object-cover ring-2 ring-primary-soft"
        style={{ width: size, height: size }}
      />
    );
  }
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full bg-primary-soft font-display font-bold text-primary-dark"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      aria-label={name}
    >
      {initials || "?"}
    </div>
  );
}

export function StatusBadge({ status }: { status: AttendanceStatus }) {
  const map = {
    present: {
      label: "Present",
      classes: "bg-green-50 text-success ring-green-200",
      Icon: CheckCircle2,
    },
    late: {
      label: "Late",
      classes: "bg-amber-50 text-warning ring-amber-200",
      Icon: Clock3,
    },
    left: {
      label: "Left",
      classes: "bg-blue-50 text-info ring-blue-200",
      Icon: LogOut,
    },
    absent: {
      label: "Absent",
      classes: "bg-red-50 text-danger ring-red-200",
      Icon: XCircle,
    },
  } as const;
  const { label, classes, Icon } = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${classes}`}
    >
      <Icon size={13} strokeWidth={2.4} />
      {label}
    </span>
  );
}

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center animate-fade-in">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-faint text-primary">
        <Inbox size={30} strokeWidth={1.8} />
      </div>
      <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm font-medium text-muted">
      <Loader2 size={20} className="animate-spin text-primary" />
      {label}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger animate-fade-in">
      {message}
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-success animate-fade-in">
      {message}
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${wide ? "max-w-2xl" : "max-w-md"} max-h-[92vh] overflow-y-auto rounded-card bg-white shadow-pop animate-scale-in`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h3 className="font-display text-base font-bold text-ink">{title}</h3>
          <button
            onClick={onClose}
            className="icon-btn !h-8 !w-8"
            aria-label="Close"
          >
            <XCircle size={17} />
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
      </div>
    </div>
  );
}
