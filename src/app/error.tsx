"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";

export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <Card role="alert" className="mx-auto w-full max-w-2xl items-start">
      <PageHeader
        titleAs="h1"
        title="Das hat gerade nicht geklappt."
        description="Bitte versuche, die Ansicht erneut zu laden."
      />
      <Button type="button" onClick={retry}>
        Erneut versuchen
      </Button>
    </Card>
  );
}
