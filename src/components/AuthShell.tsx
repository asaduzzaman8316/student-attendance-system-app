"use client";

import { GraduationCap, QrCode, IdCard, CalendarCheck2, ScanLine } from "lucide-react";

export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const features = [
    { Icon: QrCode, text: "QR code ID card for every student" },
    { Icon: ScanLine, text: "Camera scanning at the school gate" },
    { Icon: CalendarCheck2, text: "Daily present, late and absent reports" },
    { Icon: IdCard, text: "Printable student ID cards" },
  ];
  return (
    <div className="flex min-h-screen">
      {/* Brand panel */}
      <aside className="relative hidden w-[42%] flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex">
        <div className="flex items-center gap-3 animate-slide-in">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary">
            <GraduationCap size={24} />
          </div>
          <div>
            <p className="font-display text-lg font-extrabold leading-tight">
              Student Attendance
            </p>
            <p className="text-xs text-slate-400">School &amp; College System</p>
          </div>
        </div>

        <div className="animate-fade-up">
          <h1 className="font-display text-4xl font-extrabold leading-tight">
            Attendance by QR scan,
            <span className="text-teal-300"> in seconds.</span>
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
            Register your school, add students class by class, print their ID
            cards, and mark daily attendance by scanning the QR code with any
            camera.
          </p>
          <ul className="mt-8 space-y-3.5">
            {features.map(({ Icon, text }, i) => (
              <li
                key={text}
                className="flex items-center gap-3 text-sm text-slate-200 animate-fade-up"
                style={{ animationDelay: `${0.1 + i * 0.08}s` }}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-teal-300">
                  <Icon size={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-slate-500">
          Your school data stays private to your school account.
        </p>
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="pointer-events-none absolute -top-24 right-10 h-52 w-52 rounded-full bg-primary/10 blur-3xl" />
      </aside>

      {/* Form panel */}
      <main className="flex flex-1 items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white">
              <GraduationCap size={24} />
            </div>
            <div>
              <p className="font-display text-lg font-extrabold leading-tight text-ink">
                Student Attendance
              </p>
              <p className="text-xs text-muted">School &amp; College System</p>
            </div>
          </div>
          <h2 className="font-display text-2xl font-extrabold text-ink">{title}</h2>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
          <div className="card mt-6 p-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
