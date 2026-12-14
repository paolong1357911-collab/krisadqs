import { useEffect, useRef } from "react";
import type Hls from "hls.js";
import type { ProductVideo } from "@/data/products";

export function FeaturedVideo({ video, onFailure }: { video: ProductVideo; onFailure: () => void }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let cancelled = false;
    let hls: Hls | null = null;
    const play = () => { if (!cancelled) void element.play().catch(() => { if (!cancelled) onFailure(); }); };
    element.addEventListener("canplay", play);
    async function attach() {
      if (!/\.m3u8(?:\?|$)/i.test(video.videoUrl) || element?.canPlayType("application/vnd.apple.mpegurl")) {
        if (element) element.src = video.videoUrl;
        return;
      }
      try {
        const { default: HlsConstructor } = await import("hls.js");
        if (cancelled || !element) return;
        if (!HlsConstructor.isSupported()) { onFailure(); return; }
        hls = new HlsConstructor();
        hls.on(HlsConstructor.Events.ERROR, (_event, data) => { if (data.fatal && !cancelled) onFailure(); });
        hls.loadSource(video.videoUrl);
        hls.attachMedia(element);
      } catch { if (!cancelled) onFailure(); }
    }
    void attach();
    return () => { cancelled = true; element.removeEventListener("canplay", play); element.pause(); hls?.destroy(); element.removeAttribute("src"); element.load(); };
  }, [video.videoUrl, onFailure]);
  return <video ref={ref} muted autoPlay playsInline loop preload="none" onError={onFailure} aria-label={video.title} className="absolute inset-0 size-full object-contain" />;
}