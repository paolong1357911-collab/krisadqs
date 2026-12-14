<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
## Project rules
- Steam game details are converted to inert readable text with a parser and stored on products; detail-only fields are projected only for individual products to keep catalog lists lean.
- Product purchase conditions use one shared type-based helper so all detail pages follow the same conditions.
- Featured homepage games use a dedicated public catalog query and a weighted, capped selection helper; only active Steam key/offline categories qualify, and media comes from existing admin-managed rows.
- Store name, contact info and nav links live in `src/lib/store-config.ts`; every page reads from it so rebranding is a one-file change.
- Mock catalog lives in `src/data/products.ts`; discount % is computed from price vs original price, never hardcoded.
- Store UI components live in `src/components/store/`; shared shell (Navbar/Footer/Toaster) wraps `<Outlet />` in `__root.tsx`.
- Live category headings and banner content use database-backed catalog queries; default category constants remain only as fallback labels so new categories need no code changes.
- Admin mutations use the authenticated browser client and database role policies; sales totals use an admin-checked invoker RPC to avoid truncated client-side totals.
- Admin UI and route access share `adminAccessQuery`; roles come only from Cloud, so browser email or cached storage cannot elevate access.
- Owner bootstrap runs in auth lifecycle triggers after email verification against the protected owner allowlist; deployments apply migrations instead of seeding credentials on page load.
- Product and banner uploads share private cover storage; public catalog helpers sign only images referenced by visible catalog content, keeping direct storage reads admin-only.
- Seed product covers live in the private covers bucket under seed/ and rows reference them as storage://covers/...; the source project's /__l5e asset URLs do not resolve here.
- Product regions, explicit Thailand compatibility, and genres live on catalog rows; never infer activation guarantees from a region label alone.
- Reviews reference purchased orders and are protected by buyer/role policies; public RPC projections omit user/order identifiers and compute scores over all matching reviews.
- Shared product metadata helpers own genre matching, Steam genre mapping, activation labels, and review input validation so admin/storefront rules remain consistent.
- The all-products catalog uses server-filtered 20-row pages with exact totals and genre counts; filter-keyed view state resets appended pages on any search/category/genre change.
- Steam cover imports probe the standard portrait and fall back to the API header; persist imported cover bytes privately and preserve manually supplied covers during automatic sync.
- Store review summaries are shared by the footer and hero; written store reviews remain accessible in the footer dialog and scores always come from real reviews.
