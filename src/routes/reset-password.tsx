import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/store/Logo";
import { supabase } from "@/integrations/supabase/client";
import { thaiError } from "@/lib/errors";
import { STORE } from "@/lib/store-config";

const title = `ตั้งรหัสผ่านใหม่ | ${STORE.name}`;
const description = `ตั้งรหัสผ่านใหม่สำหรับบัญชี ${STORE.name} ของคุณ`;

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

const field =
  "h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/70 focus:ring-2 focus:ring-primary/20";

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร");
      return;
    }
    if (password !== confirm) {
      toast.error("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(thaiError(error));
      return;
    }
    toast.success("เปลี่ยนรหัสผ่านสำเร็จ");
    navigate({ to: "/", replace: true });
  }

  return (
    <div className="bg-grid">
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-16">
        <div className="rounded-2xl border border-border bg-card p-7 shadow-card">
          <Logo />
          <h1 className="mt-6 text-2xl font-semibold">ตั้งรหัสผ่านใหม่</h1>
          {!ready ? (
            <p className="mt-2 text-sm text-muted-foreground">
              กรุณาเปิดหน้านี้จากลิงก์รีเซ็ตรหัสผ่านในอีเมลของคุณ
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">รหัสผ่านใหม่</span>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={field}
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  autoComplete="new-password"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">ยืนยันรหัสผ่านใหม่</span>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className={field}
                  placeholder="กรอกรหัสผ่านอีกครั้ง"
                  autoComplete="new-password"
                />
              </label>
              <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" /> : <KeyRound />} บันทึกรหัสผ่านใหม่
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}