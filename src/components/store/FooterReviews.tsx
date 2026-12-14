import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { BadgeCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { publicReviewsQuery } from '@/lib/reviews.queries';
import { STORE } from '@/lib/store-config';
import { ReviewStars, ReviewsSection } from './ReviewsSection';

export function FooterReviews() {
  const { data } = useSuspenseQuery(publicReviewsQuery());
  const [open, setOpen] = useState(false);
  return <div className="min-w-0">
    <h3 className="mb-4 text-sm font-semibold">เสียงจากลูกค้า {STORE.name}</h3>
    <ReviewStars rating={data.average}/>
    <p className="mt-3 font-display text-xl font-semibold">{data.total ? `${data.average.toFixed(1)} / 5.0` : 'ยังไม่มีคะแนน'}</p>
    <p className="mt-1 text-xs text-muted-foreground">{data.total.toLocaleString('th-TH')} รีวิวจากผู้ซื้อจริง</p>
    <Button asChild variant="link" className="mt-3 h-auto justify-start whitespace-normal p-0 text-left text-xs"><Link to="/orders"><BadgeCheck className="shrink-0"/>เขียนรีวิวจากคำสั่งซื้อ</Link></Button>
    {data.total > 0 && <Button variant="ghost" size="sm" className="mt-3 block px-0 text-xs text-muted-foreground" onClick={() => setOpen(true)}>อ่านรีวิวทั้งหมด</Button>}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-3xl"><DialogHeader><DialogTitle>รีวิวร้าน {STORE.name}</DialogTitle></DialogHeader>{open && <ReviewsSection/>}</DialogContent></Dialog>
  </div>;
}
