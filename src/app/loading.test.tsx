import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AccountLoading from "./account/loading";
import Loading from "./loading";

describe("loading states", () => {
  it.each([
    ["the public pages", Loading, "Dein Überblick wird geladen …"],
    ["the account", AccountLoading, "Dein persönlicher Bereich wird geladen …"],
  ])("announces %s as text and hides the placeholders", (_, View, text) => {
    render(<View />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(text);
    // The grey boxes carry no information and must not read as content.
    for (const box of status.querySelectorAll(".bg-muted"))
      expect(box.closest("[aria-hidden=true]")).not.toBeNull();
  });
});
