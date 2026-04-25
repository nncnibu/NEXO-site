import { useState } from "react";
import { Link, Redirect } from "wouter";
import {
  useGetMe,
  useAdminListUsers,
  useAdminListContent,
  useAdminBanUser,
  useAdminVerifyUser,
  useAdminSetUserRole,
  useAdminDeleteUser,
  useAdminDeleteContent,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Shield,
  Users,
  FileVideo,
  BadgeCheck,
  Ban,
  CheckCircle2,
  Trash2,
  Search,
  Crown,
  Headphones,
  Film,
  PlayCircle,
  BookOpen,
} from "lucide-react";
import VerifiedBadge from "@/components/VerifiedBadge";
import { formatCount, timeAgo } from "@/lib/media";

const TYPE_ICON: Record<string, typeof Headphones> = {
  audio: Headphones,
  comic: BookOpen,
  short: PlayCircle,
  long: Film,
};

export default function AdminPage() {
  const { data: me, isLoading: meLoading } = useGetMe();
  const [tab, setTab] = useState<"users" | "content">("users");
  const [query, setQuery] = useState("");

  if (meLoading) {
    return (
      <div className="px-4 md:px-8 py-8 max-w-6xl mx-auto">
        <div className="h-32 bg-zinc-900 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!me || (me.role !== "admin" && me.role !== "owner")) {
    return <Redirect to="/" />;
  }

  return (
    <div className="px-4 md:px-8 py-5 md:py-8 max-w-6xl mx-auto space-y-6">
      <header className="rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-zinc-950 to-zinc-950 p-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/30">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-zinc-50 tracking-tight">
              Admin Dashboard
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Logged in as{" "}
              <strong className="text-zinc-200">{me.displayName}</strong>{" "}
              <span className="inline-flex items-center gap-1 ml-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 align-middle">
                {me.role === "owner" ? <Crown className="w-3 h-3" /> : <Shield className="w-3 h-3" />}
                {me.role}
              </span>
            </p>
          </div>
        </div>
      </header>

      <div className="flex gap-2">
        <button
          data-testid="tab-users"
          onClick={() => setTab("users")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
            tab === "users"
              ? "bg-zinc-100 text-zinc-950"
              : "bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <Users className="w-4 h-4" />
          Users
        </button>
        <button
          data-testid="tab-content"
          onClick={() => setTab("content")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
            tab === "content"
              ? "bg-zinc-100 text-zinc-950"
              : "bg-zinc-900 text-zinc-400 hover:text-zinc-100"
          }`}
        >
          <FileVideo className="w-4 h-4" />
          Content
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
        <input
          data-testid="input-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tab === "users" ? "Search users…" : "Search content…"}
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-zinc-900 border border-zinc-800 focus:border-rose-500/60 focus:outline-none text-zinc-100 placeholder:text-zinc-600"
        />
      </div>

      {tab === "users" ? (
        <UsersTab query={query.trim().toLowerCase()} myRole={me.role} myId={me.id} />
      ) : (
        <ContentTab query={query.trim().toLowerCase()} />
      )}
    </div>
  );
}

function UsersTab({
  query,
  myRole,
  myId,
}: {
  query: string;
  myRole: string;
  myId: string;
}) {
  const { data: users, isLoading } = useAdminListUsers();
  const ban = useAdminBanUser();
  const verify = useAdminVerifyUser();
  const setRole = useAdminSetUserRole();
  const remove = useAdminDeleteUser();
  const qc = useQueryClient();

  const filtered = (users ?? []).filter((u) => {
    if (!query) return true;
    return (
      u.username.toLowerCase().includes(query) ||
      u.displayName.toLowerCase().includes(query) ||
      (u.email ?? "").toLowerCase().includes(query)
    );
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-20 rounded-2xl bg-zinc-900 animate-pulse" />
        ))}
      </div>
    );
  }

  async function refresh() {
    await qc.invalidateQueries();
  }

  return (
    <div className="space-y-2">
      <div className="text-xs text-zinc-500 px-1">
        {filtered.length} {filtered.length === 1 ? "user" : "users"}
      </div>
      {filtered.map((u) => {
        const isMe = u.id === myId;
        const isOwner = u.role === "owner";
        return (
          <div
            key={u.id}
            data-testid={`row-user-${u.id}`}
            className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4 flex flex-col md:flex-row md:items-center gap-4"
          >
            <Link href={`/user/${u.id}`}>
              <div className="flex items-center gap-3 cursor-pointer min-w-0 flex-1">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-fuchsia-500 to-violet-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
                  {u.displayName?.[0]?.toUpperCase() ?? "?"}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-semibold text-zinc-100 truncate">
                      {u.displayName}
                    </span>
                    {u.verified ? <VerifiedBadge size="xs" /> : null}
                    {isOwner ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        <Crown className="w-3 h-3" />
                        Owner
                      </span>
                    ) : u.role === "admin" ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                        <Shield className="w-3 h-3" />
                        Admin
                      </span>
                    ) : null}
                    {u.banned ? (
                      <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">
                        Banned
                      </span>
                    ) : null}
                  </div>
                  <div className="text-xs text-zinc-500 truncate">
                    @{u.username} · {u.email ?? "—"}
                  </div>
                  <div className="text-[11px] text-zinc-600 mt-0.5">
                    {u.uploadCount ?? 0} uploads · {u.followers ?? 0} followers · joined {timeAgo(u.createdAt)}
                  </div>
                </div>
              </div>
            </Link>

            <div className="flex flex-wrap gap-2">
              <button
                data-testid={`button-verify-${u.id}`}
                disabled={verify.isPending}
                onClick={async () => {
                  await verify.mutateAsync({ id: u.id, data: { verified: !u.verified } });
                  await refresh();
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  u.verified
                    ? "bg-sky-500/15 text-sky-300 border border-sky-500/30 hover:bg-sky-500/25"
                    : "bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-sky-500/50"
                }`}
              >
                <BadgeCheck className="w-3.5 h-3.5" />
                {u.verified ? "Verified" : "Verify"}
              </button>

              {!isOwner && !isMe ? (
                <button
                  data-testid={`button-ban-${u.id}`}
                  disabled={ban.isPending}
                  onClick={async () => {
                    await ban.mutateAsync({ id: u.id, data: { banned: !u.banned } });
                    await refresh();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                    u.banned
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25"
                      : "bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-amber-500/50"
                  }`}
                >
                  {u.banned ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Unban
                    </>
                  ) : (
                    <>
                      <Ban className="w-3.5 h-3.5" />
                      Ban
                    </>
                  )}
                </button>
              ) : null}

              {myRole === "owner" && !isMe ? (
                <select
                  data-testid={`select-role-${u.id}`}
                  value={u.role}
                  disabled={setRole.isPending}
                  onChange={async (e) => {
                    await setRole.mutateAsync({
                      id: u.id,
                      data: { role: e.target.value as "owner" | "admin" | "user" },
                    });
                    await refresh();
                  }}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold bg-zinc-900 border border-zinc-800 text-zinc-200 focus:border-amber-500/60 focus:outline-none cursor-pointer"
                >
                  <option value="user">user</option>
                  <option value="admin">admin</option>
                  <option value="owner">owner</option>
                </select>
              ) : null}

              {!isOwner && !isMe ? (
                <button
                  data-testid={`button-delete-user-${u.id}`}
                  disabled={remove.isPending}
                  onClick={async () => {
                    if (!confirm(`Permanently remove @${u.username}? All their content will be deleted.`)) return;
                    await remove.mutateAsync({ id: u.id });
                    await refresh();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-zinc-900 text-rose-400 border border-zinc-800 hover:border-rose-500/60"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              ) : null}
            </div>
          </div>
        );
      })}
      {filtered.length === 0 ? (
        <div className="text-center text-sm text-zinc-500 py-12">
          No users match your search.
        </div>
      ) : null}
    </div>
  );
}

function ContentTab({ query }: { query: string }) {
  const { data: content, isLoading } = useAdminListContent();
  const remove = useAdminDeleteContent();
  const qc = useQueryClient();

  const filtered = (content ?? []).filter((c) => {
    if (!query) return true;
    return (
      c.title.toLowerCase().includes(query) ||
      c.ownerUsername.toLowerCase().includes(query) ||
      c.category.toLowerCase().includes(query) ||
      c.type.toLowerCase().includes(query)
    );
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-20 rounded-2xl bg-zinc-900 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="text-xs text-zinc-500 px-1">
        {filtered.length} {filtered.length === 1 ? "item" : "items"}
      </div>
      {filtered.map((c) => {
        const Icon = TYPE_ICON[c.type] ?? Film;
        return (
          <div
            key={c.id}
            data-testid={`row-content-${c.id}`}
            className="rounded-2xl bg-zinc-950 border border-zinc-800 p-4 flex flex-col md:flex-row md:items-center gap-4"
          >
            <Link href={`/content/${c.id}`}>
              <div className="flex items-center gap-3 cursor-pointer min-w-0 flex-1">
                <div className="w-11 h-11 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-zinc-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-zinc-100 truncate">
                      {c.title}
                    </span>
                    <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                      {c.type}
                    </span>
                    {c.ageRestricted ? (
                      <span className="inline-flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                        18+
                      </span>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-zinc-500 mt-0.5">
                    <span>by {c.ownerUsername}</span>
                    {c.ownerVerified ? <VerifiedBadge size="xs" /> : null}
                    <span className="text-zinc-700">·</span>
                    <span>{c.category}</span>
                  </div>
                  <div className="text-[11px] text-zinc-600 mt-0.5">
                    {formatCount(c.viewCount)} views · {formatCount(c.likeCount)} likes · {timeAgo(c.createdAt)}
                  </div>
                </div>
              </div>
            </Link>

            <button
              data-testid={`button-delete-content-${c.id}`}
              disabled={remove.isPending}
              onClick={async () => {
                if (!confirm(`Delete "${c.title}"? This cannot be undone.`)) return;
                await remove.mutateAsync({ id: c.id });
                await qc.invalidateQueries();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-zinc-900 text-rose-400 border border-zinc-800 hover:border-rose-500/60 self-start md:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        );
      })}
      {filtered.length === 0 ? (
        <div className="text-center text-sm text-zinc-500 py-12">
          No content matches your search.
        </div>
      ) : null}
    </div>
  );
}
