import { useMemo, useState } from "react";
import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Loader2, Save, Search, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatTHB } from "@/data/products";
import { supabase } from "@/integrations/supabase/client";
import { thaiError } from "@/lib/errors";
import { profilesQuery, walletAdjustmentsQuery } from "@/lib/store.queries";
import { walletAdjustmentError } from "@/lib/store-management";
import { adminField } from "./ProductEditor";

export function UsersPanel() {
  const qc = useQueryClient();
  const { data: profiles } = useSuspenseQuery(profilesQuery());
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [amount, setAmount] = useState("100");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const selected = profiles.find((profile) => profile.id === selectedId) ?? profiles[0] ?? null;
  const history = useQuery({ ...walletAdjustmentsQuery(selected?.id ?? ""), enabled: Boolean(selected) });
  const emails = useMemo(() => new Map(profiles.map((profile) => [profile.id, profile.email ?? ""])), [profiles]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return profiles;
    return profiles.filter((profile) => (profile.email ?? "").toLowerCase().includes(term) || profile.id.toLowerCase().includes(term));
  }, [profiles, search]);

  async function adjustWallet() {
    if (!selected) return;
    const numericAmount = Number(amount);
    const validationError = walletAdjustmentError(Number(selected.balance), numericAmount, note);
    if (validationError) { toast.error(validationError); return; }
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("admin_adjust_wallet", { _user_id: selected.id, _amount: numericAmount, _note: note });
      if (error) throw error;
      toast.success(`ปรับยอดเงินแล้ว ยอดคงเหลือใหม่ ${formatTHB(Number(data))}`);
      setNote("");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin-profiles"] }),
        qc.invalidateQueries({ queryKey: ["wallet-adjustments", selected.id] }),
        qc.invalidateQueries({ queryKey: ["profile"] }),
      ]);
    } catch (error) {
      toast.error(thaiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-6">
      <div><h2 className="text-xl font-semibold">จัดการสมาชิกและกระเป๋าเงิน ({profiles.length})</h2><p className="text-sm text-muted-foreground">ใส่จำนวนบวกเพื่อเพิ่มเงิน หรือจำนวนติดลบเพื่อหักเงิน</p></div>
      <label className="relative block max-w-xl"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ค้นหาชื่อ อีเมล หรือรหัสสมาชิก" aria-label="ค้นหาสมาชิก" className={`${adminField} pl-10`} /></label>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="max-h-[42rem] space-y-2 overflow-y-auto pr-1">
          {filtered.map((profile) => <button type="button" key={profile.id} onClick={() => setSelectedId(profile.id)} className={`w-full rounded-lg border p-4 text-left ${selected?.id === profile.id ? "border-primary bg-primary/5" : "border-border bg-card"}`}><p className="break-all font-medium">{profile.email || "ไม่มีอีเมล"}</p><p className="mt-1 break-all text-xs text-muted-foreground">{profile.id}</p><p className="mt-2 font-semibold text-primary">{formatTHB(Number(profile.balance))}</p></button>)}
          {filtered.length === 0 && <p className="rounded-lg border border-dashed border-border py-12 text-center text-muted-foreground">ไม่พบสมาชิกที่ค้นหา</p>}
        </div>

        {selected ? <div className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-5">
            <h3 className="flex items-center gap-2 text-lg font-semibold"><WalletCards className="size-5 text-primary" />ปรับยอดเงิน</h3>
            <p className="mt-1 break-all text-sm text-muted-foreground">{selected.email}</p>
            <p className="mt-4 text-sm">ยอดคงเหลือปัจจุบัน <strong className="text-primary">{formatTHB(Number(selected.balance))}</strong></p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="space-y-1 text-sm">จำนวนเงิน (+เพิ่ม / -ลด)<input type="number" step="0.01" min="-1000000" max="1000000" value={amount} onChange={(event) => setAmount(event.target.value)} className={adminField} /></label>
              <label className="space-y-1 text-sm">ยอดหลังปรับ<input readOnly value={Number.isFinite(Number(amount)) ? formatTHB(Number(selected.balance) + Number(amount)) : "-"} className={`${adminField} opacity-80`} /></label>
            </div>
            <label className="mt-4 block space-y-1 text-sm">เหตุผลการปรับยอด<textarea required rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="เช่น ชดเชยคำสั่งซื้อ หรือแก้ไขยอดจากการโอน" className={adminField} /></label>
            <Button type="button" variant="buy" className="mt-4" disabled={busy} onClick={adjustWallet}>{busy ? <Loader2 className="animate-spin" /> : <Save />}บันทึกการปรับยอด</Button>
          </section>

          <section>
            <h3 className="mb-3 text-lg font-semibold">ประวัติการปรับยอด</h3>
            <div className="space-y-3">
              {(history.data ?? []).map((item) => <article key={item.id} className="rounded-lg border border-border bg-card p-4 text-sm"><div className="flex flex-wrap justify-between gap-2"><strong className={Number(item.amount) >= 0 ? "text-primary" : "text-destructive"}>{Number(item.amount) >= 0 ? "+" : ""}{formatTHB(Number(item.amount))}</strong><span className="text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString("th-TH")}</span></div><p className="mt-2">{item.note}</p><p className="mt-2 text-xs text-muted-foreground">{formatTHB(Number(item.balance_before))} → {formatTHB(Number(item.balance_after))} · โดย {emails.get(item.admin_id) || item.admin_id}</p></article>)}
              {history.isPending && <p className="text-muted-foreground">กำลังโหลดประวัติ…</p>}
              {!history.isPending && history.data?.length === 0 && <p className="rounded-lg border border-dashed border-border py-8 text-center text-muted-foreground">ยังไม่มีประวัติการปรับยอด</p>}
            </div>
          </section>
        </div> : <p className="text-muted-foreground">เลือกสมาชิกเพื่อจัดการกระเป๋าเงิน</p>}
      </div>
    </section>
  );
}
