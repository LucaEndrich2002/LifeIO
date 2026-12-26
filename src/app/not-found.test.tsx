import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import NotFound from "./not-found";

describe("NotFound", () => {
  it("provides its own main landmark because it renders without the shell", () => {
    render(<NotFound />);
    const main = screen.getByRole("main");
    expect(main).toContainElement(
      screen.getByRole("heading", {
        level: 1,
        name: "Diese Seite gibt es nicht.",
      }),
    );
    expect(main).toContainElement(
      screen.getByRole("link", { name: "Zur Startseite" }),
    );
  });

  it("offers the way back into the account, because account pages end here too", () => {
    render(<NotFound />);
    expect(
      screen.getByRole("link", { name: "Zu meinem Konto" }),
    ).toHaveAttribute("href", "/account/home");
  });
});
