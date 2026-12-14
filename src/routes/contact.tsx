import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Clock, ExternalLink, Facebook, Mail, MessageCircle } from "lucide-react";
import { PageHeader } from "@/components/store/PageHeader";
import { storeContentQuery } from "@/lib/management.queries";
import { STORE } from "@/lib/store-config";

const title = `ติดต่อเรา | ${STORE.name}`;
const description = `ติดต่อทีมงาน ${STORE.name} ผ่านช่องทางที่ร้านเปิดให้บริการ พร้อมดูแลและรับประกันสินค้าทุกชิ้น`;

export const Route = createFileRoute("/contact")({
  loader: ({ context }) => context.queryClient.ensureQueryData(storeContentQuery()),
  head: () => ({
    meta: [
      { title }, { name: "description", content: description },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { data: content } = useSuspenseQuery(storeContentQuery());
  const contact = content.contact;
  const channels = contact ? [
    contact.show_line && contact.line_text ? { icon: MessageCircle, label: "LINE Official", value: contact.line_text, url: contact.line_url || null } : null,
    contact.show_email && contact.email ? { icon: Mail, label: "อีเมล", value: contact.email, url: `mailto:${contact.email}` } : null,
    contact.show_facebook && contact.facebook_text ? { icon: Facebook, label: "Facebook", value: contact.facebook_text, url: contact.facebook_url || null } : null,
    contact.show_hours && contact.hours ? { icon: Clock, label: "เวลาทำการ", value: contact.hours, url: null } : null,
  ].filter((channel) => channel !== null) : [];

  return (
    <>
      <PageHeader title="ติดต่อเรา" subtitle="มีปัญหาเรื่องคีย์หรือการชำระเงิน ทีมงานพร้อมช่วยเหลือ" />
      <div className="mx-auto grid max-w-5xl gap-4 px-4 py-10 sm:grid-cols-2 sm:px-6">
        {channels.map(({ icon: Icon, label, value, url }) => <div key={label} className="flex items-start gap-4 rounded-xl border border-border bg-card p-5 shadow-card"><span className="grid size-11 shrink-0 place-items-center rounded-lg bg-gradient-primary text-primary-foreground"><Icon className="size-5" /></span><div className="min-w-0"><p className="text-sm text-muted-foreground">{label}</p>{url ? <a href={url} target={url.startsWith("https://") ? "_blank" : undefined} rel={url.startsWith("https://") ? "noreferrer" : undefined} className="mt-0.5 inline-flex break-all font-semibold hover:text-primary">{value}<ExternalLink className="ml-1.5 mt-1 size-3.5 shrink-0" /></a> : <p className="mt-0.5 font-semibold">{value}</p>}</div></div>)}
        {channels.length === 0 && <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground sm:col-span-2">ขณะนี้ร้านยังไม่ได้เปิดช่องทางติดต่อ</p>}
      </div>
    </>
  );
}
