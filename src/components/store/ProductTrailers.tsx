import { useEffect, useRef, useState } from "react";
import { Film, Play } from "lucide-react";
import type Hls from "hls.js";
import type { ProductVideo } from "@/data/products";

export function SteamVideoPlayer({ video, framed = true }: { video: ProductVideo; framed?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let cancelled = false;
    let hls: Hls | null = null;
    setFailed(false);

    async function attach() {
      try {
        if (element?.canPlayType("application/vnd.apple.mpegurl")) {
          element.src = video.videoUrl;
          return;
        }
        const { default: HlsConstructor } = await import("hls.js");
        if (cancelled || !element) return;
        if (!HlsConstructor.isSupported()) {
          setFailed(true);
          return;
        }
        hls = new HlsConstructor();
        hls.on(HlsConstructor.Events.ERROR, (_event, data) => {
          if (data.fatal) setFailed(true);
        });
        hls.loadSource(video.videoUrl);
        hls.attachMedia(element);
      } catch {
        if (!cancelled) setFailed(true);
      }
    }

    void attach();
    return () => {
      cancelled = true;
      hls?.destroy();
      element.removeAttribute("src");
    };
  }, [video.videoUrl]);

  return (
    <div className={framed ? "overflow-hidden rounded-2xl border border-border bg-card" : undefined}>
      <video ref={ref} controls preload="metadata" poster={video.thumbnailUrl ?? undefined} className="aspect-video w-full bg-card object-contain" aria-label={video.title} />
      {failed && <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">เบราว์เซอร์นี้เล่นวิดีโอไม่ได้ กรุณาลองเปิดในเบราว์เซอร์อื่น</p>}
    </div>
  );
}

export function ProductTrailers({ videos }: { videos: ProductVideo[] }) {
  const [index, setIndex] = useState(0);
  if (videos.length === 0) return null;
  const current = videos[Math.min(index, videos.length - 1)];
  if (!current) return null;

  return (
    <section className="mt-10 border-t border-border pt-8" aria-labelledby="trailers-heading">
      <div className="mb-4 flex items-center gap-3">
        <Film className="size-5 text-primary" />
        <div><h2 id="trailers-heading" className="text-xl font-semibold">วิดีโอตัวอย่างเกม</h2><p className="text-sm text-muted-foreground">วิดีโอตัวอย่างจาก Steam กดเล่นเพื่อดูก่อนสั่งซื้อ</p></div>
      </div>
      <SteamVideoPlayer key={current.id} video={current} />
      {videos.length > 1 && <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{videos.map((video, videoIndex) => <button type="button" key={video.id} onClick={() => setIndex(videoIndex)} aria-current={videoIndex === Math.min(index, videos.length - 1)} className={`flex items-center gap-3 rounded-lg border p-2 text-left ${videoIndex === Math.min(index, videos.length - 1) ? "border-primary bg-primary/10" : "border-border bg-surface"}`}><span className="relative w-24 shrink-0 overflow-hidden rounded-md">{video.thumbnailUrl ? <img src={video.thumbnailUrl} alt="" className="aspect-video h-full w-full object-cover" /> : <span className="grid aspect-video place-items-center bg-card"><Film /></span>}<Play className="absolute inset-0 m-auto size-5" /></span><span className="line-clamp-2 text-sm">{video.title}</span></button>)}</div>}
    </section>
  );
}
