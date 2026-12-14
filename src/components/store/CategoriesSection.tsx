import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CreditCard, Gamepad2, KeySquare, MonitorSmartphone, UserRound, LayoutGrid } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { storeContentQuery } from "@/lib/management.queries";
import { SectionHeading } from "./SectionHeading";

const ICONS: Record<string, LucideIcon> = {
  "steam-cdkey": KeySquare,
  "steam-offline": Gamepad2,
  "steam-account": UserRound,
  "windows-key": MonitorSmartphone,
  "topup-card": CreditCard,
};

export function CategoriesSection() {
  const { data: content } = useSuspenseQuery(storeContentQuery());
  if (content.categories.length === 0) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <SectionHeading title="หมวดหมู่สินค้า" icon={<LayoutGrid />} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
        {content.categories.map((cat) => {
          const Icon = ICONS[cat.id] ?? LayoutGrid;
          return (
            <Link key={cat.id} to="/products" search={{ cat: cat.id }} className="group relative overflow-hidden rounded-xl border border-border bg-surface bg-grid p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-glow">
              <span className="grid size-12 place-items-center rounded-xl bg-gradient-primary text-primary-foreground transition-transform group-hover:scale-110"><Icon className="size-6" /></span>
              <h3 className="mt-4 text-base font-semibold sm:text-lg">{cat.label}</h3>
              <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{cat.description}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
