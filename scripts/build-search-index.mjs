// Builds src/assets/search-index.json for the Ctrl+K palette from the real page templates and API data,
// so the index can't drift from the docs. Runs before `npm start` and `npm run build`.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const app = join(root, 'src/app');
const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

// keep in step with slugify() in src/app/services/outline.service.ts
const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'section';

const decode = (s) =>
  s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");
const clean = (s) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

const entries = [];

// ── pages, from the sidebar menu ────────────────────────────────────────────
const menu = read(join(app, 'components/models/menuItems.ts'));
const pages = [...menu.matchAll(/label:\s*'([^']+)',\s*route:\s*'([^']+)'/g)].map((m) => ({ label: m[1], route: m[2] }));
for (const page of pages) {
  entries.push({ title: page.label, subtitle: 'Page', kind: 'Page', route: page.route });
}

// ── route -> template / component files ─────────────────────────────────────
const routesSource = read(join(app, 'app.routes.ts'));
const routeFiles = [...routesSource.matchAll(/path:\s*'([^']*)',\s*(?:pathMatch:[^\n]*\n\s*)?(?:\/\/[^\n]*\n\s*)?loadComponent:\s*\(\)\s*=>\s*import\(\s*'([^']+)'/g)]
  .map((m) => ({ route: m[1] === '' ? '/' : '/' + m[1], file: resolve(app, m[2]) + '.ts' }))
  .filter((r) => r.route !== '/' || true);

const pageTitle = (route) => pages.find((p) => p.route === route)?.label ?? route;

// ── sections: static h2/h3 headings of every page template ──────────────────
for (const { route, file } of routeFiles) {
  const htmlFile = file.replace(/\.ts$/, '.html');
  if (!existsSync(htmlFile) || route === '/**') continue;
  const used = new Set();
  for (const m of read(htmlFile).matchAll(/<h([23])\b[^>]*>([\s\S]*?)<\/h\1>/g)) {
    const text = clean(m[2]);
    if (!text || text.includes('{{')) continue;
    let id = slugify(text);
    for (let n = 2; used.has(id); n++) id = `${slugify(text)}-${n}`;
    used.add(id);
    entries.push({ title: text, subtitle: `Section · ${pageTitle(route)}`, kind: 'Section', route, hash: id });
  }
}

// ── API reference: inputs, outputs and config properties from documentation.component.ts ──
const docs = read(join(app, 'features/main/documentation/documentation.component.ts'));
let current = '';
let last = null;
for (const m of docs.matchAll(/\b(name|property|event|description):\s*'((?:[^'\\]|\\.)*)'/g)) {
  const [, key, raw] = m;
  const value = raw.replace(/\\'/g, "'");
  if (key === 'name') {
    current = value;
    last = null;
  } else if (key === 'description') {
    if (last && !last.text) last.text = value;
  } else {
    last = { property: value, owner: current, text: '' };
    const isComponent = / Component$/.test(current);
    entries.push({
      title: value,
      subtitle: `${key === 'event' ? 'Output' : 'Input'} · ${current}`,
      kind: 'API',
      route: '/documentation',
      hash: isComponent ? slugify(current) : 'configuration-interfaces',
      _ref: last,
    });
  }
}

// ── config options shown on the demo pages ──────────────────────────────────
for (const { route, file } of routeFiles) {
  if (!route.startsWith('/components/') || !existsSync(file)) continue;
  const source = read(file);
  const start = source.indexOf('ConfigOption[]');
  if (start < 0) continue;
  let pending = null;
  for (const m of source.slice(start).matchAll(/\b(property|description):\s*(?:\n\s*)?(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g)) {
    const value = (m[2] ?? m[3]).replace(/\\'/g, "'");
    if (m[1] === 'property') {
      pending = { property: value, text: '' };
      entries.push({
        title: value,
        subtitle: `Config option · ${pageTitle(route)}`,
        kind: 'Option',
        route,
        hash: 'configuration-options',
        _ref: pending,
      });
    } else if (pending && !pending.text) {
      pending.text = value;
    }
  }
}

const out = entries.map(({ _ref, ...entry }) => {
  const text = _ref?.text ?? '';
  return text ? { ...entry, text } : entry;
});

const target = join(root, 'src/assets/search-index.json');
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, JSON.stringify(out, null, 0) + '\n');
console.log(`search index: ${out.length} entries (${pages.length} pages) -> src/assets/search-index.json`);
