import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, KeyRound, Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatTHB, parseStockLines } from "@/data/products";
import { supabase } from "@/integrations/supabase/client";
import { thaiError } from "@/lib/errors";
import { adminProductStatsQuery, adminProductsQuery, stockQuery } from "@/lib/store.queries";
import { productTypeLabel, stockLevel } from "@/lib/store-management";
import { syncMissingSteamMedia } from "@/lib/steam.functions";
import { ProductEditor, adminField } from "./ProductEditor";

export function ProductsPanel() {
  const qc = useQueryClient();
  const { data: products } = useSuspenseQuery(adminProductsQuery());
  const { data: stats } = useSuspenseQuery(adminProductStatsQuery());
  const syncMissingMedia = useServerFn(syncMissingSteamMedia);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [stockText, setStockText] = useState("");
  const [busy, setBusy] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);

  const activeId = selectedId ?? products[0]?.id ?? null;
  const activeProduct = products.find((product) => product.id === activeId) ?? null;
  const stock = useQuery({ ...stockQuery(activeId ?? ""), enabled: Boolean(activeId) && !creating });

  async function refreshCatalog() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-products"] }),
      qc.invalidateQueries({ queryKey: ["admin-product-stats"] }),
      qc.invalidateQueries({ queryKey: ["products"] }),
    ]);
  }

  async function syncMissingMediaFromSteam() {
    setSyncBusy(true);
    try {
      const { results } = await syncMissingMedia({ data: { limit: 5 } });
      const synced = results.filter((result) => result.status === "synced");
      const videos = synced.reduce((total, result) => total + result.videoCount, 0);
      const images = synced.reduce((total, result) => total + result.imageCount, 0);
      const unmatched = results.filter((result) => result.status === "no_match").length;
      const failed = results.filter((result) => result.status === "error").length;
      if (results.length === 0) toast.info("ไม่มีสินค้า Steam ที่รอซิงค์สื่อ");
      else toast.success(`ตรวจสอบ ${results.length} สินค้า เพิ่มวิดีโอ ${videos} รายการ และรูป ${images} รูป`);
      if (unmatched > 0) toast.info(`ค้นหาชื่อไม่ตรง ${unmatched} สินค้า กรุณากรอก Steam App ID เอง`);
      if (failed > 0) toast.warning(`ซิงค์ไม่สำเร็จ ${failed} สินค้า สามารถกดซิงค์อีกครั้งได้`);
      await refreshCatalog();
    } catch (error) {
      toast.error(thaiError(error));
    } finally {
      setSyncBusy(false);
    }
  }

  async function toggleActive(id: string, isActive: boolean) {
    const { error } = await supabase.from("products").update({ is_active: !isActive }).eq("id", id);
    if (error) { toast.error(thaiError(error)); return; }
    await refreshCatalog();
  }

  async function deleteProduct(id: string, title: string) {
    if (!window.confirm(`ยืนยันลบ "${title}" และสต็อกทั้งหมด?`)) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) { toast.error(thaiError(error)); return; }
    toast.success("ลบสินค้าแล้ว");
    if (selectedId === id) setSelectedId(null);
    await refreshCatalog();
  }

  async function addKeys(event: FormEvent) {
    event.preventDefault();
    if (!activeId) return;
    const items = parseStockLines(stockText);
    if (items.length === 0) { toast.error("กรุณากรอกคีย์อย่างน้อย 1 รายการ"); return; }
    setBusy(true);
    try {
      const { error } = await supabase.from("product_keys").insert(items.map((content) => ({ product_id: activeId, content })));
      if (error) throw error;
      toast.success(`เพิ่มสต็อก ${items.length} รายการแล้ว`);
      setStockText("");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["stock", activeId] }),
        qc.invalidateQueries({ queryKey: ["admin-product-stats"] }),
        qc.invalidateQueries({ queryKey: ["products"] }),
      ]);
    } catch (error) {
      toast.error(thaiError(error));
    } finally {
      setBusy(false);
    }
  }

  async function removeKey(id: string) {
    if (!activeId) return;
    const { error } = await supabase.from("product_keys").delete().eq("id", id);
    if (error) { toast.error(thaiError(error)); return; }
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["stock", activeId] }),
      qc.invalidateQueries({ queryKey: ["admin-product-stats"] }),
      qc.invalidateQueries({ queryKey: ["products"] }),
    ]);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-semibold">สินค้าและสต็อก ({products.length})</h2><p className="text-sm text-muted-foreground">สินค้าใหม่ค้นหาวิดีโอและรูปจาก Steam อัตโนมัติ เฉพาะรายการที่ยังไม่มีวิดีโอ</p></div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={syncBusy} onClick={syncMissingMediaFromSteam}>
            {syncBusy ? <Loader2 className="animate-spin" /> : <RefreshCw />}ซิงค์สื่อ Steam ที่ขาด
          </Button>
          <Button variant="buy" onClick={() => setCreating(true)}><Plus />เพิ่มสินค้าใหม่</Button>
        </div>
      </div>

      <div className="grid items-start gap-8 xl:grid-cols-[0.9fr_1.2fr]">
        <section className="space-y-2">
          {products.map((product) => {
            const available = stats.get(product.id)?.available ?? 0;
            const level = stockLevel(available);
            return (
              <article key={product.id} className={`rounded-lg border p-4 ${!creating && product.id === activeId ? "border-primary bg-card" : "border-border bg-card/60"}`}>
                <button type="button" onClick={() => { setSelectedId(product.id); setCreating(false); }} className="w-full text-left">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0"><p className="break-words font-medium">{product.title}</p><p className="mt-1 text-xs text-muted-foreground">{["steam-cdkey", "steam-offline"].includes(product.category) ? `${productTypeLabel(product.product_type)} · ` : ""}{formatTHB(Number(product.price))}</p></div>
                    {level !== "ready" && <span className="inline-flex items-center gap-1 rounded-md bg-destructive px-2 py-1 text-xs font-semibold text-destructive-foreground"><AlertTriangle className="size-3.5" />{level === "out" ? "สต็อกหมด" : `ใกล้หมด เหลือ ${available}`}</span>}
                  </div>
                </button>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-xs text-muted-foreground">พร้อมขาย {available} · ขายแล้ว {stats.get(product.id)?.sold ?? 0} · {product.is_active ? "เปิดขาย" : "ซ่อน"}</span>
                  <div className="flex gap-1">
                    <Button type="button" variant="ghost" size="sm" onClick={() => { setSelectedId(product.id); setCreating(false); }}><Pencil />แก้ไข</Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => toggleActive(product.id, product.is_active)}>{product.is_active ? "ซ่อน" : "เปิดขาย"}</Button>
                    <Button type="button" variant="ghost" size="icon" onClick={() => deleteProduct(product.id, product.title)} aria-label={`ลบ ${product.title}`}><Trash2 className="size-4 text-destructive" /></Button>
                  </div>
                </div>
              </article>
            );
          })}
          {products.length === 0 && <p className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">ยังไม่มีสินค้า</p>}
        </section>

        <div className="space-y-8">
          <section className="rounded-xl border border-border bg-card p-5">
            {(creating || activeProduct) ? <ProductEditor key={creating ? "new" : `${activeProduct?.id}-${activeProduct?.updated_at}`} product={creating ? null : activeProduct} onSaved={(id) => { setSelectedId(id); setCreating(false); }} /> : <p className="text-muted-foreground">เลือกสินค้าเพื่อแก้ไข</p>}
          </section>

          {activeProduct && !creating && <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><KeyRound className="size-5 text-primary" />สต็อก — {activeProduct.title}</h2>
            <form onSubmit={addKeys} className="mb-5 space-y-3">
              <textarea rows={5} value={stockText} onChange={(event) => setStockText(event.target.value)} placeholder={"วางคีย์หรือข้อมูลบัญชี 1 บรรทัดต่อ 1 รายการ\nเช่น XXXXX-XXXXX-XXXXX"} className={adminField} />
              <Button type="submit" variant="buy" size="sm" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <Plus />}เติมสต็อกแบบหลายรายการ</Button>
            </form>
            <div className="max-h-96 space-y-2 overflow-y-auto">
              {(stock.data ?? []).map((key) => <div key={key.id} className="flex items-center justify-between gap-2 rounded border border-border bg-surface px-3 py-2 text-xs"><code className="break-all">{key.content}</code><div className="flex shrink-0 items-center gap-2"><span className={key.status === "available" ? "text-primary" : "text-muted-foreground"}>{key.status === "available" ? "พร้อมขาย" : "ขายแล้ว"}</span>{key.status === "available" && <Button type="button" variant="ghost" size="sm" onClick={() => removeKey(key.id)} aria-label="ลบคีย์"><Trash2 className="size-3.5 text-destructive" /></Button>}</div></div>)}
              {!stock.isPending && stock.data?.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">ยังไม่มีสต็อกสำหรับสินค้านี้</p>}
            </div>
          </section>}
        </div>
      </div>
    </div>
  );
}
