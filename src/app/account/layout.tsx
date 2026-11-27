import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
export default function AccountLayout({ children }: { children: ReactNode }) {
  return <AppShell mode="account">{children}</AppShell>;
}
