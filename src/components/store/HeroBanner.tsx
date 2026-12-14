import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowRight, ShieldCheck, Star, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { storeContentQuery } from '@/lib/management.queries';
import { publicReviewsQuery } from '@/lib/reviews.queries';
import heroImage from '@/assets/hero.jpg';

export function HeroBanner() {
  const { data: content } = useSuspenseQuery(storeContentQuery());
  const { data: reviews } = useSuspenseQuery(publicReviewsQuery());
  const banner = content.banner;
  const badges = [
    { icon: Zap, label: 'ส่งอัตโนมัติ 24 ชม.' },
    { icon: ShieldCheck, label: 'มีประกันดูแลตลอด' },
    { icon: Star, label: reviews.total ? `รีวิว ${reviews.average.toFixed(1)} ★` : 'รีวิวจากผู้ซื้อ', star: true },
  ];
  return <section className="relative isolate overflow-hidden border-b border-border/60" aria-label="แบนเนอร์ร้าน">
    <img src={banner?.imageUrl || heroImage} alt="" width={1920} height={500} className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_center] opacity-35 md:opacity-90"/>
    <div className="absolute inset-0 -z-10 bg-hero-fade"/>
    <div className="absolute inset-0 -z-10 bg-hero-bottom"/>
    <div className="mx-auto flex min-h-[440px] max-w-7xl items-center px-4 py-8 sm:min-h-[480px] sm:px-6">
      <div className="w-full max-w-2xl motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-700">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary"><span className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse"/>ระบบออนไลน์ พร้อมส่งทันที</span>
        <h1 className="mt-4 break-words text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">{banner?.title || 'ร้านเกม & คีย์ซอฟต์แวร์'}<br/><span className="text-gradient">{banner?.subtitle || 'อัตโนมัติ 24 ชั่วโมง'}</span></h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">{banner?.description || 'Steam Key, เกมออฟไลน์, บัญชี Steam และ Key Windows แท้ ราคาถูกสุดคุ้ม ชำระเงินแล้วรับสินค้าทันทีผ่านระบบอัตโนมัติ ไม่ต้องรอแอดมิน'}</p>
        <div className="mt-5"><Button asChild variant="hero" size="lg"><Link to="/products">ดูสินค้าทั้งหมด<ArrowRight/></Link></Button></div>
        <ul className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">{badges.map(({ icon: Icon, label, star }) => <li key={label} className="flex min-w-0 flex-col items-center gap-2 rounded-lg border border-border bg-surface/70 px-2 py-3 text-center backdrop-blur sm:flex-row sm:text-left"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary"><Icon className={star ? 'size-4 fill-primary' : 'size-4'}/></span><span className="text-xs font-medium sm:text-sm">{label}</span></li>)}</ul>
      </div>
    </div>
  </section>;
}
