# My Life

Personal dashboard and libraries, served by GitHub Pages from this repository.

- `shared/style.css`: shared design tokens, controls, and scoped layouts for each existing section.
- `shared/vocabulary.js`: shared Spanish and Hebrew study behavior; each language retains its own data and progress key.
- `wishlist/`: wishlist UI and category configuration. Live items remain in `alsetceo/library-data/wishlist.json`, saved through the existing Cloudflare Worker. Do not edit the empty category configuration to log items.
- `nutrition/`: meal templates, inventory, and daily food log. Update `nutrition/food-log.json` for food logging, and `nutrition/food-inventory.json` for household food inventory.
- Dashboard schedule and library links remain in the root `data.json`.

The old repositories are preserved during migration. Cats, routines, personal admin and finance have not yet been implemented in this repository.
