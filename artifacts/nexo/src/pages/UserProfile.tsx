import {
  useGetUser,
  useGetUserUploads,
  useGetFollowState,
  useFollowUser,
  useUnfollowUser,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { UserPlus, UserCheck, Shield } from "lucide-react";
import ContentGrid from "@/components/ContentGrid";
import VerifiedBadge from "@/components/VerifiedBadge";

export default function UserProfilePage({ id }: { id: string }) {
  const { data: user, isLoading } = useGetUser(id);
  const { data: uploads, isLoading: uploadsLoading } = useGetUserUploads(id);
  const { data: follow } = useGetFollowState(id);
  const follower = useFollowUser();
  const unfollower = useUnfollowUser();
  const qc = useQueryClient();

  async function toggle() {
    if (follow?.following) {
      await unfollower.mutateAsync({ id });
    } else {
      await follower.mutateAsync({ id });
    }
    qc.invalidateQueries();
  }

  if (isLoading || !user) {
    return (
      <div className="px-4 md:px-8 py-8 max-w-4xl mx-auto">
        <div className="h-40 bg-zinc-900 rounded-2xl animate-pulse" />
      </div>
    );
  }

  const isFollowing = !!follow?.following;

  return (
    <div className="px-4 md:px-8 py-5 md:py-8 max-w-4xl mx-auto space-y-8">
      <div className="rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-950 to-fuchsia-950/40 border border-zinc-800 p-6 md:p-8">
        <div className="flex items-start gap-5">
          <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-fuchsia-500 to-violet-600 flex items-center justify-center text-white text-2xl font-bold shrink-0">
            {user.displayName?.[0]?.toUpperCase() ?? "?"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-zinc-50 truncate">
                {user.displayName}
              </h1>
              {user.verified ? <VerifiedBadge size="md" /> : null}
              {user.role !== "user" ? (
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    user.role === "owner"
                      ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                      : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                  }`}
                >
                  <Shield className="w-3 h-3" />
                  {user.role}
                </span>
              ) : null}
              {user.banned ? (
                <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400 border border-zinc-700">
                  Banned
                </span>
              ) : null}
            </div>
            <div className="text-xs text-zinc-500 mt-0.5">@{user.username}</div>
            {user.bio ? (
              <p className="text-sm text-zinc-400 mt-1.5">{user.bio}</p>
            ) : null}
            <div className="flex items-center gap-4 mt-3 text-sm text-zinc-500">
              <span>
                <strong className="text-zinc-200">{user.followers ?? 0}</strong> followers
              </span>
              <span>
                <strong className="text-zinc-200">{user.uploadCount ?? 0}</strong> uploads
              </span>
            </div>
            <button
              data-testid="button-toggle-follow"
              onClick={toggle}
              disabled={follower.isPending || unfollower.isPending}
              className={`mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-semibold transition-colors ${
                isFollowing
                  ? "border border-zinc-700 text-zinc-200 hover:border-rose-500/50"
                  : "bg-rose-500 hover:bg-rose-400 text-white"
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="w-4 h-4" /> Following
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" /> Follow
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <section>
        <h2 className="text-xl font-bold text-zinc-50 mb-4">Their uploads</h2>
        <ContentGrid
          items={uploads}
          isLoading={uploadsLoading}
          emptyTitle="Nothing published yet"
          emptyBody="When they release something, you'll see it here."
        />
      </section>
    </div>
  );
}
