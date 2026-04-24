import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import {
  useGetContent,
  useGetWatchPosition,
  useUpdateWatchPosition,
} from "@workspace/api-client-react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { objectUrl, formatDuration } from "@/lib/media";

export default function WatchPage({ id }: { id: string }) {
  const [, setLocation] = useLocation();
  const { data: content, isLoading } = useGetContent(id);
  const { data: position } = useGetWatchPosition(id);
  const update = useUpdateWatchPosition();
  const lastSentRef = useRef(0);
  const deltaAccRef = useRef(0);
  const totalWatchedRef = useRef(0);
  const [acked, setAcked] = useState(false);

  useEffect(() => {
    setAcked(false);
  }, [id]);

  if (isLoading || !content) {
    return (
      <div className="min-h-[100dvh] bg-black flex items-center justify-center">
        <div className="text-zinc-600">Loading…</div>
      </div>
    );
  }

  const needsAgeGate = content.ageRestricted && !acked;

  function close() {
    setLocation(`/content/${id}`);
  }

  function persist(positionSec: number, deltaSec: number) {
    deltaAccRef.current += deltaSec;
    const now = Date.now();
    if (now - lastSentRef.current < 5000) return;
    lastSentRef.current = now;
    const flush = Math.floor(deltaAccRef.current);
    deltaAccRef.current -= flush;
    if (flush <= 0 && positionSec === 0) return;
    update.mutate({
      id,
      data: {
        positionSec: Math.floor(positionSec),
        deltaSec: flush,
        durationSec: content?.durationSec ?? null,
      },
    });
  }

  if (needsAgeGate) {
    return (
      <AgeGate
        title={content.title}
        onConfirm={() => setAcked(true)}
        onCancel={close}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      <header className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent">
        <button
          data-testid="button-close-player"
          onClick={close}
          className="w-10 h-10 rounded-full bg-black/60 backdrop-blur flex items-center justify-center text-white hover:bg-black/80"
        >
          <X className="w-5 h-5" />
        </button>
        <h2 className="text-sm font-semibold text-white truncate flex-1 text-center mx-4">
          {content.title}
        </h2>
        <div className="w-10" />
      </header>
      {content.type === "audio" ? (
        <AudioPlayer content={content} startAt={position?.positionSec ?? 0} onTime={persist} totalWatchedRef={totalWatchedRef} />
      ) : content.type === "comic" ? (
        <ComicReader content={content} startAt={position?.positionSec ?? 0} onPage={persist} totalWatchedRef={totalWatchedRef} />
      ) : (
        <VideoPlayer content={content} startAt={position?.positionSec ?? 0} onTime={persist} totalWatchedRef={totalWatchedRef} />
      )}
    </div>
  );
}

function AgeGate({
  title,
  onConfirm,
  onCancel,
}: {
  title: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-6">
      <div className="max-w-sm w-full rounded-3xl bg-zinc-950 border border-rose-500/40 p-6 text-center">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-rose-500/20 text-rose-400 text-xl font-bold mb-4">
          18+
        </div>
        <h2 className="text-lg font-bold text-zinc-50">Age-restricted content</h2>
        <p className="text-sm text-zinc-400 mt-2">
          "{title}" is intended for adults. Please confirm you are 18 or older to continue.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <button
            data-testid="button-age-cancel"
            onClick={onCancel}
            className="py-2.5 rounded-xl border border-zinc-800 text-zinc-300 text-sm font-medium"
          >
            Go back
          </button>
          <button
            data-testid="button-age-confirm"
            onClick={onConfirm}
            className="py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-sm font-semibold"
          >
            I'm 18+
          </button>
        </div>
      </div>
    </div>
  );
}

function AudioPlayer({
  content,
  startAt,
  onTime,
}: {
  content: any;
  startAt: number;
  onTime: (pos: number, deltaSec: number) => void;
  totalWatchedRef: React.MutableRefObject<number>;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const lastTickRef = useRef(Date.now());
  const playingRef = useRef(false);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = startAt;
  }, [startAt]);

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6">
      <div className="w-72 h-72 max-w-full rounded-3xl overflow-hidden bg-gradient-to-br from-fuchsia-600 to-rose-600 shadow-2xl shadow-rose-500/30">
        {content.thumbnailPath ? (
          <img
            src={objectUrl(content.thumbnailPath)}
            alt={content.title}
            className="w-full h-full object-cover"
          />
        ) : null}
      </div>
      <h2 className="mt-6 text-xl font-bold text-white text-center">
        {content.title}
      </h2>
      <div className="mt-8 w-full max-w-md">
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={1}
          value={time}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (audioRef.current) audioRef.current.currentTime = v;
            setTime(v);
          }}
          className="w-full accent-rose-500"
        />
        <div className="flex justify-between text-xs text-zinc-500 mt-2 font-mono">
          <span>{formatDuration(time)}</span>
          <span>{formatDuration(duration)}</span>
        </div>
        <audio
          ref={audioRef}
          src={objectUrl(content.mediaPath)}
          controls
          autoPlay
          className="w-full mt-4"
          onPlay={() => {
            playingRef.current = true;
            lastTickRef.current = Date.now();
          }}
          onPause={() => {
            playingRef.current = false;
          }}
          onLoadedMetadata={(e) =>
            setDuration((e.target as HTMLAudioElement).duration)
          }
          onTimeUpdate={(e) => {
            const t = (e.target as HTMLAudioElement).currentTime;
            setTime(t);
            const now = Date.now();
            const delta = playingRef.current
              ? (now - lastTickRef.current) / 1000
              : 0;
            lastTickRef.current = now;
            onTime(t, delta);
          }}
        />
      </div>
    </div>
  );
}

function VideoPlayer({
  content,
  startAt,
  onTime,
}: {
  content: any;
  startAt: number;
  onTime: (pos: number, deltaSec: number) => void;
  totalWatchedRef: React.MutableRefObject<number>;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastTickRef = useRef(Date.now());
  const playingRef = useRef(false);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = startAt;
  }, [startAt]);

  return (
    <div className="flex-1 flex items-center justify-center bg-black">
      <video
        ref={videoRef}
        src={objectUrl(content.mediaPath)}
        controls
        autoPlay
        playsInline
        className="max-h-[100dvh] max-w-full"
        onPlay={() => {
          playingRef.current = true;
          lastTickRef.current = Date.now();
        }}
        onPause={() => {
          playingRef.current = false;
        }}
        onTimeUpdate={(e) => {
          const t = (e.target as HTMLVideoElement).currentTime;
          const now = Date.now();
          const delta = playingRef.current
            ? (now - lastTickRef.current) / 1000
            : 0;
          lastTickRef.current = now;
          onTime(t, delta);
        }}
      />
    </div>
  );
}

function ComicReader({
  content,
  startAt,
  onPage,
}: {
  content: any;
  startAt: number;
  onPage: (pos: number, deltaSec: number) => void;
  totalWatchedRef: React.MutableRefObject<number>;
}) {
  const pages: { imagePath: string }[] = content.comicPages ?? [];
  const fallback = content.mediaPath
    ? [{ imagePath: content.mediaPath }]
    : [];
  const list = pages.length > 0 ? pages : fallback;
  const [idx, setIdx] = useState(Math.min(Math.floor(startAt), Math.max(0, list.length - 1)));
  const enterRef = useRef(Date.now());

  useEffect(() => {
    const elapsed = (Date.now() - enterRef.current) / 1000;
    enterRef.current = Date.now();
    onPage(idx, elapsed);
  }, [idx]);

  if (list.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-zinc-600">
        No pages available
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center bg-black relative">
      <img
        src={objectUrl(list[idx].imagePath)}
        alt={`Page ${idx + 1}`}
        className="max-h-[100dvh] max-w-full object-contain"
      />
      <button
        onClick={() => setIdx((i) => Math.max(0, i - 1))}
        disabled={idx === 0}
        className="absolute left-2 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/60 backdrop-blur flex items-center justify-center text-white disabled:opacity-30"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>
      <button
        onClick={() => setIdx((i) => Math.min(list.length - 1, i + 1))}
        disabled={idx === list.length - 1}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-black/60 backdrop-blur flex items-center justify-center text-white disabled:opacity-30"
      >
        <ChevronRight className="w-6 h-6" />
      </button>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/70 text-white text-xs font-mono">
        {idx + 1} / {list.length}
      </div>
    </div>
  );
}
