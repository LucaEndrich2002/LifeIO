import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-6 py-12">
      <PageHeader
        eyebrow="404"
        title="Diese Seite gibt es nicht."
        description="Über den Link findest du zurück zu deinem Überblick."
      />
      <ButtonLink href="/">Zur Startseite</ButtonLink>
    </main>
  );
}
