import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

// Design rule: in a form with fields the message stands directly above the
// actions. Below them it is out of view on a phone.
it("shows form messages above the submit button", () => {
  const forms = readdirSync("src/features", {
    recursive: true,
    encoding: "utf8",
  })
    .filter((file) => file.endsWith("-form.tsx"))
    .map((file) => join("src/features", file))
    .filter((file) => readFileSync(file, "utf8").includes("<FormAlert"))
    .filter((file) => readFileSync(file, "utf8").includes("<Field"));
  expect(forms.length).toBeGreaterThan(5);
  const below = forms.filter((file) => {
    const source = readFileSync(file, "utf8");
    return source.lastIndexOf("<FormAlert") > source.lastIndexOf("<Button");
  });
  expect(below).toEqual([]);
});
