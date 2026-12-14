import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { KeyRound, Loader2, LogIn, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/store/Logo";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { thaiError } from "@/lib/errors";
import { STORE } from "@/lib/store-config";

const title = `เข้าสู่ระบบ / สมัครสมาชิก | ${STORE.name}`;
const description = `เข้าสู่ระบบหรือสมัครสมาชิก ${STORE.name} เพื่อเติมเงิน ซื้อสินค้า และรับคีย์อัตโนมัติ`;

function safeRedirect(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return undefined;
  return trimmed;
}

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = safeRedirect(search["redirect"]);
    return redirect ? { redirect } : {};
  },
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
  component: LoginPage,
});

const field =
  "h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary/70 focus:ring-2 focus:ring-primary/20";

type Mode = "login" | "register" | "forgot";

function LoginPage() {
  const { redirect } = Route.useSearch();
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && user) {
      navigate({ to: (redirect || "/") as "/", replace: true });
    }
  }, [ready, user, redirect, navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      toast.error("กรุณากรอกอีเมล");
      return;
    }

    if (mode === "forgot") {
      setBusy(true);
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setBusy(false);
      if (error) {
        toast.error(thaiError(error));
        return;
      }
      toast.success("ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลของคุณแล้ว");
      setMode("login");
      return;
    }

    if (password.length < 6) {
      toast.error("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร");
      return;
    }
    if (mode === "register" && password !== confirmPassword) {
      toast.error("รหัสผ่านทั้งสองช่องไม่ตรงกัน");
      return;
    }

    setBusy(true);
    if (mode === "login") {
      const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
      setBusy(false);
      if (error) {
        toast.error(thaiError(error));
        return;
      }
      toast.success("เข้าสู่ระบบสำเร็จ");
      navigate({ to: (redirect || "/") as "/", replace: true });
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: { emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (error) {
      toast.error(thaiError(error));
      return;
    }
    if (data.session) {
      toast.success("สมัครสมาชิกสำเร็จ ยินดีต้อนรับสู่ " + STORE.name);
      navigate({ to: (redirect || "/") as "/", replace: true });
    } else {
      toast.success("สมัครสมาชิกแล้ว กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชี");
      setMode("login");
    }
  }

  return (
    <div className="bg-grid">
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-16">
        <div className="rounded-2xl border border-border bg-card p-7 shadow-card">
          <Logo />

          <div className="mt-6 grid grid-cols-2 rounded-lg border border-border bg-surface p-1 text-sm">
            <Button
              type="button"
              onClick={() => setMode("login")}
              className={mode === "login" ? "rounded-md bg-primary py-2 font-semibold text-primary-foreground" : "py-2 text-muted-foreground hover:text-foreground"}
            >
              เข้าสู่ระบบ
            </Button>
            <Button
              type="button"
              onClick={() => setMode("register")}
              className={mode === "register" ? "rounded-md bg-primary py-2 font-semibold text-primary-foreground" : "py-2 text-muted-foreground hover:text-foreground"}
            >
              สมัครสมาชิก
            </Button>
          </div>

          <h1 className="mt-5 text-2xl font-semibold">
            {mode === "login" ? "เข้าสู่ระบบ" : mode === "register" ? "สมัครสมาชิกใหม่" : "ลืมรหัสผ่าน"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "login"
              ? "ยินดีต้อนรับกลับมา! กรอกอีเมลและรหัสผ่านเพื่อเข้าใช้งาน"
              : mode === "register"
                ? "สร้างบัญชีฟรี รับกระเป๋าเงินเริ่มต้น ฿0 และซื้อคีย์ได้ทันที"
                : "กรอกอีเมลที่ใช้สมัคร เพื่อรับลิงก์ตั้งรหัสผ่านใหม่"}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">อีเมล</span>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={field}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </label>

            {mode !== "forgot" && (
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">รหัสผ่าน</span>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={field}
                  placeholder="อย่างน้อย 6 ตัวอักษร"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
              </label>
            )}

            {mode === "register" && (
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">ยืนยันรหัสผ่าน</span>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={field}
                  placeholder="กรอกรหัสผ่านอีกครั้ง"
                  autoComplete="new-password"
                />
              </label>
            )}

            <Button type="submit" variant="hero" size="lg" className="w-full" disabled={busy}>
              {busy ? (
                <Loader2 className="animate-spin" />
              ) : mode === "login" ? (
                <LogIn />
              ) : mode === "register" ? (
                <UserPlus />
              ) : (
                <KeyRound />
              )}
              {mode === "login" ? "เข้าสู่ระบบ" : mode === "register" ? "สมัครสมาชิก" : "ส่งลิงก์รีเซ็ตรหัสผ่าน"}
            </Button>
          </form>

          <div className="mt-4 text-center text-sm">
            {mode === "login" ? (
              <Button type="button" onClick={() => setMode("forgot")} className="text-muted-foreground hover:text-primary">
                ลืมรหัสผ่าน?
              </Button>
            ) : mode === "forgot" ? (
              <Button type="button" onClick={() => setMode("login")} className="text-muted-foreground hover:text-primary">
                กลับไปเข้าสู่ระบบ
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
