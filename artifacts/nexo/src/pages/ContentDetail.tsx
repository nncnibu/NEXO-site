import { useState } from "react";
import { Link } from "wouter";
import {
  useGetContent,
  useGetComments,
  useAddComment,
  useLikeContent,
  useUnlikeContent,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "@clerk/react";
import {
  Heart,
  MessageCircle,
  Eye,
  Play,
  BookOpen,
  Headphones,
  Film,
  PlayCircle,
} from "lucide-react";
import { objectUrl, formatCount, timeAgo } from "@/lib/media";
import VerifiedBadge from "@/components/VerifiedBadge";

const TYPE_META: Record<string, { label: string; cta: string; Icon: typeof Play }> = {
  audio: { label: "Audio", cta: "Listen", Icon: Headphones },
  comic: { label: "Comic", cta: "Read", Icon: BookOpen },
  short: { label: "Short", cta: "Watch", Icon: PlayCircle },
  long: { label: "Video", cta: "Watch", Icon: Film },
};

export default function ContentDetailPage({ id }: { id: string }) {
  const { data: content, isLoading } = useGetContent(id);
  const { data: comments } = useGetComments(id);
  const { isSignedIn } = useUser();
  const like = useLikeContent();
  const unlike = useUnlikeContent();
  const addComment = useAddComment();
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const [likedOverride, setLikedOverride] = useState<boolean | null>(null);

  if (isLoading || !content) {
    return (
      <div className="px-4 md:px-8 py-8 max-w-4xl mx-auto">
        <div className="aspect-video bg-zinc-900 rounded-2xl animate-pulse" />
      </div>
    );
  }

  const meta = TYPE_META[content.type] ?? TYPE_META.long;
  const Icon = meta.Icon;
  const liked = likedOverride ?? content.liked ?? false;

  async function toggleLike() {
    if (liked) {
      await unlike.mutateAsync({ id });
      setLikedOverride(false);
    } else {
      await like.mutateAsync({ id });
      setLikedOverride(true);
    }
    qc.invalidateQueries();
  }

  async function submitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    await addComment.mutateAsync({ id, data: { body: body.trim() } });
    setBody("");
    qc.invalidateQueries();
  }

  const ownerId = content.ownerId;
  const ownerName = content.ownerUsername;

  return (
    <div className="px-4 md:px-8 py-5 md:py-8 max-w-4xl mx-auto space-y-6">
      <div className="relative aspect-video rounded-3xl overflow-hidden bg-gradient-to-br from-zinc-800 to-zinc-950">
        {content.thumbnailPath ? (
          <img
            src={objectUrl(content.thumbnailPath)}
            alt={content.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Icon className="w-20 h-20 text-zinc-700" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-5 md:p-8">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/90 text-white text-[10px] font-bold uppercase tracking-wider mb-3">
            <Icon className="w-3 h-3" />
            {meta.label}
          </div>
          <h1 className="text-2xl md:text-4xl font-bold text-white tracking-tight">
            {content.title}
          </h1>
          {ownerId ? (
            <Link href={`/user/${ownerId}`}>
              <span className="inline-flex items-center gap-2 mt-3 text-sm text-zinc-200 hover:text-white cursor-pointer">
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-rose-500 to-fuchsia-600 flex items-center justify-center text-[10px] font-bold">
                  {ownerName?.[0]?.toUpperCase()}
                </div>
                {ownerName}
                {content.ownerVerified ? <VerifiedBadge size="sm" /> : null}
              </span>
            </Link>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/watch/${id}`}>
          <button
            data-testid="button-play"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white font-semibold shadow-lg shadow-rose-500/30"
          >
            <Play className="w-4 h-4 fill-white" />
            {meta.cta}
          </button>
        </Link>
        <button
          data-testid="button-like"
          onClick={toggleLike}
          disabled={!isSignedIn}
          className={`inline-flex items-center gap-2 px-5 py-3 rounded-full border transition-colors ${
            liked
              ? "border-rose-500 bg-rose-500/10 text-rose-300"
              : "border-zinc-800 text-zinc-200 hover:border-rose-500/50"
          } disabled:opacity-50`}
        >
          <Heart className={`w-4 h-4 ${liked ? "fill-rose-400" : ""}`} />
          {formatCount(content.likeCount)}
        </button>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 text-sm text-zinc-500">
          <Eye className="w-4 h-4" />
          {formatCount(content.viewCount)} views
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 text-sm text-zinc-500">
          <MessageCircle className="w-4 h-4" />
          {formatCount(content.commentCount)} comments
        </div>
      </div>

      {content.description ? (
        <p className="text-zinc-300 leading-relaxed whitespace-pre-wrap">
          {content.description}
        </p>
      ) : null}

      <section className="pt-4 border-t border-zinc-900">
        <h2 className="text-lg font-bold text-zinc-50 mb-4">Comments</h2>
        {isSignedIn ? (
          <form onSubmit={submitComment} className="flex gap-2 mb-6">
            <input
              data-testid="input-comment"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Say something thoughtful…"
              className="flex-1 px-4 py-3 rounded-2xl bg-zinc-900 border border-zinc-800 focus:border-rose-500 focus:outline-none text-zinc-100 placeholder:text-zinc-600"
              maxLength={1000}
            />
            <button
              data-testid="button-send-comment"
              type="submit"
              disabled={!body.trim() || addComment.isPending}
              className="px-5 rounded-2xl bg-rose-500 hover:bg-rose-400 text-white font-semibold disabled:opacity-40"
            >
              Send
            </button>
          </form>
        ) : (
          <div className="rounded-2xl border border-zinc-800 p-4 text-sm text-zinc-400 mb-6">
            <Link href="/sign-in">
              <span className="text-rose-400 hover:text-rose-300 font-medium cursor-pointer">
                Sign in
              </span>
            </Link>{" "}
            to leave a comment.
          </div>
        )}
        <div className="space-y-4">
          {(comments ?? []).map((c) => (
            <div key={c.id} className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-fuchsia-500 to-violet-600 flex items-center justify-center text-[11px] font-bold text-white shrink-0">
                {c.username?.[0]?.toUpperCase() ?? "?"}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-zinc-100">
                    {c.username}
                  </span>
                  {c.verified ? <VerifiedBadge size="xs" /> : null}
                  <span className="text-xs text-zinc-600">
                    {timeAgo(c.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-zinc-300 mt-0.5 whitespace-pre-wrap">
                  {c.body}
                </p>
              </div>
            </div>
          ))}
          {(!comments || comments.length === 0) && (
            <div className="text-sm text-zinc-600 italic">
              No comments yet — be the first.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
