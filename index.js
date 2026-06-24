#!/usr/bin/env node
import { downloadTemplate } from 'giget'
import prompts from 'prompts'
import crypto from 'node:crypto'
import { existsSync } from 'node:fs'
import { readFile, writeFile, rm } from 'node:fs/promises'
import { join, basename } from 'node:path'

// Where the template lives. giget pulls the default branch tarball (no git history).
const TEMPLATE = 'github:tralk331/nextjs-payload-starter'

// ── Derive name variants from a human-readable project name ──────────────
//   "My Cool Project"  ->  slug: my-cool-project, db: my-cool-project-db
function deriveNames(name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return { display: name, slug, db: `${slug}-db` }
}

// Replace a literal substring in a file, but only if it's present.
async function replaceInFile(file, replacements) {
  if (!existsSync(file)) return
  let text = await readFile(file, 'utf8')
  let changed = false
  for (const [from, to] of replacements) {
    if (text.includes(from)) {
      text = text.replaceAll(from, to)
      changed = true
    }
  }
  if (changed) await writeFile(file, text)
}

async function main() {
  console.log('\n  create-hanaweb-app\n')

  // 1. Project name: from argv or interactive prompt.
  let name = process.argv.slice(2).join(' ').trim()
  if (!name) {
    const res = await prompts(
      {
        type: 'text',
        name: 'name',
        message: 'What is your project named?',
        initial: 'My Hanaweb App',
        validate: (v) => (v.trim().length > 0 ? true : 'Please enter a name'),
      },
      { onCancel: () => process.exit(1) },
    )
    name = (res.name || '').trim()
  }
  if (!name) process.exit(1)

  const { display, slug, db } = deriveNames(name)
  const dir = join(process.cwd(), slug)

  if (existsSync(dir)) {
    console.error(`\n  ✖ Directory "${slug}" already exists. Aborting.\n`)
    process.exit(1)
  }

  console.log(`  ┌─────────────────────────────────────`)
  console.log(`  │ Name      : ${display}`)
  console.log(`  │ Slug      : ${slug}`)
  console.log(`  │ DB name   : ${db}`)
  console.log(`  │ Directory : ${dir}`)
  console.log(`  └─────────────────────────────────────\n`)

  // 2. Download the template into ./<slug>.
  console.log('  Downloading template…')
  try {
    await downloadTemplate(TEMPLATE, { dir, force: false })
  } catch (err) {
    console.error(`\n  ✖ Failed to download template: ${err.message}\n`)
    process.exit(1)
  }

  // 3. Strip scaffolder-only files from the generated project.
  await rm(join(dir, 'create-hanaweb-app'), { recursive: true, force: true })
  await rm(join(dir, 'setup.sh'), { force: true })

  // 4. Rewrite project metadata based on the name.
  console.log('  Personalizing files…')

  // package.json — name + version
  const pkgPath = join(dir, 'package.json')
  if (existsSync(pkgPath)) {
    const pkg = JSON.parse(await readFile(pkgPath, 'utf8'))
    pkg.name = slug
    pkg.version = '0.1.0'
    pkg.description = `${display} — Payload CMS + Next.js`
    await writeFile(pkgPath, JSON.stringify(pkg, null, 2) + '\n')
  }

  // Database name in docker-compose + env example
  await replaceInFile(join(dir, 'docker-compose.yml'), [['starter-db', db]])
  await replaceInFile(join(dir, '.env.example'), [['starter-db', db]])

  // Frontend metadata
  await replaceInFile(join(dir, 'src/app/(frontend)/[locale]/layout.tsx'), [
    [`title: 'Starter Template'`, `title: '${display}'`],
    [
      `description: 'Payload CMS + Next.js starter template.'`,
      `description: '${display} — powered by Payload CMS + Next.js.'`,
    ],
  ])

  // Docs headings
  await replaceInFile(join(dir, 'README.md'), [['# Payload + Next.js Starter', `# ${display}`]])
  await replaceInFile(join(dir, 'CLAUDE.md'), [['# Payload + Next.js Starter', `# ${display}`]])

  // 5. Generate a real .env from .env.example with a fresh secret.
  const envExample = join(dir, '.env.example')
  if (existsSync(envExample)) {
    let env = await readFile(envExample, 'utf8')
    env = env.replace(
      /PAYLOAD_SECRET=.*/,
      `PAYLOAD_SECRET=${crypto.randomBytes(32).toString('hex')}`,
    )
    await writeFile(join(dir, '.env'), env)
  }

  // 6. Done.
  console.log(`\n  ✔ Created ${display} at ./${slug}\n`)
  console.log('  Next steps:\n')
  console.log(`    cd ${slug}`)
  console.log('    docker compose up -d   # start Postgres')
  console.log('    npm install')
  console.log('    npm run dev\n')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
