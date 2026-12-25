// @vitest-environment node
import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// After Back or a reload browsers put old values into the fields of a freshly
// loaded form. Together with the current revision, saving would overwrite newer
// changes from another device. Only sign-in keeps the browser's autofill.
describe("Formulare mit gespeicherten Werten", () => {
  const forms = globSync("src/features/**/*-form.tsx").flatMap((file) => {
    const source = readFileSync(file, "utf8");
    return /<(Input|Select|Textarea|Checkbox|ConfirmCheckbox|OnboardingField)\b/.test(
      source,
    )
      ? [{ file: file.replaceAll("\\", "/"), source }]
      : [];
  });

  it("findet die Formulare", () => {
    expect(forms.length).toBeGreaterThanOrEqual(13);
  });

  it.each(forms.filter(({ file }) => !file.endsWith("/auth-form.tsx")))(
    "$file übernimmt keine wiederhergestellten Werte",
    ({ source }) => {
      expect(source).toMatch(/<form\s[^>]*autoComplete="off"/);
    },
  );
});
