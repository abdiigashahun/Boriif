import { getDictionary } from "@/i18n";

export default function PostLoading() {
  const dict = getDictionary("om");

  return (
    <main
      aria-busy="true"
      aria-label={dict.common.loading}
      className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-10"
    >
      <div className="h-6 w-32 animate-pulse rounded-full bg-muted" />
      <div className="h-12 w-3/4 animate-pulse rounded-lg bg-muted" />
      <div className="h-64 w-full animate-pulse rounded-xl bg-muted" />
      <div className="space-y-3 pt-4">
        <div className="h-4 w-full animate-pulse rounded bg-muted" />
        <div className="h-4 w-11/12 animate-pulse rounded bg-muted" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
      </div>
    </main>
  );
}
