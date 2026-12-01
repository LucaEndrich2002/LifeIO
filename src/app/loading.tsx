export default function Loading() {
  return (
    <div role="status" className="mx-auto w-full max-w-6xl space-y-8">
      <p className="text-sm text-muted-foreground">
        Dein Überblick wird geladen …
      </p>
      <div
        aria-hidden="true"
        className="space-y-6 animate-pulse motion-reduce:animate-none"
      >
        <div className="h-24 rounded-lg bg-muted" />
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-36 rounded-lg bg-muted" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          {[0, 1].map((item) => (
            <div key={item} className="h-72 rounded-lg bg-muted" />
          ))}
        </div>
      </div>
    </div>
  );
}
