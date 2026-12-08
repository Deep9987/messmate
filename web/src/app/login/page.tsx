"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowRight, ChefHat, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { AuthLayout } from "@/components/auth-layout";
import { Button, Field, Input, cx } from "@/components/ui";
import { useAuth } from "@/lib/auth";

const DEMOS = {
  student: { email: "student@messmate.app", name: "Aarav Sharma", role: "Student", icon: GraduationCap },
  manager: { email: "manager@messmate.app", name: "Rajesh Kumar", role: "Mess manager", icon: ChefHat },
} as const;

function LoginForm() {
  const params = useSearchParams();
  const highlight = params.get("as");
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function go(e: string, p: string, key: string) {
    setBusy(key);
    try {
      const user = await login(e, p);
      toast.success(`Welcome, ${user.name.split(" ")[0]}!`);
      router.push(user.role === "manager" ? "/manager" : "/student");
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(null);
    }
  }

  return (
    <>
      <h1 className="font-display text-[34px] font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-1.5 text-muted">Log in to plan your meals or run the mess.</p>

      <div className="mt-8 grid gap-2.5">
        <p className="text-[13px] font-medium text-muted">One-click demo</p>
        {(Object.keys(DEMOS) as (keyof typeof DEMOS)[]).map((k) => {
          const d = DEMOS[k];
          return (
            <button
              key={k}
              onClick={() => go(d.email, "demo1234", k)}
              disabled={!!busy}
              className={cx(
                "group flex items-center gap-3.5 rounded-2xl bg-surface p-3.5 text-left ring-1 transition hover:ring-brand/50 disabled:opacity-60",
                highlight === k ? "ring-2 ring-brand shadow-card" : "ring-line",
              )}
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand"><d.icon className="size-5" /></span>
              <span className="flex-1">
                <span className="block font-medium">Continue as {d.name}</span>
                <span className="block text-[13px] text-muted">{d.role} · {d.email}</span>
              </span>
              <ArrowRight className={cx("size-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand", busy === k && "animate-pulse")} />
            </button>
          );
        })}
      </div>

      <div className="my-8 flex items-center gap-3 text-xs text-faint">
        <span className="h-px flex-1 bg-line" /> or log in with email <span className="h-px flex-1 bg-line" />
      </div>

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          go(email, password, "form");
        }}
      >
        <Field label="Email">
          <Input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" />
        </Field>
        <Field label="Password">
          <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={busy === "form"}>Log in</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        New student? <Link href="/register" className="font-medium text-brand hover:underline">Create an account</Link>
      </p>
    </>
  );
}

export default function LoginPage() {
  return (
    <AuthLayout>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
