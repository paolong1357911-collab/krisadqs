import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/store/PageHeader";
import { ProductsPanel } from "@/components/admin/ProductsPanel";
import { TopupsPanel } from "@/components/admin/TopupsPanel";
import { BannerPanel } from "@/components/admin/BannerPanel";
import { CategoriesPanel } from "@/components/admin/CategoriesPanel";
import { SalesPanel } from "@/components/admin/SalesPanel";
import { OrdersPanel } from "@/components/admin/OrdersPanel";
import { UsersPanel } from "@/components/admin/UsersPanel";
import { ContactPanel } from "@/components/admin/ContactPanel";
import { adminProductStatsQuery, adminProductsQuery, ordersQuery, profilesQuery, topupsQuery } from "@/lib/store.queries";
import { adminBannerQuery, adminCategoriesQuery, adminContactQuery } from "@/lib/management.queries";
import { supabase } from "@/integrations/supabase/client";
import { STORE } from "@/lib/store-config";
import { adminAccessQuery } from "@/lib/admin-access";

import { ReviewsPanel } from "@/components/admin/ReviewsPanel";
import { adminReviewsQuery } from "@/lib/reviews.queries";

type AdminTab = "products" | "categories" | "banner" | "contact" | "orders" | "topups" | "users" | "sales" | "reviews";
const tabs: Array<{ id: AdminTab; label: string }> = [
  { id: "products", label: "สินค้าและสต็อก" },
  { id: "categories", label: "หมวดหมู่" },
  { id: "banner", label: "แบนเนอร์" },
  { id: "contact", label: "ช่องทางติดต่อ" },
  { id: "orders", label: "คำสั่งซื้อ" },
  { id: "topups", label: "คำขอเติมเงิน" },
  { id: "users", label: "สมาชิกและกระเป๋าเงิน" },
  { id: "sales", label: "ยอดขาย" },
  { id: "reviews", label: "รีวิวลูกค้า" },
];
const title = `จัดการร้าน | ${STORE.name}`;
const description = `จัดการสินค้า สต็อกคีย์ คำสั่งซื้อ สมาชิก และยอดขาย ${STORE.name}`;

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (search: Record<string, unknown>): { tab?: AdminTab } => {
    const tab = search["tab"];
    return tabs.some((item) => item.id === tab) ? { tab: tab as AdminTab } : {};
  },
  beforeLoad: async ({ context }) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("กรุณาเข้าสู่ระบบก่อน");
    const allowed = await context.queryClient.fetchQuery(adminAccessQuery(user.id));
    if (!allowed) throw new Error("คุณไม่มีสิทธิ์เข้าหน้าแอดมิน");
  },
  loader: ({ context }) => Promise.all([
    context.queryClient.ensureQueryData(adminProductsQuery()),
    context.queryClient.ensureQueryData(adminReviewsQuery()),
    context.queryClient.ensureQueryData(adminProductStatsQuery()),
    context.queryClient.ensureQueryData(topupsQuery()),
    context.queryClient.ensureQueryData(ordersQuery()),
    context.queryClient.ensureQueryData(profilesQuery()),
    context.queryClient.ensureQueryData(adminCategoriesQuery()),
    context.queryClient.ensureQueryData(adminBannerQuery()),
    context.queryClient.ensureQueryData(adminContactQuery()),
  ]),
  head: () => ({ meta: [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminPage,
  errorComponent: ({ error }) => <div role="alert" className="px-4 py-16 text-center"><ShieldCheck className="mx-auto mb-4 size-12 text-muted-foreground" /><h1 className="text-xl font-semibold">{error instanceof Error ? error.message : "เกิดข้อผิดพลาด"}</h1></div>,
  notFoundComponent: () => <div className="p-10 text-center">ไม่พบหน้าแอดมิน</div>,
});

function AdminPage() {
  const { tab = "products" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: profiles } = useSuspenseQuery(profilesQuery());
  const emails = new Map(profiles.map((profile) => [profile.id, profile.email ?? ""]));

  return (
    <>
      <PageHeader title="จัดการร้าน" subtitle={STORE.name} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-wrap gap-2 border-b border-border pb-4" role="tablist" aria-label="เมนูจัดการร้าน">
          {tabs.map((item) => <Button key={item.id} variant={tab === item.id ? "buy" : "ghost"} role="tab" aria-selected={tab === item.id} onClick={() => navigate({ search: { tab: item.id } })}>{item.label}</Button>)}
        </div>
        {tab === "products" && <ProductsPanel />}
        {tab === "categories" && <CategoriesPanel />}
        {tab === "banner" && <BannerPanel />}
        {tab === "contact" && <ContactPanel />}
        {tab === "orders" && <OrdersPanel emails={emails} />}
        {tab === "topups" && <TopupsPanel emails={emails} />}
        {tab === "users" && <UsersPanel />}
        {tab === "sales" && <SalesPanel />}
        {tab === "reviews" && <ReviewsPanel />}
      </div>
    </>
  );
}
