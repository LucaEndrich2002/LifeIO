import { ArrowLeft, type LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

type Props = {
  name: string;
  headline: string;
  description: string;
  icon: LucideIcon;
  items: readonly string[];
};

export function ModulePlaceholder({
  name,
  headline,
  description,
  icon: Icon,
  items,
}: Props) {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-8">
      <PageHeader eyebrow={name} title={headline} description={description} />
      <Card className="items-center py-12 text-center sm:py-16">
        <span className="flex size-16 items-center justify-center rounded-xl bg-accent text-primary">
          <Icon className="size-7" aria-hidden="true" />
        </span>
        <Badge>In Vorbereitung</Badge>
        <CardTitle>Hier bekommt dein Alltag mehr Klarheit.</CardTitle>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
          Dieser Bereich ist noch nicht verfügbar. Bald findest du hier:
        </p>
        <ul
          className="flex flex-wrap justify-center gap-2"
          aria-label="Geplante Funktionen"
        >
          {items.map((item) => (
            <li key={item} className="rounded-md bg-muted px-3 py-2 text-sm">
              {item}
            </li>
          ))}
        </ul>
        <ButtonLink href="/" variant="ghost">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Zum Überblick
        </ButtonLink>
      </Card>
    </div>
  );
}
