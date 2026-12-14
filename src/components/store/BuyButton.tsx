import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { canAfford, formatTHB, type Product } from "@/data/products";
import { useAuth, useProfile } from "@/hooks/use-auth";
import { thaiError } from "@/lib/errors";

export function BuyButton({
  product,
  size = "sm",
  className,
  label = "ซื้อ",
}: {
  product: Pick<Product, "id" | "title" | "price" | "available">;
  size?: ButtonProps["size"];
  className?: string;
  label?: string;
}) {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const outOfStock = product.available <= 0;
  const balance = profile?.balance ?? 0;
  const enough = canAfford(balance, product.price);

  function handleClick() {
    if (!user) {
      toast("กรุณาเข้าสู่ระบบก่อนซื้อสินค้า", {
        action: { label: "เข้าสู่ระบบ", onClick: () => navigate({ to: "/login" }) },
      });
      return;
    }
    setOpen(true);
  }

  async function confirm() {
    setBusy(true);
    const { error } = await supabase.rpc("purchase_product", { _product_id: product.id });
    setBusy(false);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["products"] }),
      queryClient.invalidateQueries({ queryKey: ["profile"] }),
      queryClient.invalidateQueries({ queryKey: ["orders"] }),
    ]);
    if (error) {
      toast.error(thaiError(error));
      return;
    }
    setOpen(false);
    toast.success(`ซื้อ "${product.title}" สำเร็จ!`, {
      description: "คีย์ของคุณพร้อมใช้งานแล้วในประวัติการสั่งซื้อ",
      action: { label: "ดูคีย์", onClick: () => navigate({ to: "/orders" }) },
    });
  }

  return (
    <>
      <Button
        variant="buy"
        size={size}
        className={className}
        onClick={handleClick}
        disabled={outOfStock}
        aria-label={outOfStock ? `${product.title} สินค้าหมด` : `ซื้อ ${product.title}`}
      >
        {outOfStock ? (
          "สินค้าหมด"
        ) : (
          <>
            <ShoppingCart /> {label}
          </>
        )}
      </Button>

      <AlertDialog open={open} onOpenChange={(v) => !busy && setOpen(v)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ยืนยันการสั่งซื้อ</AlertDialogTitle>
            <AlertDialogDescription>{product.title}</AlertDialogDescription>
          </AlertDialogHeader>
          <dl className="space-y-2 rounded-lg border border-border bg-surface p-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">ราคา</dt>
              <dd className="font-semibold text-primary">{formatTHB(product.price)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">ยอดเงินคงเหลือ</dt>
              <dd>{formatTHB(balance)}</dd>
            </div>
            {enough && (
              <div className="flex justify-between border-t border-border pt-2">
                <dt className="text-muted-foreground">คงเหลือหลังซื้อ</dt>
                <dd>{formatTHB(balance - product.price)}</dd>
              </div>
            )}
          </dl>
          {!enough && (
            <p className="text-sm text-destructive">
              ยอดเงินไม่พอ ขาดอีก {formatTHB(product.price - balance)} กรุณาเติมเงินก่อน
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>ยกเลิก</AlertDialogCancel>
            {enough ? (
              <Button variant="hero" onClick={confirm} disabled={busy}>
                {busy && <Loader2 className="animate-spin" />} ยืนยันซื้อ
              </Button>
            ) : (
              <Button variant="hero" onClick={() => navigate({ to: "/topup" })}>
                ไปเติมเงิน
              </Button>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
