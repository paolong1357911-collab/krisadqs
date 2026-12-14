import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Film, ImagePlus, Loader2, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { ProductType } from "@/data/products";
import { adminCategoriesQuery } from "@/lib/management.queries";
import { adminProductImagesQuery, adminProductVideosQuery } from "@/lib/store.queries";
import { uploadStoreImage, previewStoreImage } from "@/lib/store-upload";
import { validPrices } from "@/lib/store-management";
import { fetchSteamProduct, importSteamImages, syncSteamMedia, type SteamTrailerDraft } from "@/lib/steam.functions";
import { thaiError } from "@/lib/errors";

import { GAME_GENRES } from "@/lib/product-metadata";

type Row = Database["public"]["Tables"]["products"]["Row"];
type ManualImage = { key: string; file: File; preview: string };

export const adminField = "w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm outline-none focus:border-primary";

export function ProductEditor({ product, onSaved }: { product: Row | null; onSaved: (id: string) => void }) {
  const qc = useQueryClient();
  const { data: categories } = useSuspenseQuery(adminCategoriesQuery());
  const getSteamProduct = useServerFn(fetchSteamProduct);
  const saveSteamImages = useServerFn(importSteamImages);
  const autoSyncSteamMedia = useServerFn(syncSteamMedia);
  const [keyRegion, setKeyRegion] = useState(product?.key_region ?? "");
  const [activation, setActivation] = useState(product?.thailand_activation ?? "unverified");
  const [genres, setGenres] = useState<string[]>(product?.genres ?? []);
  const [title, setTitle] = useState(product?.title ?? "");
  const [category, setCategory] = useState(product?.category ?? categories[0]?.id ?? "");
  const [price, setPrice] = useState(String(product?.price ?? 199));
  const [originalPrice, setOriginalPrice] = useState(String(product?.original_price ?? 990));
  const [description, setDescription] = useState(product?.description ?? "");
  const [minimumRequirements, setMinimumRequirements] = useState(product?.pc_requirements_minimum ?? "");
  const [recommendedRequirements, setRecommendedRequirements] = useState(product?.pc_requirements_recommended ?? "");
  const [aboutTheGame, setAboutTheGame] = useState(product?.about_the_game ?? "");
  const [steamFeatures, setSteamFeatures] = useState((product?.steam_features ?? []).join(", "));
  const [productType, setProductType] = useState<ProductType>(product?.product_type === "steam_offline" ? "steam_offline" : "steam_key");
  const [steamAppId, setSteamAppId] = useState(product?.steam_app_id ?? "");
  const [thaiMod, setThaiMod] = useState(product?.thai_mod_info ?? "");
  const [playInstructions, setPlayInstructions] = useState(product?.play_instructions ?? "");
  const [active, setActive] = useState(product?.is_active ?? true);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [steamCoverUrl, setSteamCoverUrl] = useState<string | null>(null);
  const [steamShots, setSteamShots] = useState<string[]>([]);
  const [steamTrailers, setSteamTrailers] = useState<SteamTrailerDraft[]>([]);
  const [manualShots, setManualShots] = useState<ManualImage[]>([]);
  const [removedImageIds, setRemovedImageIds] = useState<string[]>([]);
  const [removedVideoIds, setRemovedVideoIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [steamBusy, setSteamBusy] = useState(false);

  const { data: cover } = useQuery({
    queryKey: ["admin-cover", product?.cover_url],
    queryFn: () => previewStoreImage(product?.cover_url ?? null),
  });
  const { data: existingImages } = useQuery(adminProductImagesQuery(product?.id ?? ""));
  const { data: existingVideos } = useQuery(adminProductVideosQuery(product?.id ?? ""));
  const visibleExisting = (existingImages ?? []).filter((image) => !removedImageIds.includes(image.id));
  const visibleExistingVideos = (existingVideos ?? []).filter((video) => !removedVideoIds.includes(video.id));
  const displayedCover = coverPreview ?? steamCoverUrl ?? (removeImage ? null : cover);

  async function pullSteamDetails() {
    setSteamBusy(true);
    try {
      const draft = await getSteamProduct({ data: { appId: steamAppId.trim() } });
      if (draft.title) setTitle(draft.title);
      if (draft.description) setDescription(draft.description);
      setSteamCoverUrl(draft.headerImage);
      setSteamShots(draft.screenshots);
      setGenres(draft.genres);
      setMinimumRequirements(draft.minimumRequirements);
      setRecommendedRequirements(draft.recommendedRequirements);
      setAboutTheGame(draft.aboutTheGame);
      setSteamFeatures(draft.steamFeatures.join(", "));
      setSteamTrailers(draft.trailers);
      setCoverFile(null);
      setCoverPreview(null);
      setRemoveImage(false);
      toast.success(`ดึงข้อมูลจาก Steam แล้ว พบรูป ${draft.screenshots.length} รูป และวิดีโอ ${draft.trailers.length} รายการ`);
    } catch (error) {
      toast.error(thaiError(error));
    } finally {
      setSteamBusy(false);
    }
  }

  function chooseCover(file: File | null) {
    setCoverFile(file);
    setCoverPreview(file ? URL.createObjectURL(file) : null);
    setSteamCoverUrl(null);
    setRemoveImage(false);
  }

  function chooseGameplay(files: FileList | null) {
    if (!files) return;
    const available = Math.max(0, 12 - visibleExisting.length - steamShots.length - manualShots.length);
    const selected = Array.from(files).slice(0, available).map((file) => ({
      key: crypto.randomUUID(),
      file,
      preview: URL.createObjectURL(file),
    }));
    setManualShots((current) => [...current, ...selected]);
    if (selected.length < files.length) toast.error("รูปเกมเพลย์รวมกันได้ไม่เกิน 12 รูป");
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !category || !validPrices(Number(price), Number(originalPrice))) {
      toast.error("กรุณากรอกชื่อ หมวดหมู่ และราคาให้ถูกต้อง");
      return;
    }
    setBusy(true);
    const uploadedPaths: string[] = [];
    let savedProductId: string | null = null;
    try {
      let uploadedCover: string | null = null;
      if (coverFile) {
        uploadedCover = await uploadStoreImage(coverFile);
        uploadedPaths.push(uploadedCover.slice("storage://covers/".length));
      }

      const values = {
        key_region: keyRegion.trim(),
        thailand_activation: activation,
        genres,
        title: title.trim(),
        category,
        price: Number(price),
        original_price: Number(originalPrice),
        description: description.trim(),
        pc_requirements_minimum: minimumRequirements.trim(),
        pc_requirements_recommended: recommendedRequirements.trim(),
        about_the_game: aboutTheGame.trim(),
        steam_features: [...new Set(steamFeatures.split(",").map(feature => feature.trim()).filter(Boolean))],
        product_type: productType,
        steam_app_id: steamAppId.trim() || null,
        thai_mod_info: thaiMod.trim() || null,
        play_instructions: playInstructions.trim() || null,
        is_active: active,
        cover_url: uploadedCover ?? (steamCoverUrl ? product?.cover_url ?? null : removeImage ? null : product?.cover_url ?? null),
      };
      const result = product
        ? await supabase.from("products").update(values).eq("id", product.id).select("id").single()
        : await supabase.from("products").insert(values).select("id").single();
      if (result.error) throw result.error;
      const productId = result.data.id;
      savedProductId = productId;

      if (steamCoverUrl || steamShots.length > 0) {
        await saveSteamImages({ data: { productId, coverUrl: steamCoverUrl, screenshotUrls: steamShots } });
      }
      if (steamTrailers.length > 0) {
        const start = existingVideos?.length ?? 0;
        const { error } = await supabase.from("product_videos").insert(steamTrailers.map((trailer, index) => ({
          product_id: productId,
          title: trailer.title,
          video_url: trailer.videoUrl,
          thumbnail_url: trailer.thumbnailUrl,
          sort_order: start + index,
        })));
        if (error) throw error;
      }

      const manualPaths: string[] = [];
      for (const image of manualShots) {
        const path = await uploadStoreImage(image.file);
        uploadedPaths.push(path.slice("storage://covers/".length));
        manualPaths.push(path);
      }
      if (manualPaths.length > 0) {
        const start = (existingImages?.length ?? 0) + steamShots.length;
        const { error } = await supabase.from("product_images").insert(
          manualPaths.map((image_path, index) => ({ product_id: productId, image_path, sort_order: start + index })),
        );
        if (error) throw error;
      }

      if (removedImageIds.length > 0) {
        const removedPaths = (existingImages ?? [])
          .filter((image) => removedImageIds.includes(image.id))
          .map((image) => image.image_path.slice("storage://covers/".length));
        const { error } = await supabase.from("product_images").delete().in("id", removedImageIds);
        if (error) throw error;
        if (removedPaths.length > 0) await supabase.storage.from("covers").remove(removedPaths);
      }
      if (removedVideoIds.length > 0) {
        const { error } = await supabase.from("product_videos").delete().in("id", removedVideoIds);
        if (error) throw error;
      }

      let syncMessage = "";
      let syncFailed = false;
      if (!product && steamTrailers.length === 0 && steamShots.length === 0) {
        try {
          const synced = await autoSyncSteamMedia({ data: { productId } });
          if (synced.appId) setSteamAppId(synced.appId);
          if (synced.status === "synced") {
            syncMessage = `ค้นหา Steam App ID ${synced.appId} แล้ว เพิ่มวิดีโอ ${synced.videoCount} รายการ และรูปเกมเพลย์ ${synced.imageCount} รูป`;
          } else if (synced.status === "no_match") {
            syncMessage = `ค้นหา Steam จากชื่อ “${synced.cleanedTitle}” ไม่ตรง กรอก App ID เองเพื่อดึงสื่อได้`;
          } else if (synced.status === "no_media") {
            syncMessage = `พบ Steam App ID ${synced.appId} แล้ว แต่เกมนี้ไม่มีวิดีโอหรือรูปเกมเพลย์จาก Steam`;
          }
        } catch {
          syncFailed = true;
          syncMessage = "บันทึกสินค้าแล้ว แต่ซิงค์สื่อ Steam อัตโนมัติไม่สำเร็จ สามารถกรอก App ID แล้วดึงเองได้";
        }
      }

      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin-products"] }),
        qc.invalidateQueries({ queryKey: ["admin-product-stats"] }),
        qc.invalidateQueries({ queryKey: ["admin-product-images", productId] }),
        qc.invalidateQueries({ queryKey: ["admin-product-videos", productId] }),
        qc.invalidateQueries({ queryKey: ["products"] }),
      ]);
      toast.success(product ? "บันทึกสินค้าและรูปภาพแล้ว" : "เพิ่มสินค้าและรูปภาพแล้ว");
      if (syncMessage) {
        if (syncFailed) toast.warning(syncMessage);
        else toast.info(syncMessage);
      }
      onSaved(productId);
    } catch (error) {
      if (!savedProductId && uploadedPaths.length > 0) await supabase.storage.from("covers").remove(uploadedPaths);
      toast.error(thaiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6" aria-label={product ? "แก้ไขสินค้า" : "เพิ่มสินค้า"}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{product ? "แก้ไขสินค้า" : "เพิ่มสินค้าใหม่"}</h2>
        {product && <span className="text-xs text-muted-foreground">{product.is_active ? "เปิดขาย" : "ซ่อนสินค้า"}</span>}
      </div>

      <section className="space-y-3 rounded-xl border border-border bg-surface/60 p-4">
        <h3 className="font-medium">นำเข้าข้อมูลจาก Steam</h3>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={steamAppId}
            onChange={(event) => setSteamAppId(event.target.value.replace(/\D/g, "").slice(0, 10))}
            placeholder="Steam App ID เช่น 1245620"
            inputMode="numeric"
            className={adminField}
            aria-label="Steam App ID"
          />
          <Button type="button" variant="outline" className="shrink-0" disabled={steamBusy || !steamAppId.trim()} onClick={pullSteamDetails}>
            {steamBusy ? <Loader2 className="animate-spin" /> : <Download />}ดึงข้อมูลและรูปจาก Steam
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">ระบบดึงชื่อ คำอธิบายภาษาไทย รูปปก รูปเกมเพลย์ และวิดีโอตัวอย่างอย่างละสูงสุด 6 รายการมาให้ตรวจก่อนบันทึก</p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">ชื่อสินค้า<input required value={title} onChange={(event) => setTitle(event.target.value)} className={adminField} /></label>
        <label className="space-y-1 text-sm">หมวดหมู่<select required value={category} onChange={(event) => setCategory(event.target.value)} className={adminField}>{categories.map((item) => <option key={item.id} value={item.id}>{item.group_title} / {item.label}{item.is_active ? "" : " (ซ่อน)"}</option>)}</select></label>
        <label className="space-y-1 text-sm">ประเภทสินค้า<select value={productType} onChange={(event) => setProductType(event.target.value as ProductType)} className={adminField}><option value="steam_key">Steam Key</option><option value="steam_offline">Steam Offline</option></select></label>
        <label className="space-y-1 text-sm">ราคาขาย (฿)<input required type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} className={adminField} /></label>
        <label className="space-y-1 text-sm">ราคาเต็ม (฿)<input required type="number" min="0" step="0.01" value={originalPrice} onChange={(event) => setOriginalPrice(event.target.value)} className={adminField} /></label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">โซนคีย์<input list="key-regions" aria-label="โซนคีย์" value={keyRegion} onChange={e => setKeyRegion(e.target.value)} maxLength={80} className={adminField}/><datalist id="key-regions"><option value="Global"/><option value="ROW"/><option value="SEA/Thailand"/></datalist></label>
        <label className="space-y-1 text-sm">การเปิดใช้ในประเทศไทย<select aria-label="การเปิดใช้ในประเทศไทย" value={activation} onChange={e => setActivation(e.target.value)} className={adminField}><option value="unverified">ยังไม่ยืนยัน</option><option value="supported">ยืนยันว่าใช้ได้ในไทย</option><option value="unsupported">ใช้ไม่ได้ในไทย</option></select></label>
      </div>
      <fieldset><legend className="mb-3 font-medium">แนวเกม</legend><div className="flex flex-wrap gap-x-5 gap-y-3">{GAME_GENRES.map(g => <label key={g} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={genres.includes(g)} onChange={e => setGenres(current => e.target.checked ? [...current,g] : current.filter(v => v !== g))} className="accent-primary"/>{g}</label>)}</div></fieldset>
      <label className="block space-y-1 text-sm">รายละเอียดสินค้า<textarea rows={6} value={description} onChange={(event) => setDescription(event.target.value)} className={adminField} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">สเปกขั้นต่ำ<textarea rows={6} value={minimumRequirements} onChange={event => setMinimumRequirements(event.target.value)} className={adminField} /></label>
        <label className="block space-y-1 text-sm">สเปกแนะนำ<textarea rows={6} value={recommendedRequirements} onChange={event => setRecommendedRequirements(event.target.value)} className={adminField} /></label>
      </div>
      <label className="block space-y-1 text-sm">ฟีเจอร์เกม<input value={steamFeatures} onChange={event => setSteamFeatures(event.target.value)} className={adminField} /></label>
      <label className="block space-y-1 text-sm">เกี่ยวกับเกมนี้<textarea rows={10} value={aboutTheGame} onChange={event => setAboutTheGame(event.target.value)} className={adminField} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">ข้อมูลม็อดภาษาไทย<textarea rows={3} value={thaiMod} onChange={(event) => setThaiMod(event.target.value)} className={adminField} /></label>
        <label className="space-y-1 text-sm">วิธีเข้าเล่น / ข้อมูลเสริม<textarea rows={3} value={playInstructions} onChange={(event) => setPlayInstructions(event.target.value)} placeholder="ขั้นตอนเปิดใช้คีย์หรือเข้าเล่นออฟไลน์" className={adminField} /></label>
      </div>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 font-medium"><ImagePlus className="size-4" />รูปปกสินค้า</h3>
        <div className="flex flex-wrap items-start gap-4">
          {displayedCover && <img src={displayedCover} alt="ตัวอย่างรูปปกสินค้า" className="h-40 w-32 rounded-lg border border-border object-cover" />}
          <div className="min-w-0 flex-1 space-y-2">
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={(event) => chooseCover(event.target.files?.[0] ?? null)} className="w-full text-sm" />
            {(product?.cover_url || steamCoverUrl) && <Button type="button" variant="ghost" size="sm" onClick={() => { setRemoveImage(true); setSteamCoverUrl(null); setCoverFile(null); setCoverPreview(null); }}><X />ลบรูปปก</Button>}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-medium">รูปเกมเพลย์ ({visibleExisting.length + steamShots.length + manualShots.length}/12)</h3>
          <label className="cursor-pointer text-sm font-medium text-primary">เพิ่มรูปเอง<input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={(event) => { chooseGameplay(event.target.files); event.target.value = ""; }} className="sr-only" /></label>
        </div>
        {(visibleExisting.length + steamShots.length + manualShots.length === 0) && <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">ยังไม่มีรูปเกมเพลย์</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {visibleExisting.map((image) => <div key={image.id} className="relative overflow-hidden rounded-lg border border-border"><img src={image.previewUrl ?? undefined} alt="รูปเกมเพลย์ที่บันทึกแล้ว" className="aspect-video h-full w-full object-cover" /><Button type="button" variant="destructive" size="icon" className="absolute right-1 top-1 size-7" aria-label="ลบรูปเกมเพลย์" onClick={() => setRemovedImageIds((ids) => [...ids, image.id])}><Trash2 className="size-3.5" /></Button></div>)}
          {steamShots.map((url) => <div key={url} className="relative overflow-hidden rounded-lg border border-primary/40"><img src={url} alt="รูปเกมเพลย์จาก Steam" className="aspect-video h-full w-full object-cover" /><Button type="button" variant="destructive" size="icon" className="absolute right-1 top-1 size-7" aria-label="ลบรูปจาก Steam" onClick={() => setSteamShots((urls) => urls.filter((item) => item !== url))}><X className="size-3.5" /></Button></div>)}
          {manualShots.map((image) => <div key={image.key} className="relative overflow-hidden rounded-lg border border-border"><img src={image.preview} alt="รูปเกมเพลย์ที่เลือกเพิ่ม" className="aspect-video h-full w-full object-cover" /><Button type="button" variant="destructive" size="icon" className="absolute right-1 top-1 size-7" aria-label="ลบรูปที่เลือก" onClick={() => { URL.revokeObjectURL(image.preview); setManualShots((images) => images.filter((item) => item.key !== image.key)); }}><X className="size-3.5" /></Button></div>)}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 font-medium"><Film className="size-4" />วิดีโอตัวอย่างเกม ({visibleExistingVideos.length + steamTrailers.length}/6)</h3>
        {visibleExistingVideos.length + steamTrailers.length === 0 && <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">ยังไม่มีวิดีโอ กรอก Steam App ID แล้วกดดึงข้อมูลเพื่อเพิ่มวิดีโอ</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {visibleExistingVideos.map((video) => <div key={video.id} className="relative overflow-hidden rounded-lg border border-border">{video.thumbnail_url ? <img src={video.thumbnail_url} alt={video.title} className="aspect-video w-full object-cover" /> : <div className="grid aspect-video place-items-center bg-surface"><Film /></div>}<p className="line-clamp-2 p-2 text-xs">{video.title}</p><Button type="button" variant="destructive" size="icon" className="absolute right-1 top-1 size-7" aria-label={`ลบวิดีโอ ${video.title}`} onClick={() => setRemovedVideoIds((ids) => [...ids, video.id])}><Trash2 className="size-3.5" /></Button></div>)}
          {steamTrailers.map((trailer) => <div key={trailer.videoUrl} className="relative overflow-hidden rounded-lg border border-primary/40">{trailer.thumbnailUrl ? <img src={trailer.thumbnailUrl} alt={trailer.title} className="aspect-video w-full object-cover" /> : <div className="grid aspect-video place-items-center bg-surface"><Film /></div>}<p className="line-clamp-2 p-2 text-xs">{trailer.title}</p><Button type="button" variant="destructive" size="icon" className="absolute right-1 top-1 size-7" aria-label={`ลบวิดีโอจาก Steam ${trailer.title}`} onClick={() => setSteamTrailers((videos) => videos.filter((video) => video.videoUrl !== trailer.videoUrl))}><X className="size-3.5" /></Button></div>)}
        </div>
      </section>

      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />แสดงสินค้าและเปิดขาย</label>
      <Button type="submit" variant="buy" disabled={busy || steamBusy}>{busy ? <Loader2 className="animate-spin" /> : <Save />}บันทึกสินค้าและสื่อ</Button>
    </form>
  );
}
