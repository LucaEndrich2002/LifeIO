import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button, ButtonLink } from "./button";

describe("Button", () => {
  it("renders a native button without forcing type", () => {
    render(<Button>Speichern</Button>);
    expect(
      screen.getByRole("button", { name: "Speichern" }),
    ).not.toHaveAttribute("type");
  });

  it("applies size and variant classes", () => {
    render(
      <Button variant="destructive" size="lg">
        Löschen
      </Button>,
    );
    const b = screen.getByRole("button");
    expect(b.className).toContain("min-h-12");
    expect(b.className).toContain("bg-destructive");
  });

  it("renders ButtonLink as link or anchor", () => {
    render(
      <>
        <ButtonLink href="/x">Weiter</ButtonLink>
        <ButtonLink href="/y" reload>
          Neu laden
        </ButtonLink>
      </>,
    );
    expect(screen.getByRole("link", { name: "Weiter" })).toHaveAttribute(
      "href",
      "/x",
    );
    expect(screen.getByRole("link", { name: "Neu laden" })).toHaveAttribute(
      "href",
      "/y",
    );
  });
});
