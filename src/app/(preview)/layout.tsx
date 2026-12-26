import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";

// Tabs and history must tell the sample data apart from the account.
export const metadata: Metadata = {
  title: { default: "Vorschau", template: "%s · Vorschau · LifeOS" },
};

export default function PreviewLayout({ children }: { children: ReactNode }) {
  return <AppShell mode="preview">{children}</AppShell>;
}
