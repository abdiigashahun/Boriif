import { getDictionary } from "@/i18n";

export default function Loading() {
  const dict = getDictionary("om");

  return (
    <main
      aria-busy="true"
      aria-label={dict.common.loading}
      className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-10"
    >
      <div className="h-40 animate-pulse rounded-2xl bg-muted" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    </main>
  );
}
