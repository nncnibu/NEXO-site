import { useState, useEffect } from "react";
import {
  useGetMe,
  useUpdateMe,
  useGetMyWatchTime,
  useGetUserUploads,
} from "@workspace/api-client-react";
import { useClerk } from "@clerk/react";
import { Link } from "wouter";
import { Pencil, LogOut, Lock, Download, Shield } from "lucide-react";
import ContentGrid from "@/components/ContentGrid";
import VerifiedBadge from "@/components/VerifiedBadge";
import { formatDuration } from "@/lib/media";

export default function ProfilePage() {
  const { data: me, isLoading } = useGetMe();
  const { data: watchTime } = useGetMyWatchTime();
  const { data: uploads, isLoading: uploadsLoading } = useGetUserUploads(
    me?.id ?? "",
  );
  const update = useUpdateMe();
  const { signOut } = useClerk();

  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [installPrompt, setInstallPrompt] = useState<any>(null);

  useEffect(() => {
    if (me) {
      setDisplayName(me.displayName ?? "");
      setBio(me.bio ?? "");
    }
  }, [me?.id]);

  useEffect(() => {
    function handler(e: any) {
      e.preventDefault();
      setInstallPrompt(e);
    }
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (isLoading || !me) {
    return (
      <div className="px-4 md:px-8 py-8 max-w-4xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-32 bg-zinc-900 rounded-2xl" />
          <div className="h-20 bg-zinc-900 rounded-2xl" />
        </div>
      </div>
    );
  }

  async function save() {
    await update.mutateAsync({ data: { displayName, bio } });
    setEditing(false);
  }

  return (
    <div className="px-4 md:px-8 py-5 md:py-8 max-w-4xl mx-auto space-y-8">
      <div className="rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-950 to-rose-950/40 border border-zinc-800 p-6 md:p-8">
        <div className="flex items-start gap-5">
          <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-rose-500 to-fuchsia-600 flex items-center justify-center text-white text-2xl font-bold shrink-0">
            {me.displayName?.[0]?.toUpperCase() ?? "N"}
          </div>
          <div className="flex-1 min-w-0">
            {editing ? (
              <div className="space-y-3">
                <input
                  data-testid="input-display-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100"
                  placeholder="Your name"
                />
                <textarea
                  data-testid="input-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  maxLength={300}
                  placeholder="Tell people what you make"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-100 resize-none"
                />
                <div className="flex gap-2">
                  <button
                    data-testid="button-save-profile"
                    onClick={save}
                    disabled={update.isPending}
                    className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-sm font-semibold"
                  >
                    {update.isPending ? "Saving…" : "Save"}
                  </button>
                  <button
                    onClick={() => setEditing(false)}
                    className="px-4 py-2 rounded-lg border border-zinc-800 text-zinc-300 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-bold text-zinc-50 truncate">
                    {me.displayName}
                  </h1>
                  {me.verified ? <VerifiedBadge size="md" /> : null}
                  {me.role !== "user" ? (
                    <span
                      data-testid={`badge-role-${me.role}`}
                      className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        me.role === "owner"
                          ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                          : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                      }`}
                    >
                      <Shield className="w-3 h-3" />
                      {me.role}
                    </span>
                  ) : null}
                </div>
                {me.bio ? (
                  <p className="text-sm text-zinc-400 mt-1.5">{me.bio}</p>
                ) : (
                  <p className="text-sm text-zinc-600 mt-1.5 italic">
                    No bio yet
                  </p>
                )}
                <div className="flex items-center gap-4 mt-3 text-sm text-zinc-500">
                  <span>
                    <strong className="text-zinc-200">{me.followers ?? 0}</strong> followers
                  </span>
                  <span>
                    <strong className="text-zinc-200">{me.following ?? 0}</strong> following
                  </span>
                  <span>
                    <strong className="text-zinc-200">{me.uploadCount ?? 0}</strong> uploads
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mt-4">
                  <button
                    data-testid="button-edit-profile"
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-800 hover:border-zinc-700 text-zinc-200 text-xs font-medium"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    data-testid="button-sign-out"
                    onClick={() => signOut()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-800 hover:border-rose-500/50 text-zinc-200 text-xs font-medium"
                  >
                    <LogOut className="w-3 h-3" />
                    Sign out
                  </button>
                  {me.role === "admin" || me.role === "owner" ? (
                    <Link href="/admin">
                      <button
                        data-testid="button-admin-dashboard"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-semibold shadow-lg shadow-amber-500/20"
                      >
                        <Shield className="w-3 h-3" />
                        Admin
                      </button>
                    </Link>
                  ) : null}
                  {installPrompt ? (
                    <button
                      data-testid="button-install-pwa"
                      onClick={async () => {
                        installPrompt.prompt();
                        await installPrompt.userChoice;
                        setInstallPrompt(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500 hover:bg-rose-400 text-white text-xs font-semibold"
                    >
                      <Download className="w-3 h-3" />
                      Install Nexo
                    </button>
                  ) : null}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <section className="rounded-2xl bg-zinc-950 border border-zinc-800 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Lock className="w-4 h-4 text-zinc-500" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Private watch time
          </h2>
          <span className="text-xs text-zinc-600">— only visible to you</span>
        </div>
        <div className="text-3xl font-bold text-zinc-50">
          {formatDuration(watchTime?.totalSeconds ?? 0)}
        </div>
        <div className="text-xs text-zinc-500 mt-1">
          ~{(watchTime?.totalHours ?? 0).toFixed(1)} hours total
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-zinc-50 mb-4">Your uploads</h2>
        <ContentGrid
          items={uploads}
          isLoading={uploadsLoading}
          emptyTitle="You haven't published yet"
          emptyBody="Tap the Upload button to put your first piece on Nexo."
        />
      </section>
    </div>
  );
}
