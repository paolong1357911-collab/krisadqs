import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Clock, Mail, MessageCircle, Facebook } from "lucide-react";
import { NAV_LINKS, STORE } from "@/lib/store-config";
import { storeContentQuery } from "@/lib/management.queries";
import { Logo } from "./Logo";
import { PaymentBadges } from "./PaymentBadges";
import { FooterReviews } from "./FooterReviews";

export function Footer() {
  const { data: content } = useSuspenseQuery(storeContentQuery());
  const contact = content.contact;

  return (
    <footer className="mt-12 border-t border-border bg-surface">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-5 lg:gap-6">
        <div className="lg:col-span-1">
          <Logo />
          <p className="mt-4 text-sm text-muted-foreground">{STORE.tagline}</p>
          {contact?.show_hours && contact.hours && <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground"><Clock className="mt-0.5 size-4 shrink-0 text-primary" />{contact.hours}</p>}
        </div>
        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider">เมนู</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">{NAV_LINKS.map((link) => <li key={link.to}><Link to={link.to} className="hover:text-primary">{link.label}</Link></li>)}</ul>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider">หมวดหมู่</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">{content.categories.map((category) => <li key={category.id}><Link to="/products" search={{ cat: category.id }} className="hover:text-primary">{category.label}</Link></li>)}</ul>
        </div>
        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider">ติดต่อ & ชำระเงิน</h3>
          <ul className="mb-5 space-y-2 text-sm text-muted-foreground">
            {contact?.show_line && contact.line_text && <li className="flex items-center gap-2"><MessageCircle className="size-4 shrink-0 text-primary" />{contact.line_url ? <a href={contact.line_url} target="_blank" rel="noreferrer" className="hover:text-primary">LINE: {contact.line_text}</a> : <span>LINE: {contact.line_text}</span>}</li>}
            {contact?.show_email && contact.email && <li className="flex items-center gap-2"><Mail className="size-4 shrink-0 text-primary" /><a href={`mailto:${contact.email}`} className="break-all hover:text-primary">{contact.email}</a></li>}
            {contact?.show_facebook && contact.facebook_text && <li className="flex items-center gap-2"><Facebook className="size-4 shrink-0 text-primary" />{contact.facebook_url ? <a href={contact.facebook_url} target="_blank" rel="noreferrer" className="hover:text-primary">{contact.facebook_text}</a> : <span>{contact.facebook_text}</span>}</li>}
          </ul>
          <PaymentBadges />
        </div>
        <FooterReviews />
      </div>
      <div className="border-t border-border"><p className="mx-auto max-w-7xl px-4 py-5 text-center text-xs text-muted-foreground sm:px-6">© {new Date().getFullYear()} {STORE.name} · สงวนลิขสิทธิ์ · สินค้าทั้งหมดเป็นสินค้าดิจิทัล ไม่มีการจัดส่งทางไปรษณีย์</p></div>
    </footer>
  );
}
