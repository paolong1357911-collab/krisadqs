import type { Product } from '@/data/products';
import { activationLabel,isSteamKey } from '@/lib/product-metadata';
export function RegionBadge({product}: {product: Product}) { if (!isSteamKey(product)) return null; return <span className={`w-fit rounded-md border px-2 py-1 text-xs ${product.thailandActivation === 'supported' ? 'border-primary/35 bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}>{activationLabel(product.keyRegion ?? '',product.thailandActivation ?? 'unverified')}</span>; }
