"use client";

import { BookOpenText, LayoutDashboard, ScanLine, Users, UtensilsCrossed } from "lucide-react";
import { AppShell } from "@/components/app-shell";

const nav = [
  { href: "/manager", label: "Dashboard", icon: LayoutDashboard },
  { href: "/manager/meals", label: "Meals", icon: UtensilsCrossed },
  { href: "/manager/scan", label: "Scan", icon: ScanLine },
  { href: "/manager/menu", label: "Menu", icon: BookOpenText },
  { href: "/manager/students", label: "Students", icon: Users },
];

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  return <AppShell nav={nav} role="manager">{children}</AppShell>;
}
