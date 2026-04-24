import { Link } from "wouter";
import {
  useGetTrendingContent,
  useGetRecentActivity,
  useGetCategoryCounts,
} from "@workspace/api-client-react";
import ContentGrid from "@/components/ContentGrid";
import {
  Headphones,
  BookOpen,
  Film,
  PlayCircle,
  Flame,
  Sparkles,
  ChevronRight,
} from "lucide-react";

const CATEGORIES = [
  { key: "audio" as const, label: "Audio Series", Icon: Headphones, accent: "from-violet-500 to-indigo-600" },
  { key: "comic" as const, label: "Comics", Icon: BookOpen, accent: "from-amber-500 to-rose-600" },
  { key: "short" as const, label: "Shorts", Icon: PlayCircle, accent: "from-rose-500 to-fuchsia-600" },
  { key: "long" as const, label: "Videos", Icon: Film, accent: "from-emerald-500 to-cyan-600" },
];

export default function HomePage() {
  const { data: trending, isLoading: loadingTrending } = useGetTrendingContent();
  const { data: recent, isLoading: loadingRecent } = useGetRecentActivity();
  const { data: counts } = useGetCategoryCounts();

  return (
    <div className="px-4 md:px-8 py-5 md:py-8 max-w-7xl mx-auto space-y-10">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-rose-400 font-semibold">
          Tonight on Nexo
        </p>
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight mt-2">
          Welcome back.
        </h1>
      </header>

      <section>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {CATEGORIES.map(({ key, label, Icon, accent }) => (
            <Link key={key} href={`/explore?type=${key}`}>
              <div
                data-testid={`category-${key}`}
                className={`relative overflow-hidden rounded-2xl p-4 cursor-pointer border border-zinc-800/60 hover:border-zinc-700 transition-all active:scale-[0.98]`}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${accent} opacity-10`}
                />
                <Icon className="w-6 h-6 text-zinc-100 relative" />
                <div className="mt-3 text-sm font-semibold text-zinc-100 relative">
                  {label}
                </div>
                <div className="text-xs text-zinc-500 mt-0.5 relative">
                  {counts?.[key] ?? 0} pieces
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-end justify-between mb-4">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-rose-400" />
            <h2 className="text-xl font-bold text-zinc-50">Trending</h2>
          </div>
          <Link href="/explore">
            <span className="text-sm text-zinc-500 hover:text-zinc-300 inline-flex items-center gap-1">
              See all <ChevronRight className="w-4 h-4" />
            </span>
          </Link>
        </div>
        <ContentGrid
          items={trending}
          isLoading={loadingTrending}
          emptyTitle="The room is quiet"
          emptyBody="Nothing trending yet — be the first to upload tonight."
        />
      </section>

      <section>
        <div className="flex items-end justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-fuchsia-400" />
            <h2 className="text-xl font-bold text-zinc-50">From your follows</h2>
          </div>
        </div>
        <ContentGrid
          items={recent}
          isLoading={loadingRecent}
          emptyTitle="Your feed is empty"
          emptyBody="Follow creators to see their newest releases here."
        />
      </section>
    </div>
  );
}
