import { Link } from "wouter";
import { Headphones, BookOpen, Film, PlayCircle, ArrowRight } from "lucide-react";
import { useGetTrendingContent } from "@workspace/api-client-react";
import ContentGrid from "@/components/ContentGrid";

export default function LandingPage() {
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
  const { data: trending, isLoading } = useGetTrendingContent();

  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <header className="border-b border-zinc-900/80 px-5 py-4 flex items-center justify-between sticky top-0 bg-background/90 backdrop-blur z-30">
        <img src={`${basePath}/logo.svg`} alt="Nexo" className="h-7" />
        <div className="flex items-center gap-2">
          <Link href="/sign-in">
            <button
              data-testid="button-sign-in"
              className="px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white transition-colors"
            >
              Sign in
            </button>
          </Link>
          <Link href="/sign-up">
            <button
              data-testid="button-sign-up"
              className="px-4 py-2 rounded-full bg-rose-500 hover:bg-rose-400 text-white text-sm font-semibold transition-colors"
            >
              Join
            </button>
          </Link>
        </div>
      </header>

      <section className="px-5 md:px-10 py-10 md:py-20 max-w-5xl mx-auto">
        <div className="text-xs uppercase tracking-[0.3em] text-rose-400 font-semibold mb-4">
          Independent voices
        </div>
        <h1 className="text-4xl md:text-6xl font-bold leading-[1.05] tracking-tight">
          Audio. Comics. Video.
          <br />
          <span className="bg-gradient-to-r from-rose-400 via-fuchsia-400 to-purple-400 bg-clip-text text-transparent">
            One late-night studio.
          </span>
        </h1>
        <p className="mt-6 text-lg text-zinc-400 max-w-xl leading-relaxed">
          Nexo is where creators publish episodes, chapters, and visions —
          and where listeners come back nightly to find what's next.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/sign-up">
            <button className="group inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white font-semibold shadow-lg shadow-rose-500/30 hover:shadow-rose-500/50 transition-all">
              Start exploring
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </Link>
          <Link href="/explore">
            <button className="px-6 py-3 rounded-full border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-medium transition-colors">
              Browse without signing in
            </button>
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { Icon: Headphones, label: "Audio Series" },
            { Icon: BookOpen, label: "Comics" },
            { Icon: PlayCircle, label: "Shorts" },
            { Icon: Film, label: "Long Videos" },
          ].map(({ Icon, label }) => (
            <div
              key={label}
              className="rounded-2xl border border-zinc-800/80 bg-zinc-950 p-4 hover:border-rose-500/50 hover:bg-zinc-900/50 transition-all"
            >
              <Icon className="w-5 h-5 text-rose-400" />
              <div className="mt-2 text-sm font-semibold text-zinc-100">
                {label}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="px-5 md:px-10 max-w-7xl mx-auto pb-20">
        <div className="flex items-end justify-between mb-5">
          <div>
            <h2 className="text-2xl font-bold text-zinc-50">Trending now</h2>
            <p className="text-sm text-zinc-500 mt-1">
              What people are pressing play on tonight.
            </p>
          </div>
          <Link href="/explore">
            <span className="text-sm text-rose-400 hover:text-rose-300 font-medium">
              See all
            </span>
          </Link>
        </div>
        <ContentGrid
          items={trending}
          isLoading={isLoading}
          emptyTitle="No content published yet"
          emptyBody="Be one of the first to upload something to Nexo."
        />
      </section>
    </div>
  );
}
