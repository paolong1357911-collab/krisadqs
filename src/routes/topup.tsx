import { useState, type FormEvent } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, QrCode, Upload, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/store/PageHeader';
import { formatTHB } from '@/data/products';
import { STORE } from '@/lib/store-config';
import { useAuth, useProfile } from '@/hooks/use-auth';
import { supabase } from '@/integrations/supabase/client';
import { topupsQuery } from '@/lib/store.queries';
import { thaiError } from '@/lib/errors';
import { cn } from '@/lib/utils';
const title = `เติมเงิน | ${STORE.name}`;
const description = 'แจ้งเติมเงินพร้อมหลักฐานการโอน รอแอดมินตรวจสอบและอนุมัติยอดเข้ากระเป๋า';
export const Route = createFileRoute('/topup')({ head: () => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }), component: TopupPage });
const AMOUNTS = [50,100,300,500,1000,2000];
const METHODS = [{ id: 'promptpay', label: 'PromptPay', icon: QrCode }, { id: 'truemoney', label: 'TrueMoney Wallet', icon: Wallet }] as const;
const field = 'w-full rounded-lg border border-input bg-surface p-3 text-sm outline-none focus:border-primary';
const statuses: Record<string,string> = { pending:'รอตรวจสอบ', approved:'อนุมัติแล้ว', rejected:'ไม่อนุมัติ' };
function TopupPage() {
  const { user } = useAuth(); const { data: profile } = useProfile(); const qc = useQueryClient();
  const history = useQuery({ ...topupsQuery(), enabled: !!user });
  const [amount,setAmount] = useState(300); const [method,setMethod] = useState<'promptpay'|'truemoney'>('promptpay');
  const [reference,setReference] = useState(''); const [slip,setSlip] = useState<File|null>(null); const [busy,setBusy] = useState(false); const [uploadKey,setUploadKey] = useState(0);
  async function submit(e: FormEvent) {
    e.preventDefault(); if (!user) return;
    if (!slip && !reference.trim()) { toast.error('กรุณาแนบสลิปหรือกรอกรายละเอียดการโอน'); return; }
    if (slip && (!slip.type.startsWith('image/') || slip.size>5*1024*1024)) { toast.error('สลิปต้องเป็นรูปภาพขนาดไม่เกิน 5 MB'); return; }
    setBusy(true);
    try {
      let path: string|null = null;
      if (slip) { path = `${user.id}/${crypto.randomUUID()}`; const { error } = await supabase.storage.from('slips').upload(path,slip,{contentType:slip.type}); if (error) throw error; }
      const { error } = await supabase.from('topup_requests').insert({ user_id:user.id, amount, method, reference:reference.trim() || null, slip_path:path }); if (error) throw error;
      toast.success('ส่งคำขอเติมเงินแล้ว รอแอดมินตรวจสอบ'); setReference(''); setSlip(null); setUploadKey(k=>k+1); await qc.invalidateQueries({queryKey:['topups']});
    } catch(e) { toast.error(thaiError(e)); } finally { setBusy(false); }
  }
  return <><PageHeader title="เติมเงิน" subtitle="แจ้งโอนเงิน · รอแอดมินตรวจสอบก่อนยอดเข้ากระเป๋า" />
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      {!user ? <div className="py-12 text-center"><Wallet className="mx-auto mb-4 size-10 text-primary" /><p className="mb-4">กรุณาเข้าสู่ระบบเพื่อแจ้งเติมเงิน</p><Button asChild variant="buy"><Link to="/login" search={{redirect:'/topup'}}>เข้าสู่ระบบ</Link></Button></div> : <>
      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_300px]">
        <div className="space-y-7"><section><h2 className="mb-3 text-lg font-semibold">1. จำนวนเงิน</h2><div className="grid grid-cols-3 gap-3">{AMOUNTS.map(a=><Button key={a} type="button" variant="outline" className={cn('h-14',amount===a && 'border-primary bg-primary/10 text-primary')} onClick={()=>setAmount(a)}>{formatTHB(a)}</Button>)}</div><label className="mt-3 block text-sm">จำนวนเงินอื่น<input type="number" required min={10} max={100000} step="0.01" value={amount} onChange={e=>setAmount(Number(e.target.value))} className={`${field} mt-2`} /></label></section>
        <section><h2 className="mb-3 text-lg font-semibold">2. ช่องทางที่โอน</h2><div className="grid gap-3 sm:grid-cols-2">{METHODS.map(({id,label,icon:Icon})=><Button key={id} type="button" variant="outline" className={cn('h-14',method===id && 'border-primary bg-primary/10 text-primary')} onClick={()=>setMethod(id)}><Icon />{label}</Button>)}</div></section>
        <section><h2 className="mb-3 text-lg font-semibold">3. หลักฐานการโอน</h2><label className="block text-sm"><span className="mb-2 flex items-center gap-2"><Upload className="size-4" />สลิปการโอนเงิน</span><input key={uploadKey} type="file" accept="image/*" onChange={e=>setSlip(e.target.files?.[0] ?? null)} className={field} /></label><label className="mt-4 block text-sm">เลขอ้างอิง / รายละเอียดการโอน<textarea value={reference} onChange={e=>setReference(e.target.value)} className={`${field} mt-2`} rows={3} placeholder="เลขอ้างอิง วันเวลาโอน และชื่อผู้โอน" /></label></section></div>
        <aside className="h-fit border-t border-border pt-5"><h2 className="text-lg font-semibold">สรุปรายการ</h2><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between"><dt className="text-muted-foreground">ยอดเงินปัจจุบัน</dt><dd>{formatTHB(profile?.balance ?? 0)}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">แจ้งเติมเงิน</dt><dd className="font-semibold text-primary">{formatTHB(amount)}</dd></div><div className="flex justify-between"><dt className="text-muted-foreground">ช่องทาง</dt><dd>{METHODS.find(m=>m.id===method)?.label}</dd></div></dl><Button type="submit" variant="hero" className="mt-6 w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" />}ส่งคำขอเติมเงิน</Button></aside>
      </form>
      <section className="mt-12 border-t border-border pt-8"><h2 className="mb-4 text-xl font-semibold">ประวัติการเติมเงิน</h2>{history.isError && <p role="alert">ไม่สามารถโหลดประวัติได้</p>}{!history.data?.length && <p className="py-6 text-muted-foreground">ยังไม่มีรายการเติมเงิน</p>}<div className="space-y-3">{history.data?.map(t=><article key={t.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-card p-4"><div><strong>{formatTHB(Number(t.amount))}</strong><p className="text-sm text-muted-foreground">{new Date(t.created_at).toLocaleString('th-TH')} · {t.method==='promptpay'?'PromptPay':'TrueMoney Wallet'}</p>{t.admin_note && <p className="mt-1 text-sm">{t.admin_note}</p>}</div><span className={cn('text-sm font-medium',t.status==='approved'?'text-primary':t.status==='rejected'?'text-destructive':'text-star')}>{statuses[t.status]}</span></article>)}</div></section>
      </>}
    </div></>;
}
