import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PageHeader } from "./page-header";

describe("PageHeader", () => {
  it("renders the title as an h1 with exactly the title text", () => {
    render(
      <PageHeader
        eyebrow="Finanzen"
        title="Übersicht"
        description="Alle Zahlen auf einen Blick."
      />,
    );
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Übersicht",
    );
    expect(screen.getByText("Finanzen")).toBeVisible();
    expect(screen.getByText("Alle Zahlen auf einen Blick.")).toBeVisible();
  });

  it("renders an h2 with titleAs", () => {
    render(<PageHeader title="Titel" titleAs="h2" />);
    expect(screen.getByRole("heading", { level: 2 })).toBeVisible();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });
});
