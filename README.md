# srsmatka

Free points number game. Points have no cash value: there is no deposit, withdrawal, transfer or manual credit.

- `public/` game (`/`) and admin panel (`/admin/`). Six invented markets, seven game types, all in English
- `functions/api/[[path]].js` API (Cloudflare Pages Functions)
- `schema.sql` D1 database

Cloudflare Pages: output directory `public`, D1 binding `DB`, secret `ADMIN_KEY`.

Local: `npx wrangler d1 execute DB --local --file schema.sql` needs a wrangler config; or run
`npx wrangler pages dev public --d1 DB=local --binding ADMIN_KEY=test` and load the schema into the local database.
