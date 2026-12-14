import { useState, type FormEvent } from 'react';
import { useQuery,useQueryClient } from '@tanstack/react-query';
import { Star, Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { ownReviewsQuery } from '@/lib/reviews.queries';
import { validReview } from '@/lib/product-metadata';
import { useAuth } from '@/hooks/use-auth';
import { ReviewStars } from './ReviewsSection';
export function ReviewForm({orderId,productId}: {orderId:string;productId:string|null}) {
 const {user}=useAuth();const qc=useQueryClient();
 const {data:existing}=useQuery({...ownReviewsQuery(user?.id ?? ''),enabled:!!user});
 const [open,setOpen]=useState(false);const [scope,setScope]=useState('store');const [rating,setRating]=useState(5);const [body,setBody]=useState('');const [name,setName]=useState('');const [busy,setBusy]=useState(false);
 const reviewed=existing?.find(r => r.order_id===orderId && r.scope===scope);
 async function submit(e:FormEvent) { e.preventDefault();if(!user || !validReview(rating,body,name)) {toast.error('กรุณาเลือก 1–5 ดาว กรอกชื่อและข้อความรีวิว');return;}setBusy(true);try {const {error}=await supabase.from('reviews').insert({user_id:user.id,order_id:orderId,scope,rating,body:body.trim(),display_name:name.trim()});if(error)throw error;await Promise.all([qc.invalidateQueries({queryKey:['own-reviews']}),qc.invalidateQueries({queryKey:['public-reviews']}),qc.invalidateQueries({queryKey:['admin-reviews']})]);toast.success('ขอบคุณสำหรับรีวิว');setBody('');}catch {toast.error('ส่งรีวิวไม่สำเร็จ ต้องเป็นคำสั่งซื้อของคุณและยังไม่เคยรีวิวประเภทนี้');}finally{setBusy(false);} }
 return <div className="mt-4 border-t border-border pt-4"><Button variant="outline" size="sm" onClick={() => setOpen(v => !v)}><Star/>รีวิวร้าน / เกม</Button>{open && <form onSubmit={submit} className="mt-4 space-y-4" aria-label="เขียนรีวิว"><div className="flex gap-2"><Button type="button" variant={scope==='store'?'buy':'outline'} onClick={() => setScope('store')}>รีวิวร้าน</Button>{productId && <Button type="button" variant={scope==='game'?'buy':'outline'} onClick={() => setScope('game')}>รีวิวเกม</Button>}</div>{reviewed ? <div className="space-y-2"><ReviewStars rating={reviewed.rating}/><p className="whitespace-pre-wrap break-words text-sm">{reviewed.body}</p><p className="text-xs text-primary">ส่งรีวิวแล้ว</p></div> : <><div className="flex gap-1" role="group" aria-label="คะแนนรีวิว">{[1,2,3,4,5].map(n => <Button key={n} type="button" variant="ghost" size="icon" aria-label={`${n} ดาว`} aria-pressed={rating===n} onClick={() => setRating(n)}><Star className={n<=rating?'fill-primary text-primary':'text-muted-foreground'}/></Button>)}</div><label className="block space-y-1 text-sm">ชื่อที่แสดง<input required maxLength={60} value={name} onChange={e=>setName(e.target.value)} className="w-full rounded-lg border border-input bg-surface p-2"/></label><label className="block space-y-1 text-sm">ข้อความรีวิว<textarea required maxLength={2000} rows={3} value={body} onChange={e=>setBody(e.target.value)} className="w-full rounded-lg border border-input bg-surface p-2"/></label><Button type="submit" variant="buy" disabled={busy || !existing}>{busy?<Loader2 className="animate-spin"/>:<Send/>}ส่งรีวิว</Button></>}</form>}</div>;
}
