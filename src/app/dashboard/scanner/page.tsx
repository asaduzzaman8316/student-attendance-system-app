"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  ScanLine,
  CheckCircle2,
  Clock3,
  Info,
  XCircle,
  CalendarOff,
  Video,
  Smartphone,
  Volume2,
  VolumeX,
  LogIn,
  LogOut,
  MessageCircle,
  BellOff,
} from "lucide-react";
import { Avatar, ErrorBanner } from "@/components/ui";
import { formatClock, formatTime12h } from "@/lib/utils";
import type { StudentInfo } from "@/lib/types";

interface ScanResult {
  kind: "present" | "late" | "left" | "already" | "error";
  title: string;
  message: string;
  student?: StudentInfo;
  scannedAt?: string;
  notificationText?: string;
}

type ScanMode = "entry" | "leave";

function notificationText(n?: { status: string; channel: string }): string {
  if (!n) return "";
  const via = n.channel === "whatsapp" ? "WhatsApp" : "SMS";
  if (n.status === "sent") return `Parent notified via ${via}`;
  if (n.status === "failed") return `Parent message failed via ${via} - see Notifications page`;
  return "Parent notification not configured / skipped - see Settings";
}

interface CameraDevice {
  id: string;
  label: string;
}

/** Beep with WebAudio. Success = two short high beeps, already = one mid beep, error = low buzz. */
function beep(kind: "success" | "already" | "error") {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const tone = (freq: number, start: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.25, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + duration);
    };
    if (kind === "success") {
      tone(1046, 0, 0.14);
      tone(1568, 0.16, 0.22);
    } else if (kind === "already") {
      tone(784, 0, 0.2);
    } else {
      tone(220, 0, 0.35);
    }
    setTimeout(() => ctx.close().catch(() => {}), 800);
  } catch {
    // Audio not available; the on-screen result still shows.
  }
}

export default function ScannerPage() {
  const [cameras, setCameras] = useState<CameraDevice[]>([]);
  const [selectedCamera, setSelectedCamera] = useState("");
  const [running, setRunning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [history, setHistory] = useState<ScanResult[]>([]);
  const [soundOn, setSoundOn] = useState(true);
  const [mode, setMode] = useState<ScanMode>("entry");
  const [todayInfo, setTodayInfo] = useState<{
    date: string;
    isOffDay: boolean;
    lateAfterTime: string;
    present: number;
    late: number;
    absent: number;
    left: number;
    total: number;
  } | null>(null);

  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const lastScanRef = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  const busyRef = useRef(false);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const refreshToday = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard");
      if (!res.ok) return;
      const data = await res.json();
      setTodayInfo({
        date: data.date,
        isOffDay: data.isOffDay,
        lateAfterTime: data.lateAfterTime,
        present: data.stats.present,
        late: data.stats.late,
        absent: data.stats.absent,
        left: data.stats.left ?? 0,
        total: data.stats.totalStudents,
      });
    } catch {
      // keep previous info
    }
  }, []);

  useEffect(() => {
    refreshToday();
  }, [refreshToday]);

  const handleScan = useCallback(
    async (code: string) => {
      const now = Date.now();
      // Debounce: ignore the same code repeated within 3 seconds (per mode).
      const debounceKey = `${modeRef.current}:${code}`;
      if (lastScanRef.current.code === debounceKey && now - lastScanRef.current.at < 3000) return;
      if (busyRef.current) return;
      lastScanRef.current = { code: debounceKey, at: now };
      busyRef.current = true;

      try {
        const res = await fetch("/api/attendance/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, mode: modeRef.current }),
        });
        const data = await res.json().catch(() => ({}));

        let scanResult: ScanResult;
        if (data.result === "present" || data.result === "late") {
          scanResult = {
            kind: data.result,
            title: data.result === "present" ? "Attendance Successful" : "Marked Late",
            message: `${data.student.name} · Class ${data.student.className} · Roll ${data.student.roll}`,
            student: data.student,
            scannedAt: data.scannedAt,
            notificationText: notificationText(data.notification),
          };
          if (soundRef.current) beep("success");
        } else if (data.result === "left") {
          scanResult = {
            kind: "left",
            title: "Leave Successful",
            message: `${data.student.name} · Class ${data.student.className} · Roll ${data.student.roll} left at ${formatClock(data.checkOutAt)}.`,
            student: data.student,
            scannedAt: data.checkOutAt,
            notificationText: notificationText(data.notification),
          };
          if (soundRef.current) beep("success");
        } else if (data.result === "already_left") {
          scanResult = {
            kind: "already",
            title: "Already Left",
            message: `${data.student.name} already left school today at ${formatClock(data.checkOutAt)}.`,
            student: data.student,
            scannedAt: data.checkOutAt,
          };
          if (soundRef.current) beep("already");
        } else if (data.result === "already") {
          scanResult = {
            kind: "already",
            title: "Already Present",
            message: `${data.student.name} was already marked ${data.status} today at ${formatClock(data.scannedAt)}.${data.checkOutAt ? ` Left at ${formatClock(data.checkOutAt)}.` : ""}`,
            student: data.student,
            scannedAt: data.scannedAt,
          };
          if (soundRef.current) beep("already");
        } else {
          scanResult = {
            kind: "error",
            title:
data.result === "no_entry"
                ? "No Entry Found Today"
                : data.result === "off_day"
                  ? "School Off Day"
                : data.result === "not_found"
                  ? "Student Not Found"
                  : "Invalid QR Code",
            message: data.error || "Could not mark attendance for this QR code.",
            student: data.student,
          };
          if (soundRef.current) beep("error");
        }

        setResult(scanResult);
        setHistory((h) => [scanResult, ...h].slice(0, 12));
        refreshToday();
      } catch {
        const scanResult: ScanResult = {
          kind: "error",
          title: "Network Error",
          message: "Could not reach the server. Check the connection and scan again.",
        };
        setResult(scanResult);
        if (soundRef.current) beep("error");
      } finally {
        busyRef.current = false;
      }
    },
    [refreshToday]
  );

  const loadCameras = useCallback(async () => {
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const devices = await Html5Qrcode.getCameras();
      const list = devices.map((d, i) => ({
        id: d.id,
        label: d.label || `Camera ${i + 1}`,
      }));
      setCameras(list);
      if (list.length > 0) {
        // Prefer a back/rear camera on phones, otherwise the first camera
        // (an external USB camera usually appears in this list too).
        const rear = list.find((c) => /back|rear|environment/i.test(c.label));
        setSelectedCamera((prev) => prev || rear?.id || list[0].id);
      }
      return list;
    } catch {
      setCameraError(
        "Camera permission was denied or no camera was found. Allow camera access in the browser, connect the external camera, then press Start Camera again."
      );
      return [];
    }
  }, []);

  const startScanner = useCallback(async () => {
    setCameraError("");
    setStarting(true);
    try {
      let deviceId = selectedCamera;
      if (!deviceId) {
        const list = await loadCameras();
        deviceId = list[0]?.id ?? "";
      }
      if (!deviceId) {
        setStarting(false);
        return;
      }

      const { Html5Qrcode } = await import("html5-qrcode");
      const scanner = new Html5Qrcode("qr-reader", { verbose: false });
      scannerRef.current = scanner;
      await scanner.start(
        deviceId,
        { fps: 10, qrbox: { width: 260, height: 260 }, aspectRatio: 1.333 },
        (decodedText) => {
          handleScan(decodedText);
        },
        () => {
          // per-frame "no QR found" errors are expected, ignore them
        }
      );
      setRunning(true);
      // Refresh labels now that permission is granted (labels are hidden before).
      loadCameras();
    } catch {
      setCameraError(
        "Could not start the camera. Make sure no other app is using it, camera permission is allowed, and the page is opened on HTTPS or localhost."
      );
    } finally {
      setStarting(false);
    }
  }, [selectedCamera, loadCameras, handleScan]);

  const stopScanner = useCallback(async () => {
    try {
      await scannerRef.current?.stop();
      scannerRef.current?.clear();
    } catch {
      // already stopped
    }
    scannerRef.current = null;
    setRunning(false);
  }, []);

  // Restart when the user picks a different camera (e.g. external USB camera).
  const onCameraChange = async (deviceId: string) => {
    setSelectedCamera(deviceId);
    if (running) {
      await stopScanner();
      // startScanner reads selectedCamera state, so start with the new id directly
      setStarting(true);
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        const scanner = new Html5Qrcode("qr-reader", { verbose: false });
        scannerRef.current = scanner;
        await scanner.start(
          deviceId,
          { fps: 10, qrbox: { width: 260, height: 260 }, aspectRatio: 1.333 },
          (decodedText) => handleScan(decodedText),
          () => {}
        );
        setRunning(true);
      } catch {
        setCameraError("Could not start the selected camera.");
      } finally {
        setStarting(false);
      }
    }
  };

  useEffect(() => {
    loadCameras();
    return () => {
      scannerRef.current?.stop().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resultStyles = {
    present: "border-green-200 bg-green-50 text-success",
    late: "border-amber-200 bg-amber-50 text-warning",
    left: "border-blue-200 bg-blue-50 text-info",
    already: "border-blue-200 bg-blue-50 text-info",
    error: "border-red-200 bg-red-50 text-danger",
  } as const;
  const resultIcons = {
    present: CheckCircle2,
    late: Clock3,
    left: LogOut,
    already: Info,
    error: XCircle,
  } as const;

  return (
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
            QR Attendance Scanner
          </h1>
          <p className="mt-1 text-sm text-muted">
            Students show their ID card QR code to the camera. Attendance is
            saved on the server instantly with a beep sound.
          </p>
        </div>
        <button
          onClick={() => setSoundOn((s) => !s)}
          className="btn-secondary"
          aria-label={soundOn ? "Turn beep sound off" : "Turn beep sound on"}
        >
          {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
          Beep {soundOn ? "On" : "Off"}
        </button>
      </div>

      {/* Entry / Leave mode toggle */}
      <div className="card mt-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <p className="text-sm font-bold text-ink">Scan Mode:</p>
        <div className="grid flex-1 grid-cols-2 gap-2" role="tablist" aria-label="Scan mode">
          <button
            type="button"
            onClick={() => setMode("entry")}
            aria-pressed={mode === "entry"}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold ring-1 transition active:scale-[0.98] ${
              mode === "entry"
                ? "bg-primary text-white ring-primary"
                : "bg-white text-ink-soft ring-line hover:ring-primary/50 hover:text-primary"
            }`}
          >
            <LogIn size={18} /> Entry (Present)
          </button>
          <button
            type="button"
            onClick={() => setMode("leave")}
            aria-pressed={mode === "leave"}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold ring-1 transition active:scale-[0.98] ${
              mode === "leave"
                ? "bg-info text-white ring-info"
                : "bg-white text-ink-soft ring-line hover:ring-info/50 hover:text-info"
            }`}
          >
            <LogOut size={18} /> Leave (Exit)
          </button>
        </div>
        <p className="text-xs text-muted sm:max-w-[240px]">
          {mode === "entry"
            ? "Morning: scan ID cards to mark Present and message parents."
            : "After school: scan ID cards to mark Leave and message parents."}
        </p>
      </div>

      {todayInfo && (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: "Date", value: todayInfo.date },
            { label: "Present", value: todayInfo.present },
            { label: "Late", value: todayInfo.late },
            { label: "Absent", value: todayInfo.absent },
            { label: "Left", value: todayInfo.left },
          ].map((item) => (
            <div key={item.label} className="card px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-widest text-muted">{item.label}</p>
              <p className="mt-0.5 font-display text-lg font-extrabold text-ink">{item.value}</p>
            </div>
          ))}
        </div>
      )}

      {todayInfo?.isOffDay && (
        <div className="mt-4 flex items-center gap-3 rounded-card border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-800">
          <CalendarOff size={20} className="shrink-0" />
          Today is a school off day, so attendance scanning is closed. Change
          off days in Settings if the school is open today.
        </div>
      )}

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        {/* Camera panel */}
        <section className="card p-5">
          <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_auto]">
            <div>
              <label className="label" htmlFor="camera">
                <span className="inline-flex items-center gap-1.5">
                  <Video size={14} /> Select Camera
                </span>
              </label>
              <select
                id="camera"
                className="input"
                value={selectedCamera}
                onChange={(e) => onCameraChange(e.target.value)}
              >
                {cameras.length === 0 && <option value="">No camera found yet</option>}
                {cameras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-muted">
                External USB cameras appear in this list after connecting.
                On a phone, choose the back camera.
              </p>
            </div>
            <div className="flex items-end">
              {running ? (
                <button onClick={stopScanner} className="btn-danger w-full sm:w-auto">
                  <CameraOff size={17} /> Stop Camera
                </button>
              ) : (
                <button onClick={startScanner} disabled={starting} className="btn-primary w-full sm:w-auto">
                  <Camera size={17} />
                  {starting ? "Starting..." : "Start Camera"}
                </button>
              )}
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl bg-ink">
            <div id="qr-reader" className="aspect-[4/3] w-full" />
            {!running && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 text-teal-300">
                  <ScanLine size={32} />
                </span>
                <p className="font-display text-lg font-bold">Camera is off</p>
                <p className="max-w-sm text-sm text-slate-300">
                  Press Start Camera, then hold a student ID card QR code in
                  front of the camera.
                </p>
              </div>
            )}
            {running && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-[260px] w-[260px] max-w-[80%] rounded-2xl border-2 border-teal-300/90 shadow-[0_0_0_9999px_rgba(11,18,32,0.35)]" />
              </div>
            )}
          </div>

          <div className="mt-4">
            <ErrorBanner message={cameraError} />
          </div>

          <div className="mt-4 flex gap-3 rounded-xl bg-primary-faint p-4 text-[13px] leading-relaxed text-ink-soft">
            <Smartphone size={19} className="mt-0.5 shrink-0 text-primary" />
            <p>
              <strong>Using another mobile phone camera:</strong> open this
              scanner page on the phone browser, log in with the school
              account, and start the camera there. Camera access needs HTTPS
              (or localhost), so use the deployed HTTPS link on the phone.
              Late cutoff today:{" "}
              {todayInfo ? formatTime12h(todayInfo.lateAfterTime) : "--"}.
            </p>
          </div>
        </section>

        {/* Result + history */}
        <section className="space-y-4">
          {result ? (
            <div
              key={`${result.title}-${result.scannedAt ?? ""}-${history.length}`}
              className={`card border p-5 animate-scale-in ${resultStyles[result.kind]}`}
            >
              <div className="flex items-start gap-4">
                {result.student ? (
                  <Avatar name={result.student.name} picture={result.student.picture} size={58} />
                ) : (
                  <span className="flex h-[58px] w-[58px] items-center justify-center rounded-full bg-white/70">
                    {(() => {
                      const Icon = resultIcons[result.kind];
                      return <Icon size={28} />;
                    })()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-display text-lg font-extrabold">
                    {(() => {
                      const Icon = resultIcons[result.kind];
                      return <Icon size={20} />;
                    })()}
                    {result.title}
                  </p>
                  <p className="mt-1 text-sm font-medium opacity-90">{result.message}</p>
                  {result.notificationText && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-xs font-bold">
                      {result.notificationText.includes("notified") ? (
                        <MessageCircle size={13} />
                      ) : (
                        <BellOff size={13} />
                      )}
                      {result.notificationText}
                    </p>
                  )}
                  {result.student && (
                    <p className="mt-1 font-mono text-xs font-bold opacity-80">
                      {result.student.studentId}
                      {result.scannedAt ? ` · ${formatClock(result.scannedAt)}` : ""}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="card p-5 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-faint text-primary">
                <ScanLine size={26} />
              </span>
              <p className="mt-3 font-display font-bold text-ink">Waiting for first scan</p>
              <p className="mt-1 text-sm text-muted">
                The result of each scan will show here with a beep sound.
              </p>
            </div>
          )}

          <div className="card overflow-hidden">
            <h2 className="border-b border-line px-5 py-4 font-display text-base font-bold text-ink">
              Scans in This Session
            </h2>
            {history.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">
                No scans yet in this session.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {history.map((h, i) => {
                  const Icon = resultIcons[h.kind];
                  return (
                    <li key={i} className="flex items-center gap-3 px-5 py-3 animate-fade-in">
                      {h.student ? (
                        <Avatar name={h.student.name} picture={h.student.picture} size={36} />
                      ) : (
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-muted">
                          <Icon size={17} />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-ink">
                          {h.student?.name ?? h.title}
                        </p>
                        <p className="truncate text-xs text-muted">{h.message}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ${resultStyles[h.kind]}`}>
                        {h.kind === "error" ? "Failed" : h.kind === "already" ? "Already" : h.kind === "left" ? "Left" : h.kind}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
