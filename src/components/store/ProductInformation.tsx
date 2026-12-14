import type { Product } from "@/data/products";
import { productConditions } from "@/lib/product-conditions";

export function ProductInformation({ product }: { product: Product }) {
  const about = product.aboutTheGame || product.description;
  return (
    <div className="mt-8 space-y-8">
      <div className="grid gap-6 sm:grid-cols-2">
        {productConditions(product).map(condition => <section key={condition.title} className="border-l-2 border-primary bg-surface p-5">
          <h2 className="font-semibold text-primary">{condition.title}</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted-foreground">{condition.lines.map(line => <li key={line}>{line}</li>)}</ul>
        </section>)}
      </div>
      {(product.minimumRequirements || product.recommendedRequirements) && <section className="border-t border-border pt-6">
        <h2 className="text-lg font-semibold">สเปกเครื่องที่ต้องใช้</h2>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <div><h3 className="font-medium text-primary">ขั้นต่ำ</h3><p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">{product.minimumRequirements || "Steam ไม่ได้ระบุสเปกขั้นต่ำ"}</p></div>
          <div><h3 className="font-medium text-primary">แนะนำ</h3><p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-muted-foreground">{product.recommendedRequirements || "Steam ไม่ได้ระบุสเปกแนะนำ"}</p></div>
        </div>
      </section>}
      {(about || Boolean(product.steamFeatures?.length)) && <section className="border-t border-border pt-6">
        <h2 className="text-lg font-semibold">เกี่ยวกับเกมนี้</h2>
        {Boolean(product.steamFeatures?.length) && <div className="mt-3 flex flex-wrap gap-2">{product.steamFeatures?.map(feature => <span key={feature} className="max-w-full break-words rounded-md border border-border bg-muted px-2.5 py-1 text-xs text-muted-foreground">{feature}</span>)}</div>}
        {about && <p className="mt-4 whitespace-pre-line break-words text-sm leading-7 text-muted-foreground">{about}</p>}
      </section>}
    </div>
  );
}