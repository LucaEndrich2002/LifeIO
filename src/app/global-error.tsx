"use client";

import ErrorPage from "./error";
import "./globals.css";

// Replaces the root layout when it fails (e.g. reading the CSP nonce), so it
// brings its own document and styles.
export default function GlobalError(props: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="de">
      <body>
        <main className="px-6 py-12">
          <ErrorPage {...props} />
        </main>
      </body>
    </html>
  );
}
