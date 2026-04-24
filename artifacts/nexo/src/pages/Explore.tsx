import { useState, useEffect, useMemo } from "react";
import { Search, X } from "lucide-react";
import {
  useListContent,
  useGetCategoryCounts,
  type ListContentType,
} from "@workspace/api-client-react";
import ContentGrid from "@/components/ContentGrid";

const TYPE_FILTERS: { key: ListContentType | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "audio", label: "Audio Series" },
  { key: "comic", label: "Comics" },
  { key: "short", label: "Shorts" },
  { key: "long", label: "Videos" },
];

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export default function ExplorePage() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<ListContentType | "all">("all");
  const debounced = useDebounced(search);
  const { data: counts } = useGetCategoryCounts();

  const params = useMemo(
    () => ({
      ...(type !== "all" ? { type } : {}),
      ...(debounced ? { q: debounced } : {}),
      limit: 60,
    }),
    [type, debounced],
  );

  const { data, isLoading } = useListContent(params);

  return (
    <div className="px-4 md:px-8 py-5 md:py-8 max-w-7xl mx-auto">
      <header className="mb-6">
        <h1 className="text-3xl md:text-4xl font-bold text-zinc-50 tracking-tight">
          Explore
        </h1>
        <p className="text-zinc-500 mt-1">
          Search every series, chapter, and clip on Nexo.
        </p>
      </header>

      <div className="relative mb-5">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
        <input
          data-testid="input-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search titles, creators, categories…"
          className="w-full pl-11 pr-10 py-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 focus:border-rose-500 focus:outline-none text-zinc-100 placeholder:text-zinc-600 transition-colors"
        />
        {search ? (
          <button
            data-testid="button-clear-search"
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full hover:bg-zinc-800 flex items-center justify-center text-zinc-400"
          >
            <X className="w-4 h-4" />
          </button>
        ) : null}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 -mx-4 px-4 md:mx-0 md:px-0 scrollbar-hide">
        {TYPE_FILTERS.map((f) => {
          const active = type === f.key;
          const c = counts as any;
          const count =
            f.key === "all"
              ? (c?.audio ?? 0) +
                (c?.comic ?? 0) +
                (c?.short ?? 0) +
                (c?.long ?? 0)
              : (c?.[f.key] ?? 0);
          return (
            <button
              key={f.key}
              data-testid={`filter-${f.key}`}
              onClick={() => setType(f.key)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                active
                  ? "bg-rose-500 text-white"
                  : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              }`}
            >
              {f.label}
              <span
                className={`ml-2 text-xs ${
                  active ? "text-rose-100" : "text-zinc-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <ContentGrid
        items={data}
        isLoading={isLoading}
        emptyTitle={debounced ? `No results for "${debounced}"` : "Nothing to show"}
        emptyBody="Try a different search or category."
      />
    </div>
  );
}
