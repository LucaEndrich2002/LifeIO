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
});
