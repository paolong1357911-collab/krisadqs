import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Copy, Package } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/store/PageHeader';
import { ordersQuery } from '@/lib/store.queries';
import { categoryLabel, formatTHB } from '@/data/products';
import { STORE } from '@/lib/store-config';
import { ReviewForm } from '@/components/store/ReviewForm';
const title = `ประวัติการสั่งซื้อ | ${STORE.name}`;
const description = `ดูและคัดลอกคีย์เกมที่ซื้อจาก ${STORE.name}`;
export const Route = createFileRoute('/_authenticated/orders')({
  loader: ({ context }) => context.queryClient.ensureQueryData(ordersQuery()),
  head: () => ({ meta: [{ title }, { name: 'description', content: description }, { property: 'og:title', content: title }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
  component: OrdersPage,
  errorComponent: () => <div role="alert" className="p-10 text-center">ไม่สามารถโหลดประวัติได้ กรุณาลองใหม่</div>,
  notFoundComponent: () => <div className="p-10 text-center">ไม่พบรายการ</div>,
});
function OrdersPage() {
  const { data: orders } = useSuspenseQuery(ordersQuery());
  return <><PageHeader title="ประวัติการสั่งซื้อ" subtitle={`${orders.length} รายการ`} />
    <div className="mx-auto max-w-5xl space-y-4 px-4 py-8 sm:px-6">
      {!orders.length && <div className="py-16 text-center text-muted-foreground"><Package className="mx-auto mb-4 size-10" />ยังไม่มีประวัติการสั่งซื้อ</div>}
      {orders.map(o => <article key={o.id} className="rounded-lg border border-border bg-card p-5">
        <div className="flex flex-wrap justify-between gap-3"><div><span className="text-xs text-muted-foreground">{categoryLabel(o.category)} · {new Date(o.created_at).toLocaleString('th-TH')}</span><h2 className="mt-1 text-lg font-semibold">{o.product_title}</h2></div><span className="text-lg font-semibold text-primary">{formatTHB(Number(o.price))}</span></div>
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-border bg-surface p-3"><code className="min-w-0 flex-1 whitespace-pre-wrap break-all text-sm">{o.delivered_content}</code><Button variant="ghost" size="icon" aria-label={`คัดลอกคีย์ ${o.product_title}`} title="คัดลอกคีย์" onClick={async () => { try { await navigator.clipboard.writeText(o.delivered_content); toast.success('คัดลอกคีย์แล้ว'); } catch { toast.error('ไม่สามารถคัดลอกได้ กรุณาเลือกข้อความคีย์'); } }}><Copy /></Button></div>
        <p className="mt-2 break-all text-xs text-muted-foreground">เลขที่คำสั่งซื้อ {o.id}</p>
        <ReviewForm orderId={o.id} productId={o.product_id} />
      </article>)}
    </div></>;
}
