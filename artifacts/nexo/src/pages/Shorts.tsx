import { useEffect, useRef } from "react";
import { Link } from "wouter";
import { X, Heart, MessageCircle } from "lucide-react";
import { useGetShortFeed } from "@workspace/api-client-react";
import { dedupeById, objectUrl, formatCount } from "@/lib/media";

export default function ShortsPage() {
  const { data, isLoading } = useGetShortFeed();
  const list = dedupeById(data);

  return (
    <div className="fixed inset-0 bg-black z-50 overflow-hidden">
      <Link href="/explore">
        <button
          data-testid="button-close-shorts"
          className="absolute top-4 left-4 z-20 w-10 h-10 rounded-full bg-black/60 backdrop-blur flex items-center justify-center text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </Link>
      <div className="h-[100dvh] overflow-y-scroll snap-y snap-mandatory">
        {isLoading ? (
          <div className="h-[100dvh] flex items-center justify-center text-zinc-600">
            Loading…
          </div>
        ) : list.length === 0 ? (
          <div className="h-[100dvh] flex items-center justify-center text-zinc-600">
            No shorts yet
          </div>
        ) : (
          list.map((item) => <ShortItem key={item.id} item={item} />)
        )}
      </div>
    </div>
  );
}

function ShortItem({ item }: { item: any }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.6 },
    );
    obs.observe(v);
    return () => obs.disconnect();
  }, []);

  return (
    <div className="h-[100dvh] w-full snap-start relative bg-black flex items-center justify-center">
      <video
        ref={ref}
        src={objectUrl(item.mediaPath)}
        loop
        muted
        playsInline
        className="h-full w-full object-cover"
      />
      <div className="absolute right-3 bottom-24 flex flex-col gap-4 items-center text-white">
        <button className="flex flex-col items-center">
          <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur flex items-center justify-center">
            <Heart className="w-5 h-5" />
          </div>
          <span className="text-xs mt-1 font-semibold">
            {formatCount(item.likeCount)}
          </span>
        </button>
        <Link href={`/content/${item.id}`}>
          <button className="flex flex-col items-center">
            <div className="w-11 h-11 rounded-full bg-black/40 backdrop-blur flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <span className="text-xs mt-1 font-semibold">
              {formatCount(item.commentCount)}
            </span>
          </button>
        </Link>
      </div>
      <div className="absolute left-4 right-20 bottom-20 text-white">
        <Link href={`/content/${item.id}`}>
          <h3 className="text-base font-bold">{item.title}</h3>
        </Link>
        <p className="text-xs text-zinc-300 mt-1 line-clamp-2">
          {item.description}
        </p>
      </div>
    </div>
  );
}
