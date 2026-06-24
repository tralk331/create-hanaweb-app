# create-hanaweb-app

Scaffold a new [Payload CMS](https://payloadcms.com) + [Next.js](https://nextjs.org) app
from the hanaweb starter template.

## Usage

```bash
npx create-hanaweb-app
# or pass the name directly:
npx create-hanaweb-app "My Cool Project"
```

You'll be asked for a project name. The CLI then:

1. Downloads the [starter template](https://github.com/tralk331/nextjs-payload-starter)
   into a new folder (the slugified name, e.g. `my-cool-project/`).
2. Personalizes it based on the name:
   - `package.json` → `name`, `version`, `description`
   - `docker-compose.yml` + `.env.example` → database name (`<slug>-db`)
   - frontend `layout.tsx` → `<title>` / metadata description
   - `README.md` / `CLAUDE.md` → heading
3. Generates a `.env` with a fresh random `PAYLOAD_SECRET`.
4. Removes scaffolder-only files (`setup.sh`, this `create-hanaweb-app/` folder).

Then:

```bash
cd my-cool-project
docker compose up -d   # start Postgres
npm install
npm run dev
```

## Publishing

From this folder:

```bash
npm install      # to test locally
npm publish --access public
```

Because the package is named `create-hanaweb-app`, both `npx create-hanaweb-app`
and `npm create hanaweb-app` resolve to it automatically.

## Local testing without publishing

```bash
cd create-hanaweb-app
npm install
node index.js "Test Project"
```
