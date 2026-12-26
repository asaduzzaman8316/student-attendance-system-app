"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  BookOpen,
  Users,
  Phone,
  MessageCircle,
  ImagePlus,
  Save,
  ArrowLeft,
  Loader2,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { ErrorBanner, Avatar } from "./ui";
import type { StudentInfo } from "@/lib/types";

const GROUPS = ["", "Science", "Commerce", "Arts", "General", "Vocational"];
const BLOOD_GROUPS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

/** Resize an image file to a max 480px JPEG data URL so it stays small in MongoDB. */
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("That file is not a valid image."));
      img.onload = () => {
        const max = 480;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Image processing is not supported."));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function StudentForm({
  initial,
  mode,
}: {
  initial?: StudentInfo;
  mode: "add" | "edit";
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    className: initial?.className ?? "",
    group: initial?.group ?? "",
    roll: initial?.roll ?? "",
    fatherName: initial?.fatherName ?? "",
    motherName: initial?.motherName ?? "",
    guardianPhone: initial?.guardianPhone ?? "",
    whatsappPhone: initial?.whatsappPhone ?? "",
    gender: initial?.gender ?? "",
    dateOfBirth: initial?.dateOfBirth ?? "",
    bloodGroup: initial?.bloodGroup ?? "",
    address: initial?.address ?? "",
    picture: initial?.picture ?? "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onPicture(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      set("picture", dataUrl);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the picture.");
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await fetch(
        mode === "add" ? "/api/students" : `/api/students/${initial?.id}`,
        {
          method: mode === "add" ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not save the student.");
      router.push("/dashboard/students");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the student.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="card p-5 sm:p-7 animate-fade-up">
      <ErrorBanner message={error} />

      {/* Picture */}
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <Avatar name={form.name || "Student"} picture={form.picture} size={84} />
        <div>
          <p className="label !mb-1">Student Picture</p>
          <p className="mb-2 text-xs text-muted">
            Shown on the ID card and student list. Square photo works best.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-secondary !py-2 text-[13px]"
            >
              <ImagePlus size={16} />
              {form.picture ? "Change Picture" : "Upload Picture"}
            </button>
            {form.picture && (
              <button
                type="button"
                onClick={() => set("picture", "")}
                className="btn-secondary !py-2 text-[13px] hover:!border-red-300 hover:!text-danger"
              >
                <Trash2 size={15} />
                Remove
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onPicture}
          />
        </div>
        {mode === "edit" && initial && (
          <div className="ml-auto rounded-xl bg-primary-faint px-4 py-3 text-right">
            <p className="text-[10px] font-bold uppercase tracking-widest text-muted">
              Student ID
            </p>
            <p className="font-mono text-sm font-extrabold text-primary-dark">
              {initial.studentId}
            </p>
          </div>
        )}
      </div>

      <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wide text-primary-dark">
        <User size={16} /> Student Information
      </h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="name">Student Name *</label>
          <input id="name" className="input" required value={form.name}
            onChange={(e) => set("name", e.target.value)} placeholder="Full name" />
        </div>
        <div>
          <label className="label" htmlFor="gender">Gender</label>
          <select id="gender" className="input" value={form.gender}
            onChange={(e) => set("gender", e.target.value)}>
            <option value="">Select</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="dob">Date of Birth</label>
          <input id="dob" type="date" className="input" value={form.dateOfBirth}
            onChange={(e) => set("dateOfBirth", e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="blood">Blood Group</label>
          <select id="blood" className="input" value={form.bloodGroup}
            onChange={(e) => set("bloodGroup", e.target.value)}>
            {BLOOD_GROUPS.map((b) => (
              <option key={b || "none"} value={b}>{b || "Select"}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="address">Address</label>
          <input id="address" className="input" value={form.address}
            onChange={(e) => set("address", e.target.value)} placeholder="Village / Area, District" />
        </div>
      </div>

      <h3 className="mb-3 mt-7 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wide text-primary-dark">
        <BookOpen size={16} /> Class Information
      </h3>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="className">Class *</label>
          <input id="className" className="input" required value={form.className}
            onChange={(e) => set("className", e.target.value)}
            placeholder="e.g. 6, 7, 10, HSC 1st Year" />
        </div>
        <div>
          <label className="label" htmlFor="group">Group</label>
          <select id="group" className="input" value={form.group}
            onChange={(e) => set("group", e.target.value)}>
            {GROUPS.map((g) => (
              <option key={g || "none"} value={g}>{g || "No group"}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="roll">Roll Number *</label>
          <input id="roll" className="input" required value={form.roll}
            onChange={(e) => set("roll", e.target.value)} placeholder="e.g. 12" />
        </div>
      </div>

      <h3 className="mb-3 mt-7 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wide text-primary-dark">
        <Users size={16} /> Parents / Guardian
      </h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="father">Father Name *</label>
          <input id="father" className="input" required value={form.fatherName}
            onChange={(e) => set("fatherName", e.target.value)} placeholder="Father's full name" />
        </div>
        <div>
          <label className="label" htmlFor="mother">Mother Name</label>
          <input id="mother" className="input" value={form.motherName}
            onChange={(e) => set("motherName", e.target.value)} placeholder="Mother's full name" />
        </div>
        <div>
          <label className="label" htmlFor="phone">
            <span className="inline-flex items-center gap-1.5">
              <Phone size={13} /> Parents / Guardian Mobile Number *
            </span>
          </label>
          <input id="phone" className="input" required value={form.guardianPhone}
            onChange={(e) => set("guardianPhone", e.target.value)}
            placeholder="01XXXXXXXXX" inputMode="tel" />
          <p className="mt-1.5 text-xs text-muted">
            Normal mobile number. Parent SMS goes to this number when there is
            no WhatsApp number.
          </p>
        </div>
        <div>
          <label className="label" htmlFor="whatsapp">
            <span className="inline-flex items-center gap-1.5">
              <MessageCircle size={13} /> Parent WhatsApp Number (optional)
            </span>
          </label>
          <input id="whatsapp" className="input" value={form.whatsappPhone}
            onChange={(e) => set("whatsappPhone", e.target.value)}
            placeholder="01XXXXXXXXX" inputMode="tel" />
          <p className="mt-1.5 text-xs text-muted">
            If the parent has WhatsApp, add that number here. Entry and leave
            messages will then go to WhatsApp instead of SMS.
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3 border-t border-line pt-5">
        <button type="submit" disabled={saving} className="btn-primary px-6">
          {saving ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />}
          {mode === "add" ? "Add Student" : "Save Changes"}
        </button>
        <Link href="/dashboard/students" className="btn-secondary">
          <ArrowLeft size={16} />
          Back to Students
        </Link>
        {mode === "add" && (
          <p className="w-full text-xs text-muted">
            A unique student ID is assigned automatically when you add the
            student. That ID is used in the QR code and ID card.
          </p>
        )}
      </div>
    </form>
  );
}
