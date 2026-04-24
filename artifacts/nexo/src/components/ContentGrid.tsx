import type { Content } from "@workspace/api-client-react";
import { dedupeById } from "@/lib/media";
import ContentCard from "./ContentCard";

export default function ContentGrid({
  items,
  isLoading,
  emptyTitle = "Nothing here yet",
  emptyBody = "When new work appears, it lands here.",
}: {
  items: Content[] | undefined;
  isLoading?: boolean;
  emptyTitle?: string;
  emptyBody?: string;
}) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="aspect-[16/10] rounded-2xl bg-zinc-900/60 animate-pulse"
          />
        ))}
      </div>
    );
  }

  const list = dedupeById(items);

  if (list.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-zinc-800 bg-zinc-950 p-10 text-center">
        <h3 className="text-lg font-semibold text-zinc-200">{emptyTitle}</h3>
        <p className="text-sm text-zinc-500 mt-2 max-w-md mx-auto">
          {emptyBody}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
      {list.map((c) => (
        <ContentCard key={c.id} content={c} />
      ))}
    </div>
  );
}
