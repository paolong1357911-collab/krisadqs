import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { adminContactQuery } from "@/lib/management.queries";
import { contactSettingsError } from "@/lib/store-management";
import { thaiError } from "@/lib/errors";
import { adminField } from "./ProductEditor";

export function ContactPanel() {
  const { data: contact } = useSuspenseQuery(adminContactQuery());
  return <ContactForm key={`${contact.line_text}-${contact.line_url}-${contact.email}-${contact.facebook_text}-${contact.facebook_url}-${contact.hours}-${contact.show_line}-${contact.show_email}-${contact.show_facebook}-${contact.show_hours}`} contact={contact} />;
}

function ContactForm({ contact }: { contact: {
  line_text: string; line_url: string; email: string; facebook_text: string; facebook_url: string; hours: string;
  show_line: boolean; show_email: boolean; show_facebook: boolean; show_hours: boolean;
} }) {
  const qc = useQueryClient();
  const [values, setValues] = useState(contact);
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => setValues((current) => ({ ...current, [key]: value }));

  async function save(event: FormEvent) {
    event.preventDefault();
    const validation = contactSettingsError(values.line_url, values.email, values.facebook_url);
    if (validation) { toast.error(validation); return; }
    setBusy(true);
    try {
      const { error } = await supabase.from("store_contact").update({
        line_text: values.line_text.trim(), line_url: values.line_url.trim(), email: values.email.trim(),
        facebook_text: values.facebook_text.trim(), facebook_url: values.facebook_url.trim(), hours: values.hours.trim(),
        show_line: values.show_line, show_email: values.show_email, show_facebook: values.show_facebook, show_hours: values.show_hours,
      }).eq("id", 1);
      if (error) throw error;
      await Promise.all([qc.invalidateQueries({ queryKey: ["admin-contact"] }), qc.invalidateQueries({ queryKey: ["store-content"] })]);
      toast.success("บันทึกช่องทางติดต่อแล้ว");
    } catch (error) {
      toast.error(thaiError(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="max-w-3xl space-y-6" aria-label="จัดการช่องทางติดต่อ">
      <div><h2 className="text-xl font-semibold">ช่องทางติดต่อและลิงก์</h2><p className="mt-1 text-sm text-muted-foreground">เปิดหรือปิดการ์ดที่ต้องการ ลิงก์เว้นว่างได้หากต้องการแสดงเฉพาะข้อความ การเปลี่ยนแปลงมีผลกับหน้าติดต่อและส่วนท้ายเว็บ</p></div>
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={values.show_line} onChange={(event) => set("show_line", event.target.checked)} />แสดง LINE</label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm">ข้อความ LINE<input value={values.line_text} onChange={(event) => set("line_text", event.target.value)} className={adminField} /></label><label className="space-y-1 text-sm">ลิงก์ LINE<input type="url" value={values.line_url} onChange={(event) => set("line_url", event.target.value)} placeholder="https://line.me/..." className={adminField} /></label></div>
      </section>
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={values.show_email} onChange={(event) => set("show_email", event.target.checked)} />แสดงอีเมล</label>
        <label className="block space-y-1 text-sm">อีเมล<input type="email" value={values.email} onChange={(event) => set("email", event.target.value)} className={adminField} /></label>
      </section>
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={values.show_facebook} onChange={(event) => set("show_facebook", event.target.checked)} />แสดง Facebook</label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="space-y-1 text-sm">ข้อความ Facebook<input value={values.facebook_text} onChange={(event) => set("facebook_text", event.target.value)} className={adminField} /></label><label className="space-y-1 text-sm">ลิงก์ Facebook<input type="url" value={values.facebook_url} onChange={(event) => set("facebook_url", event.target.value)} placeholder="https://facebook.com/..." className={adminField} /></label></div>
      </section>
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={values.show_hours} onChange={(event) => set("show_hours", event.target.checked)} />แสดงเวลาทำการ</label>
        <label className="block space-y-1 text-sm">ข้อความเวลาทำการ<input value={values.hours} onChange={(event) => set("hours", event.target.value)} className={adminField} /></label>
      </section>
      <Button variant="buy" disabled={busy}><Save />บันทึกช่องทางติดต่อ</Button>
    </form>
  );
}
