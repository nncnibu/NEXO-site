import { Link } from "wouter";
import type { Content } from "@workspace/api-client-react";
import { objectUrl, formatCount, formatDuration } from "@/lib/media";
import { Heart, MessageCircle, Eye, Headphones, BookOpen, Film, PlayCircle } from "lucide-react";
import VerifiedBadge from "./VerifiedBadge";

const TYPE_META: Record<string, { label: string; Icon: typeof Headphones }> = {
  audio: { label: "Audio", Icon: Headphones },
  comic: { label: "Comic", Icon: BookOpen },
  short: { label: "Short", Icon: PlayCircle },
  long: { label: "Video", Icon: Film },
};

export default function ContentCard({ content }: { content: Content }) {
  const meta = TYPE_META[content.type] ?? TYPE_META.long;
  const Icon = meta.Icon;
  const thumb = objectUrl(content.thumbnailPath ?? null);

  return (
    <Link href={`/content/${content.id}`}>
      <div
        data-testid={`card-content-${content.id}`}
        className="group cursor-pointer overflow-hidden rounded-2xl bg-zinc-900/60 border border-zinc-800/60 hover:border-zinc-700 transition-all hover:scale-[1.02] active:scale-[0.99]"
      >
        <div className="relative aspect-[16/10] bg-gradient-to-br from-zinc-800 to-zinc-950 overflow-hidden">
          {thumb ? (
            <img
              src={thumb}
              alt={content.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Icon className="w-12 h-12 text-zinc-700" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
          <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2 py-1 rounded-full bg-black/60 backdrop-blur text-white text-[10px] font-semibold uppercase tracking-wider">
            <Icon className="w-3 h-3" />
            {meta.label}
          </div>
          {content.ageRestricted ? (
            <div className="absolute top-2 right-2 px-2 py-1 rounded-md bg-rose-500/90 text-white text-[10px] font-bold">
              18+
            </div>
          ) : null}
          {content.durationSec ? (
            <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-mono">
              {formatDuration(content.durationSec)}
            </div>
          ) : null}
        </div>
        <div className="p-3">
          <h3 className="text-sm font-semibold text-zinc-100 line-clamp-2 leading-tight">
            {content.title}
          </h3>
          <div className="flex items-center gap-1 text-xs text-zinc-500 mt-1">
            <span className="truncate">{content.ownerUsername}</span>
            {content.ownerVerified ? <VerifiedBadge size="xs" /> : null}
            <span className="text-zinc-700">•</span>
            <span className="truncate">{content.category}</span>
          </div>
          <div className="flex items-center gap-3 mt-2 text-xs text-zinc-500">
            <span className="flex items-center gap-1">
              <Eye className="w-3 h-3" />
              {formatCount(content.viewCount)}
            </span>
            <span className="flex items-center gap-1">
              <Heart className="w-3 h-3" />
              {formatCount(content.likeCount)}
            </span>
            <span className="flex items-center gap-1">
              <MessageCircle className="w-3 h-3" />
              {formatCount(content.commentCount)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
