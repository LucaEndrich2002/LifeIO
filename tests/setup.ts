import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup);

// jsdom has no layout and leaves this out. Some tests run without a DOM.
if (typeof Element !== "undefined") Element.prototype.scrollIntoView = () => {};
