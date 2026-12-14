import { QrCode, Wallet } from "lucide-react";

export function PaymentBadges() {
  return (
    <div className="flex flex-wrap gap-2">
      <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm font-medium">
        <QrCode className="size-4 text-primary-glow" /> PromptPay
      </span>
      <span className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-raised px-3 py-2 text-sm font-medium">
        <Wallet className="size-4 text-sale" /> TrueMoney Wallet
      </span>
    </div>
  );
}
