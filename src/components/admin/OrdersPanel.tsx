import { useMemo, useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Loader2, Pencil, Save, Search, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatTHB } from "@/data/products";
import { supabase } from "@/integrations/supabase/client";
import { thaiError } from "@/lib/errors";
import { ordersQuery } from "@/lib/store.queries";
import { adminField } from "./ProductEditor";

export function OrdersPanel({ emails }: { emails: Map<string, string> }) {
  const qc = useQueryClient();
  const { data: orders } = useSuspenseQuery(ordersQuery());
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return orders;
    return orders.filter((order) =>
      [order.id, order.product_title, emails.get(order.user_id) ?? ""]
        .some((value) => value.toLowerCase().includes(term)),
    );
  }, [emails, orders, search]);

  function startEditing(id: string, deliveredContent: string) {
    setEditingId(id);
    setContent(deliveredContent);
  }

  async function saveDelivery(orderId: string) {
    if (!content.trim()) { toast.error("กรุณากรอกคีย์หรือข้อมูลที่จะส่งให้ลูกค้า"); return; }
    setBusy(true);
    try {
      const { error } = await supabase.rpc("admin_replace_order_delivery", { _order_id: orderId, _content: content });
      if (error) throw error;
      toast.success("เปลี่ยนข้อมูลคีย์แล้ว ลูกค้าจะเห็นข้อมูลใหม่ในคำสั่งซื้อเดิม");
      setEditingId(null);
      await qc.invalidateQueries({ queryKey: ["orders"] });
    } catch (error) {
      toast.error(thaiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <div><h2 className="text-xl font-semibold">จัดการคำสั่งซื้อ ({orders.length})</h2><p className="text-sm text-muted-foreground">ค้นหาด้วยอีเมล เลขที่คำสั่งซื้อ หรือชื่อสินค้า</p></div>
      <label className="relative block max-w-xl"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหาคำสั่งซื้อ" aria-label="ค้นหาคำสั่งซื้อ" className={`${adminField} pl-10`} /></label>
      <p className="text-sm text-muted-foreground">พบ {filtered.length} รายการ</p>
      <div className="space-y-4">
        {filtered.map((order) => {
          const editing = editingId === order.id;
          return (
            <article key={order.id} className="rounded-xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0"><p className="break-all text-xs text-muted-foreground">เลขที่ {order.id}</p><h3 className="mt-1 text-lg font-semibold">{order.product_title}</h3><p className="mt-1 break-all text-sm text-muted-foreground">{emails.get(order.user_id) || order.user_id} · {new Date(order.created_at).toLocaleString("th-TH")}</p></div>
                <strong className="text-lg text-primary">{formatTHB(Number(order.price))}</strong>
              </div>
              <div className="mt-4 rounded-lg border border-border bg-surface p-3">
                <div className="mb-2 flex items-center justify-between gap-2"><span className="text-xs font-medium text-muted-foreground">คีย์ / ข้อมูลที่ลูกค้าได้รับ</span>{!editing && <Button type="button" variant="ghost" size="sm" onClick={() => startEditing(order.id, order.delivered_content)}><Pencil />แก้ไขและส่งใหม่</Button>}</div>
                {editing ? <div className="space-y-3"><textarea rows={4} value={content} onChange={(event) => setContent(event.target.value)} className={adminField} aria-label={`คีย์สำหรับคำสั่งซื้อ ${order.id}`} /><div className="flex gap-2"><Button type="button" variant="buy" size="sm" disabled={busy} onClick={() => saveDelivery(order.id)}>{busy ? <Loader2 className="animate-spin" /> : <Save />}บันทึกคีย์ใหม่</Button><Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setEditingId(null)}><X />ยกเลิก</Button></div></div> : <code className="block whitespace-pre-wrap break-all text-sm">{order.delivered_content}</code>}
              </div>
              {order.delivery_updated_at && <p className="mt-2 text-xs text-muted-foreground">อัปเดตคีย์ล่าสุด {new Date(order.delivery_updated_at).toLocaleString("th-TH")}</p>}
            </article>
          );
        })}
        {filtered.length === 0 && <p className="rounded-lg border border-dashed border-border py-12 text-center text-muted-foreground">ไม่พบคำสั่งซื้อที่ค้นหา</p>}
      </div>
    </section>
  );
}
