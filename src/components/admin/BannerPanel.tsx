import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { adminBannerQuery } from '@/lib/management.queries';
import { uploadStoreImage, previewStoreImage } from '@/lib/store-upload';
import { thaiError } from '@/lib/errors';
import heroImage from '@/assets/hero.jpg';
import { adminField } from './ProductEditor';
export function BannerPanel(){const {data:banner}=useSuspenseQuery(adminBannerQuery());return <BannerForm key={`${banner.title}-${banner.subtitle}-${banner.description}-${banner.image_path}`} banner={banner}/>;}
function BannerForm({banner}:{banner:{title:string;subtitle:string;description:string;image_path:string|null}}){
  const qc=useQueryClient();const [title,setTitle]=useState(banner.title);const [subtitle,setSubtitle]=useState(banner.subtitle);const [description,setDescription]=useState(banner.description);const [file,setFile]=useState<File|null>(null);const [reset,setReset]=useState(false);const [busy,setBusy]=useState(false);
  const {data:image}=useQuery({queryKey:['admin-banner-image',banner.image_path],queryFn:()=>previewStoreImage(banner.image_path)});
  async function save(e:FormEvent){e.preventDefault();setBusy(true);let uploaded:string|null=null;try{if(file)uploaded=await uploadStoreImage(file);const {error}=await supabase.from('store_banner').update({title:title.trim(),subtitle:subtitle.trim(),description:description.trim(),image_path:uploaded??(reset?null:banner.image_path)}).eq('id',1);if(error)throw error;await Promise.all([qc.invalidateQueries({queryKey:['admin-banner']}),qc.invalidateQueries({queryKey:['store-content']})]);toast.success('บันทึกแบนเนอร์แล้ว');}catch(e){if(uploaded)await supabase.storage.from('covers').remove([uploaded.slice('storage://covers/'.length)]);toast.error(thaiError(e));}finally{setBusy(false);}}
  return <form onSubmit={save} className="grid gap-8 lg:grid-cols-2" aria-label="แก้ไขแบนเนอร์"><div className="space-y-4"><h2 className="text-xl font-semibold">แก้ไขแบนเนอร์หน้าแรก</h2><label className="block space-y-1 text-sm">หัวข้อหลัก<input required value={title} onChange={e=>setTitle(e.target.value)} className={adminField}/></label><label className="block space-y-1 text-sm">หัวข้อรอง<input value={subtitle} onChange={e=>setSubtitle(e.target.value)} className={adminField}/></label><label className="block space-y-1 text-sm">ข้อความรายละเอียด<textarea rows={4} value={description} onChange={e=>setDescription(e.target.value)} className={adminField}/></label><label className="block space-y-2 text-sm">ภาพแบนเนอร์<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{setFile(e.target.files?.[0]??null);setReset(false);}} className="block w-full text-sm"/></label><p className="text-xs leading-relaxed text-muted-foreground">ขนาดภาพที่แนะนำ: 1920 × 500 px (สัดส่วนประมาณ 4:1) รองรับไฟล์ JPG, PNG, WebP</p><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={reset} onChange={e=>{setReset(e.target.checked);setFile(null);}}/>ใช้ภาพแบนเนอร์เริ่มต้น</label><Button variant="buy" disabled={busy}><Save/>บันทึกแบนเนอร์</Button></div><div><h3 className="mb-3 font-medium">ภาพปัจจุบัน</h3><img src={reset?heroImage:image||heroImage} alt="ภาพแบนเนอร์ปัจจุบัน" className="aspect-[96/25] w-full rounded-lg border border-border object-cover"/></div></form>;
}
