"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth-layout";
import { Button, DietDot, Field, Input, cx } from "@/components/ui";
import { useAuth } from "@/lib/auth";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", rollNo: "", roomNo: "", diet: "veg" });
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await register(form);
      toast.success("Account created. Welcome to the mess!");
      router.push("/student");
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1 className="font-display text-[34px] font-semibold tracking-tight">Join your mess</h1>
      <p className="mt-1.5 text-muted">Create a student account to plan meals and get your QR pass.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label="Full name">
          <Input required minLength={2} value={form.name} onChange={set("name")} placeholder="Meer Batra" autoComplete="name" />
        </Field>
        <Field label="Email">
          <Input type="email" required value={form.email} onChange={set("email")} placeholder="you@college.edu" autoComplete="email" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Roll number">
            <Input required minLength={3} value={form.rollNo} onChange={set("rollNo")} placeholder="HS23045" />
          </Field>
          <Field label="Room">
            <Input required value={form.roomNo} onChange={set("roomNo")} placeholder="B-204" />
          </Field>
        </div>
        <Field label="Food preference">
          <div className="grid grid-cols-2 gap-2">
            {(["veg", "nonveg"] as const).map((d) => (
              <button
                type="button"
                key={d}
                onClick={() => setForm({ ...form, diet: d })}
                className={cx("flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-medium ring-1 transition", form.diet === d ? "bg-brand-soft text-brand-ink ring-brand/60" : "bg-surface ring-line text-muted")}
              >
                <DietDot diet={d} /> {d === "veg" ? "Vegetarian" : "Non-veg"}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Password" hint="At least 6 characters">
          <Input type="password" required minLength={6} value={form.password} onChange={set("password")} autoComplete="new-password" />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy}>Create account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already registered? <Link href="/login" className="font-medium text-brand hover:underline">Log in</Link>
      </p>
    </AuthLayout>
  );
}
