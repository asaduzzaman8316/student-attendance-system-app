"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  MapPin,
  Hash,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
} from "lucide-react";
import AuthShell from "@/components/AuthShell";
import { ErrorBanner } from "@/components/ui";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    location: "",
    eiin: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      setError("Password and confirm password do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          location: form.location,
          eiin: form.eiin,
          email: form.email,
          password: form.password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Registration failed.");
      // Automatic login: the server set the login cookie, go to dashboard.
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Register your school"
      subtitle="Create your school account. You will be logged in automatically and taken to the dashboard."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <ErrorBanner message={error} />
        <div>
          <label className="label" htmlFor="name">School / College Name *</label>
          <div className="relative">
            <Building2 size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input id="name" required className="input pl-10" value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Dhaka Ideal School and College" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="location">Location *</label>
          <div className="relative">
            <MapPin size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input id="location" required className="input pl-10" value={form.location}
              onChange={(e) => set("location", e.target.value)}
              placeholder="Area, District" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="eiin">EIIN Number *</label>
          <div className="relative">
            <Hash size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input id="eiin" required className="input pl-10" value={form.eiin}
              onChange={(e) => set("eiin", e.target.value)}
              placeholder="e.g. 108123" inputMode="numeric" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="email">Email *</label>
          <div className="relative">
            <Mail size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input id="email" type="email" required className="input pl-10" value={form.email}
              onChange={(e) => set("email", e.target.value)}
              placeholder="school@example.com" autoComplete="email" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="password">Password *</label>
            <div className="relative">
              <Lock size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input id="password" required minLength={6}
                type={showPassword ? "text" : "password"}
                className="input pl-10 pr-10" value={form.password}
                onChange={(e) => set("password", e.target.value)}
                placeholder="Minimum 6 characters" autoComplete="new-password" />
              <button type="button" onClick={() => setShowPassword((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
                aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="confirm">Confirm Password *</label>
            <div className="relative">
              <Lock size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input id="confirm" required
                type={showPassword ? "text" : "password"}
                className="input pl-10" value={form.confirmPassword}
                onChange={(e) => set("confirmPassword", e.target.value)}
                placeholder="Type password again" autoComplete="new-password" />
            </div>
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading ? <Loader2 size={18} className="animate-spin" /> : <UserPlus size={18} />}
          Register &amp; Open Dashboard
        </button>
        <p className="text-center text-sm text-muted">
          Already registered?{" "}
          <Link href="/login" className="font-semibold text-primary hover:text-primary-dark">
            Log in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
