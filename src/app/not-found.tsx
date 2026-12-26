import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-6 px-6 py-12">
      <PageHeader
        eyebrow="404"
        title="Diese Seite gibt es nicht."
        description="Von hier kommst du in dein Konto oder auf die öffentliche Startseite."
      />
      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/account/home" prefetch={false}>
          Zu meinem Konto
        </ButtonLink>
        <ButtonLink href="/" variant="secondary">
          Zur Startseite
        </ButtonLink>
      </div>
    </main>
  );
}
