# WaysKeyShop roadmap

- [x] Save Steam minimum/recommended PC requirements, game features, and about-the-game details through manual App ID import.
- [x] Show product-type conditions, responsive requirements, and formatted game information on product details.
- [x] Verify Steam import persistence and product detail rendering: imported Portal 2 as a temporary admin, saved and read details back, checked key/offline terms and mobile layout, removed the temporary product/media and admin role; 62 tests passed.
- [ ] Complete the three offline warranty cases; waiting for the owner to provide the exact covered cases. The specified 90-day warranty, three Steam Guard rounds, and offline purchase restrictions are displayed without invented coverage.

- [x] Add database-backed featured game carousel below the banner, with randomized best-selling/in-stock Steam games, gameplay previews, prices, and purchase action.
- [x] Verify featured selection rules, carousel interactions, and desktop/mobile layout. Live shop has no gameplay images/trailers yet; preview behavior is verified with test fixtures, not live media.

- [x] Restore verified owner admin access, automatic verified-email role assignment, and consistent menu/page access; never embed passwords or bypass Cloud authorization.
- [x] Verify owner menu, admin page, hard refresh, mobile layout, and signed-out denial; non-admin denial covered by unit tests. Document destination auth-account import/registration; automatic creation with a hardcoded password is intentionally not implemented.

- [x] Grant admin access to the registered, email-confirmed njtrat@gmail.com account; verified its account menu and admin product/stock page using its signed-in session.
- [x] Put live categories directly below the homepage banner.
- [x] Consolidate banner, categories, products, top-ups, sales, orders, and members into working admin tabs.
- [x] Add Steam product import with Thai details, cover, selectable gameplay images, and private storage copies.
- [x] Add explicit product type/play instructions, bulk stock, and low/out-of-stock warnings.
- [x] Add a gameplay gallery with navigation and full-size viewing on product pages.
- [x] Add searchable order management with delivered-key replacement visible to the customer.
- [x] Add member search, wallet adjustment, and a complete audit history.
- [ ] Import selectable Steam trailers and show them on product pages.
- [x] Automatically clean imported product titles, find their Steam App ID, and save trailers/screenshots for products without videos; preserve manual App ID correction and verify the sync rules.
- [ ] Make category add/hide/delete update every storefront category list, with used-category deletion protection.
- [ ] Add admin-managed contact text, links, and visibility on the contact page and footer.
- [ ] Verify purchase, key replacement, wallet adjustment, and Steam import flows end to end; blocked pending permission to create or change real shop records (test accounts were declined). Admin menu and product/stock page access are verified; public storefront and business-rule tests are complete.

- [x] Add admin region/Thailand activation metadata and Steam CD-Key badges without assuming unverified compatibility.
- [x] Add admin genres, Steam genre import, and live multi-genre sidebar with counts for game categories.
- [x] Add verified-purchase store/game reviews, real homepage scores, and admin review deletion.
- [x] Validate new rules, database permissions, and desktop/mobile flows; 44 unit tests plus live permission checks passed.
- [x] Run permitted temporary purchase/review tests and remove temporary data afterward; verified purchase, key delivery, store/game reviews, score refresh, and admin deletion.

- [x] Prefer validated Steam portrait covers with header fallback; show uncropped 2:3 cards with aligned information.
- [x] Reduce homepage banner to about 480px, remove top-up CTA, and add banner upload sizing guidance.
- [x] Move homepage review summary into the rightmost footer column while retaining access to written reviews.
- [x] Load catalog from the database in batches of 20; reset on search/category/genre changes and preserve accurate counts.
- [x] Verify cover fallback, pagination/filter rules, and desktop/mobile storefront; 51 tests passed, real catalog search/genres verified, multi-page UI verified with network fixtures (live catalog has fewer than 20 matching rows). Admin preview check unavailable because requester has no matching auth account; upload guidance verified in source.
- [x] Reconfirm the repeated uploaded brief against the completed changes and final validation.
- [x] Make product delivery text match Steam Offline versus key/software products and show one product-type badge.
- [x] Combine trailers and screenshots into one selectable media gallery with a normal expand control and a 2:3 uncropped cover.
- [x] Verify the revised product detail behavior and desktop/mobile layout; 55 tests passed and all 8 live product pages checked.

## Kinguin integration
- [ ] Add admin-only Kinguin settings, search, import, balance, and individual/bulk price synchronization.
- [ ] Add durable paid-order processing and wallet/slip approval paths with duplicate-order protection.
- [ ] Verify pricing/security rules and UI; live API verification waits for Kinguin credentials.
