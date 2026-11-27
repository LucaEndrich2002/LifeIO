import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FormAlert } from "./form-alert";

describe("FormAlert", () => {
  it("renders nothing without a message", () => {
    render(<FormAlert />);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("renders alert with recovery link", () => {
    render(<FormAlert message="Bitte bestätige" recoveryHref="/x" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Bitte bestätige");
    expect(
      screen.getByRole("link", { name: "Aktuellen Stand öffnen" }),
    ).toHaveAttribute("href", "/x");
  });

  it("supports status role and omits the link without href", () => {
    render(<FormAlert message="Gespeichert" role="status" tone="success" />);
    expect(screen.getByRole("status")).toHaveTextContent("Gespeichert");
    expect(screen.queryByRole("link")).toBeNull();
  });
});
