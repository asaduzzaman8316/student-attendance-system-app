"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, Printer, GraduationCap, Phone } from "lucide-react";
import { Modal, Avatar } from "./ui";
import type { StudentInfo, SchoolInfo } from "@/lib/types";
import { qrPayload } from "@/lib/utils";

/** Generate a QR PNG data URL for a student ID. */
export function useQrDataUrl(studentId: string, size = 512): string {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(qrPayload(studentId), {
      width: size,
      margin: 2,
      color: { dark: "#0B1220", light: "#FFFFFF" },
      errorCorrectionLevel: "M",
    })
      .then((dataUrl) => {
        if (!cancelled) setUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setUrl("");
      });
    return () => {
      cancelled = true;
    };
  }, [studentId, size]);
  return url;
}

export function QrModal({
  student,
  onClose,
}: {
  student: StudentInfo;
  onClose: () => void;
}) {
  const qrUrl = useQrDataUrl(student.studentId, 720);

  function download() {
    if (!qrUrl) return;
    const a = document.createElement("a");
    a.href = qrUrl;
    a.download = `${student.studentId}-qr.png`;
    a.click();
  }

  return (
    <Modal title="Student QR Code" onClose={onClose}>
      <div className="flex flex-col items-center text-center">
        <Avatar name={student.name} picture={student.picture} size={56} />
        <h4 className="mt-3 font-display text-lg font-bold text-ink">{student.name}</h4>
        <p className="text-sm text-muted">
          Class {student.className}
          {student.group ? ` · ${student.group}` : ""} · Roll {student.roll}
        </p>
        <div className="mt-5 rounded-2xl border border-line bg-white p-4 shadow-card">
          {qrUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrUrl} alt={`QR code for ${student.studentId}`} className="h-60 w-60" />
          ) : (
            <div className="flex h-60 w-60 items-center justify-center text-sm text-muted">
              Generating QR...
            </div>
          )}
        </div>
        <p className="mt-4 rounded-lg bg-primary-faint px-3 py-1.5 font-mono text-sm font-bold tracking-wide text-primary-dark">
          {student.studentId}
        </p>
        <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted">
          This QR code contains the student ID assigned when the student was
          added. Show it to the scanner camera to mark attendance.
        </p>
        <button onClick={download} disabled={!qrUrl} className="btn-primary mt-5 w-full">
          <Download size={17} />
          Download QR Code
        </button>
      </div>
    </Modal>
  );
}

export function IdCard({
  student,
  school,
}: {
  student: StudentInfo;
  school: SchoolInfo | null;
}) {
  const qrUrl = useQrDataUrl(student.studentId, 360);
  return (
    <div
      id="id-card-print-area"
      className="mx-auto w-[340px] overflow-hidden rounded-2xl border border-line bg-white shadow-card"
    >
      {/* Header */}
      <div className="bg-ink px-5 py-4 text-center text-white">
        <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
          <GraduationCap size={22} />
        </div>
        <h4 className="font-display text-base font-extrabold leading-tight">
          {school?.name ?? "School"}
        </h4>
        <p className="mt-0.5 text-[11px] text-slate-300">
          {school?.location}
          {school?.eiin ? ` · EIIN: ${school.eiin}` : ""}
        </p>
        <p className="mt-2 inline-block rounded-full bg-primary px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest">
          Student ID Card
        </p>
      </div>

      {/* Body */}
      <div className="px-5 py-4">
        <div className="flex items-start gap-4">
          {student.picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={student.picture}
              alt={student.name}
              className="h-24 w-20 shrink-0 rounded-xl object-cover ring-2 ring-primary-soft"
            />
          ) : (
            <div className="flex h-24 w-20 shrink-0 items-center justify-center rounded-xl bg-primary-faint font-display text-2xl font-extrabold text-primary-dark ring-2 ring-primary-soft">
              {student.name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase())
                .join("")}
            </div>
          )}
          <div className="min-w-0 flex-1 text-[13px] leading-relaxed">
            <h5 className="font-display text-[17px] font-extrabold leading-tight text-ink">
              {student.name}
            </h5>
            <dl className="mt-1.5 space-y-0.5 text-ink-soft">
              <div className="flex gap-1.5">
                <dt className="w-[74px] shrink-0 font-semibold text-muted">Class</dt>
                <dd>
                  {student.className}
                  {student.group ? ` (${student.group})` : ""}
                </dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="w-[74px] shrink-0 font-semibold text-muted">Roll</dt>
                <dd>{student.roll}</dd>
              </div>
              <div className="flex gap-1.5">
                <dt className="w-[74px] shrink-0 font-semibold text-muted">Father</dt>
                <dd className="truncate">{student.fatherName}</dd>
              </div>
              {student.bloodGroup && (
                <div className="flex gap-1.5">
                  <dt className="w-[74px] shrink-0 font-semibold text-muted">Blood</dt>
                  <dd>{student.bloodGroup}</dd>
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <dt className="w-[74px] shrink-0 font-semibold text-muted">Guardian</dt>
                <dd className="flex items-center gap-1">
                  <Phone size={11} className="text-primary" />
                  {student.guardianPhone}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* QR + ID */}
        <div className="mt-4 flex items-center gap-4 rounded-xl bg-primary-faint p-3">
          {qrUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrUrl}
              alt={`QR code for ${student.studentId}`}
              className="h-20 w-20 rounded-lg bg-white p-1"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-white text-[10px] text-muted">
              QR...
            </div>
          )}
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted">
              Student ID
            </p>
            <p className="font-mono text-[15px] font-extrabold tracking-wide text-ink">
              {student.studentId}
            </p>
            <p className="mt-1 text-[11px] leading-snug text-muted">
              Scan this QR code at the school gate to mark daily attendance.
            </p>
          </div>
        </div>
      </div>

      <div className="h-2 bg-primary" />
    </div>
  );
}

export function IdCardModal({
  student,
  school,
  onClose,
}: {
  student: StudentInfo;
  school: SchoolInfo | null;
  onClose: () => void;
}) {
  const qrUrl = useQrDataUrl(student.studentId, 720);

  function downloadQr() {
    if (!qrUrl) return;
    const a = document.createElement("a");
    a.href = qrUrl;
    a.download = `${student.studentId}-qr.png`;
    a.click();
  }

  return (
    <Modal title="Student ID Card" onClose={onClose} wide>
      <IdCard student={student} school={school} />
      <div className="mx-auto mt-5 grid w-[340px] max-w-full grid-cols-2 gap-3">
        <button onClick={() => window.print()} className="btn-primary">
          <Printer size={17} />
          Print ID Card
        </button>
        <button onClick={downloadQr} disabled={!qrUrl} className="btn-secondary">
          <Download size={17} />
          Download QR
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-muted">
        Printing prints only the ID card. Use your printer settings to choose
        paper size and copies.
      </p>
    </Modal>
  );
}
