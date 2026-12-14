import { useState } from 'react';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { BadgeCheck, Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { publicReviewsQuery } from '@/lib/reviews.queries';
export function ReviewStars({rating,large=false}: {rating:number;large?:boolean}) {return <div className="flex gap-1" aria-label={`${rating.toFixed(1)} จาก 5 ดาว`}>{[1,2,3,4,5].map(n => <span key={n} className={`${large ? 'p-2' : 'p-1'} ${rating >= n - 0.5 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}><Star className={large ? 'size-6 fill-current' : 'size-3.5 fill-current'}/></span>)}</div>;}
export function ReviewsSection({productId=null}: {productId?:string|null}) {
 const [offset,setOffset] = useState(0);
 const {data} = useSuspenseQuery(publicReviewsQuery(productId,offset));
 return <section className="border-t border-border py-12"><div className="mx-auto max-w-7xl px-4 sm:px-6">
 <div className="mb-8 flex flex-wrap items-center justify-between gap-6"><div><h2 className="text-2xl font-semibold">{productId ? 'รีวิวเกมจากผู้ซื้อ' : 'เสียงจากลูกค้า WaysKeyShop'}</h2><div className="mt-3 flex flex-wrap items-center gap-4"><ReviewStars rating={data.average} large/><div><p className="text-lg font-semibold">{data.total ? `${data.average.toFixed(1)} / 5.0` : 'ยังไม่มีคะแนน'}</p><p className="text-sm text-muted-foreground">{data.total.toLocaleString('th-TH')} รีวิวจากผู้ซื้อจริง</p></div></div></div><Link to="/orders" className="inline-flex items-center gap-2 text-sm font-medium text-primary"><BadgeCheck className="size-4"/>เขียนรีวิวจากคำสั่งซื้อ</Link></div>
 {data.reviews.length ? <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{data.reviews.map(r => <article key={r.id} className="rounded-lg border border-border bg-card p-5"><ReviewStars rating={r.rating}/><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed">{r.body}</p><div className="mt-5 border-t border-border pt-3"><p className="break-words text-sm font-medium">{r.display_name}</p><p className="mt-1 flex items-center gap-1 text-xs text-primary"><BadgeCheck className="size-3.5"/>ยืนยันการซื้อแล้ว</p><time className="mt-1 block text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString('th-TH')}</time></div></article>)}</div> : <p className="py-6 text-muted-foreground">ยังไม่มีรีวิว{productId ? 'เกมนี้' : 'ร้านค้า'}</p>}
 {data.total > 10 && <div className="mt-6 flex items-center justify-end gap-3"><Button variant="outline" size="icon" aria-label="รีวิวหน้าก่อนหน้า" disabled={offset===0} onClick={() => setOffset(v => Math.max(0,v-10))}><ChevronLeft/></Button><span className="text-sm text-muted-foreground">{Math.floor(offset/10)+1} / {Math.ceil(data.total/10)}</span><Button variant="outline" size="icon" aria-label="รีวิวหน้าถัดไป" disabled={offset+10>=data.total} onClick={() => setOffset(v => v+10)}><ChevronRight/></Button></div>}
 </div></section>;
}
