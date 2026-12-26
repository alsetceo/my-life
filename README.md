# My Life

Personal dashboard and libraries, served by GitHub Pages from this repository.

- `shared/style.css`: shared design tokens, controls, and scoped layouts for each existing section.
- `shared/auth.js`: common GitHub sign-in and authenticated API client. Sign in on the dashboard; the existing session is shared across libraries in the same tab.
- `shared/lists.js`: shared editable-list controls and sequential, revision-checked GitHub saving for Wishlist and Admin.
- `shared/vocabulary.js`: shared Spanish and Hebrew study behavior; each language retains its own data and progress key.
- `wishlist/`: wishlist UI and category configuration. Live items remain in `alsetceo/library-data/wishlist.json`, saved through the existing Cloudflare Worker. Do not edit the empty category configuration to log items.
- `nutrition/`: meal templates, inventory, and daily food log. Update `nutrition/food-log.json` for food logging, and `nutrition/food-inventory.json` for household food inventory.
- Dashboard schedule and library links remain in the root `data.json`.

- `admin/`: monthly and yearly subscriptions and recurring purchases, with an autoship indicator. Entries are stored in `alsetceo/library-data/admin.json`.
- `finance/` and `routines/`: intentionally blank pending planning.

The old repositories are preserved during migration. Cats contains individual dental statuses and notes, saved in `alsetceo/library-data/cats.json`.
