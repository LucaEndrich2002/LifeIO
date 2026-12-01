import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Stat } from "./stat";

describe("Stat", () => {
  it("keeps only the value inside the testid dd", () => {
    render(
      <Stat
        label="Saldo"
        value="800,00 €"
        description="Stand heute"
        testId="saldo"
      />,
    );
    const dd = screen.getByTestId("saldo");
    expect(dd.tagName).toBe("DD");
    expect(dd.textContent).toBe("800,00 €");
    expect(screen.getByText("Stand heute")).toBeVisible();
  });
});
