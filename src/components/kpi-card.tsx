import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Stat } from "@/components/ui/stat";

export function KpiCard({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: string;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <Card>
      <Stat label={label} value={value} description={description} icon={icon} />
    </Card>
  );
}
