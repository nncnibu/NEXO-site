import { useState } from "react";
import { useLocation } from "wouter";
import {
  useCreateContent,
  ContentType,
  type ContentType as ContentTypeT,
} from "@workspace/api-client-react";
import { useUpload } from "@workspace/object-storage-web";
import {
  Headphones,
  BookOpen,
  Film,
  PlayCircle,
  Upload as UploadIcon,
  Image as ImageIcon,
  CheckCircle2,
} from "lucide-react";

const TYPES = [
  { key: ContentType.audio, label: "Audio Series", Icon: Headphones, accept: "audio/*" },
  { key: ContentType.comic, label: "Comic", Icon: BookOpen, accept: "image/*" },
  { key: ContentType.short, label: "Short Video", Icon: PlayCircle, accept: "video/*" },
  { key: ContentType.long, label: "Long Video", Icon: Film, accept: "video/*" },
] as const;

export default function UploadPage() {
  const [, setLocation] = useLocation();
  const [type, setType] = useState<ContentType>("audio");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [ageRestricted, setAgeRestricted] = useState(false);
  const [thumbnailPath, setThumbnailPath] = useState<string | null>(null);
  const [mediaPath, setMediaPath] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const create = useCreateContent();

  const basePath = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/storage`;

  const thumbUpload = useUpload({
    basePath,
    onSuccess: (r: { objectPath: string }) => setThumbnailPath(r.objectPath),
    onError: (e: Error) => setError(`Thumbnail upload failed: ${e.message}`),
  });

  const mediaUpload = useUpload({
    basePath,
    onSuccess: (r: { objectPath: string }) => setMediaPath(r.objectPath),
    onError: (e: Error) => setError(`Media upload failed: ${e.message}`),
  });

  const selected = TYPES.find((t) => t.key === type)!;
  const canSubmit =
    title.trim().length >= 2 &&
    category.trim().length >= 2 &&
    !!mediaPath &&
    !create.isPending;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!mediaPath) {
      setError("Upload your media file before publishing.");
      return;
    }
    try {
      const result = await create.mutateAsync({
        data: {
          type: type as any,
          title: title.trim(),
          description: description.trim(),
          category: category.trim(),
          thumbnailPath: thumbnailPath ?? undefined,
          mediaPath,
          ageRestricted,
        },
      });
      setLocation(`/content/${result.id}`);
    } catch (err: any) {
      setError(err?.message ?? "Failed to publish");
    }
  }

  return (
    <div className="px-4 md:px-8 py-5 md:py-8 max-w-3xl mx-auto">
      <header className="mb-8">
        <h1 className="text-3xl md:text-4xl font-bold text-zinc-50 tracking-tight">
          Publish to Nexo
        </h1>
        <p className="text-zinc-500 mt-1">
          Upload your work and let listeners find it tonight.
        </p>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {TYPES.map(({ key, label, Icon }) => {
          const active = type === key;
          return (
            <button
              key={key}
              data-testid={`type-${key}`}
              type="button"
              onClick={() => setType(key)}
              className={`p-4 rounded-2xl border text-left transition-all ${
                active
                  ? "border-rose-500 bg-rose-500/10"
                  : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
              }`}
            >
              <Icon
                className={`w-5 h-5 ${active ? "text-rose-400" : "text-zinc-400"}`}
              />
              <div
                className={`mt-2 text-sm font-semibold ${active ? "text-rose-100" : "text-zinc-200"}`}
              >
                {label}
              </div>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="text-sm font-medium text-zinc-300">Title</label>
          <input
            data-testid="input-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            minLength={2}
            maxLength={120}
            placeholder="Episode 12: The night we lost the signal"
            className="mt-1.5 w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-rose-500 focus:outline-none text-zinc-100 placeholder:text-zinc-600"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-zinc-300">
            Description
          </label>
          <textarea
            data-testid="input-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            maxLength={2000}
            placeholder="What is this about? Who is it for?"
            className="mt-1.5 w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-rose-500 focus:outline-none text-zinc-100 placeholder:text-zinc-600 resize-none"
          />
        </div>

        <div>
          <label className="text-sm font-medium text-zinc-300">Category</label>
          <input
            data-testid="input-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
            placeholder="Sci-fi, Comedy, True crime, Lo-fi…"
            className="mt-1.5 w-full px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-rose-500 focus:outline-none text-zinc-100 placeholder:text-zinc-600"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <UploadField
            label="Thumbnail"
            uploadedPath={thumbnailPath}
            isUploading={thumbUpload.isUploading}
            progress={thumbUpload.progress}
            accept="image/*"
            Icon={ImageIcon}
            onPick={(file) => thumbUpload.uploadFile(file)}
            optional
          />
          <UploadField
            label={`${selected.label} file`}
            uploadedPath={mediaPath}
            isUploading={mediaUpload.isUploading}
            progress={mediaUpload.progress}
            accept={selected.accept}
            Icon={UploadIcon}
            onPick={(file) => mediaUpload.uploadFile(file)}
          />
        </div>

        <label className="flex items-center gap-3 p-4 rounded-xl bg-zinc-950 border border-zinc-800 cursor-pointer">
          <input
            data-testid="input-age-restricted"
            type="checkbox"
            checked={ageRestricted}
            onChange={(e) => setAgeRestricted(e.target.checked)}
            className="w-5 h-5 accent-rose-500"
          />
          <div>
            <div className="text-sm font-semibold text-zinc-100">
              Age restricted (18+)
            </div>
            <div className="text-xs text-zinc-500">
              Listeners will see a confirmation gate before this plays.
            </div>
          </div>
        </label>

        {error ? (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        ) : null}

        <button
          data-testid="button-publish"
          type="submit"
          disabled={!canSubmit}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-500 to-fuchsia-600 text-white font-semibold disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-rose-500/20"
        >
          {create.isPending ? "Publishing…" : "Publish"}
        </button>
      </form>
    </div>
  );
}

function UploadField({
  label,
  uploadedPath,
  isUploading,
  progress,
  accept,
  Icon,
  onPick,
  optional,
}: {
  label: string;
  uploadedPath: string | null;
  isUploading: boolean;
  progress: number;
  accept: string;
  Icon: typeof UploadIcon;
  onPick: (file: File) => void;
  optional?: boolean;
}) {
  return (
    <label
      className={`block rounded-2xl border-2 border-dashed p-5 cursor-pointer transition-colors ${
        uploadedPath
          ? "border-emerald-500/40 bg-emerald-500/5"
          : "border-zinc-800 bg-zinc-950 hover:border-zinc-700"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-zinc-100">
          {label}{" "}
          {optional ? (
            <span className="text-zinc-600 font-normal">(optional)</span>
          ) : null}
        </div>
        {uploadedPath ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
        ) : (
          <Icon className="w-5 h-5 text-zinc-500" />
        )}
      </div>
      {isUploading ? (
        <div className="mt-3">
          <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-rose-500 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-zinc-500">
            Uploading… {Math.round(progress)}%
          </div>
        </div>
      ) : uploadedPath ? (
        <div className="mt-2 text-xs text-emerald-400 truncate">
          Uploaded
        </div>
      ) : (
        <div className="mt-2 text-xs text-zinc-500">
          Tap to choose a file
        </div>
      )}
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
        }}
      />
    </label>
  );
}
