"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cx, Logo, Spinner } from "./ui";
import { MessTimings } from "./hostel";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

/** Redirects to /login unless the user has the right role */
export function useGuard(role: "student" | "manager") {
  const { user, loading } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/login");
    else if (user.role !== role) router.replace(user.role === "manager" ? "/manager" : "/student");
  }, [user, loading, role, router]);
  return !loading && user?.role === role;
}

export function FullPageSpinner() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <Spinner className="size-6" />
    </div>
  );
}

export function AppShell({ nav, role, children }: { nav: NavItem[]; role: "student" | "manager"; children: React.ReactNode }) {
  const ok = useGuard(role);
  const pathname = usePathname();
  const { user, logout } = useAuth();
  if (!ok) return <FullPageSpinner />;

  const isActive = (href: string) => (href === `/${role}` ? pathname === href : pathname.startsWith(href));

  return (
    <div className="min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-line bg-surface/70 px-3 py-5 backdrop-blur lg:flex">
        <Link href={`/${role}`} className="px-3">
          <Logo />
        </Link>
        <p className="mt-1 px-3 text-xs text-muted">{role === "manager" ? "Sunrise Hostel · Mess office" : "Sunrise Hostel · Student"}</p>
        <nav className="mt-8 flex flex-col gap-0.5">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cx(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                isActive(item.href) ? "bg-brand-soft text-brand-ink" : "text-muted hover:bg-line-soft hover:text-ink",
              )}
            >
              <item.icon className="size-[18px]" />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-3">
        <MessTimings />
        <div className="rounded-2xl bg-paper p-3 ring-1 ring-line">
          <p className="truncate text-sm font-medium">{user?.name}</p>
          <p className="truncate text-xs text-muted">{user?.email}</p>
          <button onClick={logout} className="mt-3 flex items-center gap-1.5 text-xs font-medium text-muted hover:text-danger">
            <LogOut className="size-3.5" /> Log out
          </button>
        </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line/70 bg-paper/85 px-4 py-3 backdrop-blur lg:hidden">
        <Link href={`/${role}`}>
          <Logo />
        </Link>
        <button onClick={logout} className="rounded-full p-2 text-muted hover:bg-line-soft" aria-label="Log out">
          <LogOut className="size-[18px]" />
        </button>
      </header>

      <main className="pb-28 lg:pb-12 lg:pl-60">
        <div className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6 lg:px-10 lg:pt-10">{children}</div>
      </main>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-3 bottom-3 z-30 flex justify-around rounded-2xl bg-ink/95 p-1.5 shadow-lift backdrop-blur lg:hidden">
        {nav.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cx(
              "flex flex-1 flex-col items-center gap-0.5 rounded-xl py-2 text-[10.5px] font-medium transition",
              isActive(item.href) ? "bg-white/12 text-white" : "text-white/55",
            )}
          >
            <item.icon className="size-5" />
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: React.ReactNode; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 animate-rise">
      <div>
        {eyebrow && <p className="mb-1 text-[13px] font-medium text-muted">{eyebrow}</p>}
        <h1 className="font-display text-[28px] font-semibold leading-tight tracking-tight sm:text-[34px]">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
