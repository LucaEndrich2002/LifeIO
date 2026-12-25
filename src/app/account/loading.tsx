export default function AccountLoading() {
  return (
    <div role="status" className="mx-auto w-full max-w-4xl space-y-6">
      <p className="text-sm text-muted-foreground">
        Dein persönlicher Bereich wird geladen …
      </p>
      <div
        aria-hidden="true"
        className="h-72 animate-pulse rounded-lg bg-muted motion-reduce:animate-none"
      />
    </div>
  );
}
