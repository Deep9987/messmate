"use client";

import { CalendarRange, Home, QrCode } from "lucide-react";
import { AppShell } from "@/components/app-shell";

const nav = [
  { href: "/student", label: "Today", icon: Home },
  { href: "/student/week", label: "Plan week", icon: CalendarRange },
  { href: "/student/qr", label: "QR pass", icon: QrCode },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  return <AppShell nav={nav} role="student">{children}</AppShell>;
}
