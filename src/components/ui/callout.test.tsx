import { render, screen } from "@testing-library/react";
import { Info } from "lucide-react";
import { describe, expect, it } from "vitest";
import { Badge } from "./badge";
import { Callout } from "./callout";

describe("Callout", () => {
  it("passes role through and hides the icon from assistive tech", () => {
    const { container } = render(
      <Callout tone="destructive" icon={Info} title="Fehler" role="alert">
        Etwas ist schiefgelaufen.
      </Callout>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "FehlerEtwas ist schiefgelaufen.",
    );
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });
});

describe("Badge", () => {
  it("renders its text", () => {
    render(<Badge tone="success">Aktiv</Badge>);
    expect(screen.getByText("Aktiv")).toBeVisible();
  });
});
