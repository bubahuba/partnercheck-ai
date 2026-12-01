# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv@1.7.1 create --template minimal --types ts --add sveltekit-adapter="adapter:node" --install npm .
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

Deploy **the contents of** `build/` into the server directory behind **`https://partnercheck.huba.sk/ai/`** — so you have `/ai/index.html`, `/ai/_app/...`, not `/ai/build/index.html`.

**Apache (site root):** merge rules from [`deploy/htaccess-root-combined.example`](deploy/htaccess-root-combined.example). Use `RedirectMatch ^/ai$` and `RewriteCond %{REQUEST_URI} ^/ai$` — plain `RewriteRule ^ai$` often never runs when `/ai` is a directory (403).

Check who serves the site: `curl -sI https://partnercheck.huba.sk/ai | grep -i server`

- **`server: nginx`** — `.htaccess` is **not used**. Add only in nginx:
- **`server: Apache`** — use the htaccess example above.

[`deploy/nginx-partnercheck-ai.conf`](deploy/nginx-partnercheck-ai.conf), especially:

- `location = /ai { return 301 /ai/; }` — without this, **`https://partnercheck.huba.sk/ai`** (no trailing slash) returns **403 Forbidden** while **`/ai/`** works.

Verify upload layout: `bash scripts/verify-deploy-structure.sh build`

Local production smoke test:

```sh
npm run build
npm run preview
# open http://127.0.0.1:4173/ai
```

During development with base path `/ai`:

```sh
npm run dev
# open http://127.0.0.1:5173/ai
```
