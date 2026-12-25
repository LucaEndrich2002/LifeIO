import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TextLink } from "./text-link";

describe("TextLink", () => {
  it("keeps the touch target and accessible name", () => {
    render(
      <TextLink href="/a" aria-label="Miete bearbeiten">
        Bearbeiten
      </TextLink>,
    );
    const l = screen.getByRole("link", { name: "Miete bearbeiten" });
    expect(l).toHaveAttribute("href", "/a");
    expect(l.className).toContain("min-h-11");
  });

  it("renders a plain anchor for reload links", () => {
    render(
      <TextLink href="/b" reload>
        Aktuellen Stand öffnen
      </TextLink>,
    );
    expect(screen.getByRole("link")).toHaveAttribute("href", "/b");
  });
});
