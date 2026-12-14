import { useState } from "react";
import { ChevronLeft, ChevronRight, Film, Play, ZoomIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { ProductVideo } from "@/data/products";
import { SteamVideoPlayer } from "./ProductTrailers";

type GalleryMedia =
  | { key: string; kind: "video"; video: ProductVideo }
  | { key: string; kind: "image"; image: string; imageIndex: number };

export function ProductGallery({ images, videos = [], title }: { images: string[]; videos?: ProductVideo[]; title: string }) {
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const media: GalleryMedia[] = [
    ...videos.map((video) => ({ key: `video-${video.id}`, kind: "video" as const, video })),
    ...images.map((image, imageIndex) => ({ key: `image-${imageIndex}-${image}`, kind: "image" as const, image, imageIndex })),
  ];
  if (media.length === 0) return null;

  const current = Math.min(index, media.length - 1);
  const selected = media[current];
  if (!selected) return null;
  const previous = () => setIndex((current - 1 + media.length) % media.length);
  const next = () => setIndex((current + 1) % media.length);
  const expandLabel = selected.kind === "video" ? `ขยายวิดีโอที่ ${current + 1}` : `ขยายภาพเกมเพลย์ที่ ${current + 1}`;

  return (
    <section className="mt-10 border-t border-border pt-8" aria-labelledby="gameplay-heading">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 id="gameplay-heading" className="text-xl font-semibold">วิดีโอและภาพเกมเพลย์</h2>
          <p className="text-sm text-muted-foreground">เลือกดูวิดีโอตัวอย่างและภาพในเกมก่อนสั่งซื้อ</p>
        </div>
        <span className="shrink-0 text-sm text-muted-foreground">{current + 1} / {media.length}</span>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
        {selected.kind === "video" ? (
          <SteamVideoPlayer key={selected.video.id} video={selected.video} framed={false} />
        ) : (
          <img src={selected.image} alt={`เกมเพลย์ ${title} ภาพที่ ${selected.imageIndex + 1}`} className="aspect-video w-full object-contain" />
        )}
        <button
          type="button"
          dir="ltr"
          className="absolute bottom-3 right-3 inline-flex transform-none flex-row items-center gap-1 rounded-md bg-surface/90 px-2.5 py-1 text-xs text-foreground shadow-card transition-colors hover:bg-surface-raised"
          onClick={() => setExpanded(true)}
          aria-label={expandLabel}
        >
          <ZoomIn className="size-3.5 shrink-0" />
          <span>ขยายภาพ</span>
        </button>
        {media.length > 1 && <>
          <Button type="button" variant="outline" size="icon" onClick={previous} aria-label="ภาพก่อนหน้า" className="absolute left-3 top-1/2 -translate-y-1/2 bg-surface/90"><ChevronLeft /></Button>
          <Button type="button" variant="outline" size="icon" onClick={next} aria-label="ภาพถัดไป" className="absolute right-3 top-1/2 -translate-y-1/2 bg-surface/90"><ChevronRight /></Button>
        </>}
      </div>

      {media.length > 1 && <div className="mt-3 flex gap-3 overflow-x-auto pb-2" aria-label="เลือกวิดีโอหรือภาพเกมเพลย์">
        {media.map((item, mediaIndex) => <button
          type="button"
          key={item.key}
          onClick={() => setIndex(mediaIndex)}
          aria-label={item.kind === "video" ? `ดูวิดีโอที่ ${mediaIndex + 1}` : `ดูภาพที่ ${item.imageIndex + 1}`}
          aria-current={mediaIndex === current}
          className={`relative w-28 shrink-0 overflow-hidden rounded-lg border-2 ${mediaIndex === current ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}
        >
          {item.kind === "video" ? <>
            {item.video.thumbnailUrl ? <img src={item.video.thumbnailUrl} alt="" className="aspect-video h-full w-full object-cover" /> : <span className="grid aspect-video place-items-center bg-card"><Film className="size-6 text-muted-foreground" /></span>}
            <span className="absolute inset-0 grid place-items-center bg-background/25"><Play className="size-7 rounded-full bg-surface/90 p-1.5 text-primary" fill="currentColor" /></span>
          </> : <img src={item.image} alt="" className="aspect-video h-full w-full object-cover" />}
        </button>)}
      </div>}

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="max-w-6xl border-border bg-surface p-2 sm:p-4">
          <DialogTitle className="px-2 pt-2 text-sm">
            {selected.kind === "video" ? `วิดีโอตัวอย่าง ${title}` : `ภาพเกมเพลย์ ${title}`} ({current + 1}/{media.length})
          </DialogTitle>
          {selected.kind === "video" ? (
            <SteamVideoPlayer key={`expanded-${selected.video.id}`} video={selected.video} framed={false} />
          ) : (
            <img src={selected.image} alt={`ภาพเกมเพลย์ขยายของ ${title}`} className="max-h-[80vh] w-full rounded-lg object-contain" />
          )}
          {media.length > 1 && <div className="flex justify-center gap-2"><Button type="button" variant="outline" onClick={previous}><ChevronLeft />รายการก่อนหน้า</Button><Button type="button" variant="outline" onClick={next}>รายการถัดไป<ChevronRight /></Button></div>}
        </DialogContent>
      </Dialog>
    </section>
  );
}
