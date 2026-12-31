import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

// An unbroken name keeps an inline-flex link at full width under break-words.
it("lets names in text links wrap anywhere", () => {
  const tags = readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx") && !file.includes(".test."))
    .flatMap((file) =>
      // "=>" counts as one step, so an arrow in a prop cannot end the tag.
      [
        ...readFileSync(join("src", file), "utf8").matchAll(
          /(<TextLink\b(?:=>|[^>])*>)([^<]*)/g,
        ),
      ].map(([, tag, text]) => ({ file, tag: tag!, text: text! })),
    );
  // wrap-break-word is Tailwind's newer name for the same rule.
  expect(
    tags.filter(({ tag }) => /break-words|wrap-break-word/.test(tag)),
  ).toEqual([]);
  expect(
    tags.filter(({ tag }) => tag.includes("wrap-anywhere")).length,
  ).toBeGreaterThan(5);
  // A link that shows a saved name or title must carry the rule itself.
  expect(
    tags.filter(
      ({ tag, text }) =>
        /\.(name|title)\}/.test(text) && !tag.includes("wrap-anywhere"),
    ),
  ).toEqual([]);
});
