import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Check, ExternalLink, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatTHB } from "@/data/products";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { thaiError } from "@/lib/errors";
import { topupsQuery } from "@/lib/store.queries";
import { cn } from "@/lib/utils";

const STATUS_LABELS: Record<string, string> = {
  pending: "รอตรวจสอบ",
  approved: "อนุมัติแล้ว",
  rejected: "ไม่อนุมัติ",
};

export function TopupsPanel({ emails }: { emails: Map<string, string> }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: topups } = useSuspenseQuery(topupsQuery());
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function openSlip(path: string) {
    const { data, error } = await supabase.storage.from("slips").createSignedUrl(path, 300);
    if (error || !data?.signedUrl) {
      toast.error(thaiError(error, "ไม่สามารถเปิดดูสลิปได้"));
      return;
    }
    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  }

  async function approve(id: string) {
    setBusyId(id);
    try {
      const { error } = await supabase.rpc("approve_topup", { _request_id: id });
      if (error) throw error;
      toast.success("อนุมัติคำขอเติมเงินแล้ว");
      await Promise.all([qc.invalidateQueries({ queryKey: ["topups"] }), qc.invalidateQueries({ queryKey: ["profile"] })]);
    } catch (e) {
      toast.error(thaiError(e));
    } finally {
      setBusyId(null);
    }
  }

  async function reject(id: string) {
    setBusyId(id);
    try {
      const note = notes[id]?.trim();
      const { error } = await supabase.rpc("reject_topup", note ? { _request_id: id, _note: note } : { _request_id: id });
      if (error) throw error;
      toast.success("ปฏิเสธคำขอเติมเงินแล้ว");
      await qc.invalidateQueries({ queryKey: ["topups"] });
    } catch (e) {
      toast.error(thaiError(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <h2 className="mb-5 text-xl font-semibold">คำขอเติมเงิน ({topups.length})</h2>
      {topups.length === 0 ? (
        <p className="py-8 text-muted-foreground">ยังไม่มีคำขอเติมเงิน</p>
      ) : (
        <div className="space-y-4">
          {topups.map((t) => {
            const isSelf = user?.id === t.user_id;
            const busy = busyId === t.id;
            return (
              <article key={t.id} className="rounded-lg border border-border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-lg text-primary">{formatTHB(Number(t.amount))}</strong>
                      <span className="text-sm text-muted-foreground">
                        {t.method === "promptpay" ? "PromptPay" : "TrueMoney Wallet"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {emails.get(t.user_id) ?? t.user_id} · {new Date(t.created_at).toLocaleString("th-TH")}
                    </p>
                    {t.reference && <p className="mt-2 text-sm">รายละเอียด: {t.reference}</p>}
                    {t.admin_note && <p className="mt-1 text-sm text-muted-foreground">หมายเหตุ: {t.admin_note}</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    {t.slip_path && (
                      <Button type="button" variant="outline" size="sm" onClick={() => openSlip(t.slip_path!)}>
                        <ExternalLink className="size-4" />ดูสลิป
                      </Button>
                    )}
                    <span className={cn("text-sm font-medium", t.status === "approved" ? "text-primary" : t.status === "rejected" ? "text-destructive" : "text-star")}>
                      {STATUS_LABELS[t.status] ?? t.status}
                    </span>
                  </div>
                </div>

                {t.status === "pending" && (
                  <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
                    <input
                      type="text"
                      value={notes[t.id] ?? ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [t.id]: e.target.value }))}
                      placeholder="หมายเหตุ (กรณีไม่อนุมัติ)"
                      className="min-w-52 flex-1 rounded-lg border border-input bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
                    />
                    {isSelf ? (
                      <span className="text-sm text-muted-foreground">ไม่สามารถอนุมัติคำขอของตัวเองได้</span>
                    ) : (
                      <Button type="button" variant="buy" size="sm" disabled={busy} onClick={() => approve(t.id)}>
                        {busy ? <Loader2 className="animate-spin" /> : <Check />}อนุมัติ
                      </Button>
                    )}
                    <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => reject(t.id)}>
                      <X />ไม่อนุมัติ
                    </Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}