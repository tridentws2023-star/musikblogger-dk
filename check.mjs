// Validator for dist/ and Danish style lint for content/. Runs after build.mjs; an error stops the Cloudflare deploy.
import { readFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
const ROOT = path.dirname(new URL(import.meta.url).pathname), DIST = path.join(ROOT, 'dist');
const errors = [], warnings = [], err = (m) => errors.push(m), warn = (m) => warnings.push(m);
const exists = async (p) => !!(await stat(p).catch(() => null));
const json = async (p) => JSON.parse(await readFile(path.join(ROOT, p), 'utf8'));
async function walk(d) { const o = []; for (const e of await readdir(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? o.push(...(await walk(p))) : o.push(p); } return o; }
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const site = await json('content/site.json');
if (!site.indexable) warn('site.json: "indexable" is false, the whole site is noindex');

// ---------- 1. HTML ----------
const pages = {};
for (const f of (await walk(DIST)).filter((f) => f.endsWith('.html'))) { const r = '/' + path.relative(DIST, f); pages[r.replace(/index\.html$/, '')] = await readFile(f, 'utf8'); }
const ids = (h) => [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const sitemap = [...(await readFile(path.join(DIST, 'sitemap.xml'), 'utf8')).matchAll(/<loc>([^<]+)/g)].map((m) => m[1]);
const seen = { title: new Map(), desc: new Map(), h2: new Map() };
const uniq = (map, key, url, what) => { if (map.has(key) && map.get(key) !== url) err(`${what} "${key}" is used on both ${map.get(key)} and ${url}`); map.set(key, url); };
for (const [url, html] of Object.entries(pages)) {
  const is404 = url === '/404.html', noindex = /<meta name="robots" content="noindex/.test(html);
  if (url !== '/om-os/' && html.includes(site.photo.name)) err(`${url}: the author's name belongs on /om-os/ only`);
  if (/<h1[^>]*>[^<]*/.test(html) && (html.match(/<h1[^>]*>([^<]*)/)[1] || '').includes(site.photo.name)) err(`${url}: the author's name must not be the heading`);
  if (!html.includes('<html lang="da">')) err(`${url}: missing lang="da"`);
  const title = ((html.match(/<title>([^<]*)/) || [])[1] || '').replace(/&amp;/g, '&'), desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  if (title.length < 15 || title.length > 62) err(`${url}: title is ${title.length} characters (15–62): ${title}`);
  if (!noindex && (desc.length < 90 || desc.length > 160)) err(`${url}: description is ${desc.length} characters (90–160)`);
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) err(`${url}: must have exactly one <h1>`);
  const h1 = strip((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || ''), norm = (x) => x.toLowerCase().replace(/[^a-zæøå0-9]+/g, ' ').trim();
  if (norm(h1) === norm(title)) err(`${url}: H1 is identical to the SEO title`);
  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (!is404 && canon !== site.origin + url) err(`${url}: canonical is ${canon}`);
  if (!noindex) {
    uniq(seen.title, title, url, 'Title'); uniq(seen.desc, desc, url, 'Description');
    if (!sitemap.includes(site.origin + url)) err(`${url}: missing from sitemap.xml`);
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    for (const m of main.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)) if (!/<a /.test(m[1])) uniq(seen.h2, strip(m[1]), url, 'H2');
  }
  const all = ids(html), dup = all.filter((x, i) => all.indexOf(x) !== i);
  if (dup.length) err(`${url}: duplicate id ${[...new Set(dup)].join(', ')}`);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch (e) { err(`${url}: invalid JSON-LD (${e.message})`); }
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    const src = (tag.match(/\ssrc="([^"]+)"/) || [])[1];
    if (!/\salt="[^"]+"/.test(tag)) err(`${url}: image without alt text ${src}`);
    if (!/\swidth="\d+" height="\d+"/.test(tag)) err(`${url}: image without width/height ${src}`);
    if (/fetchpriority="high"/.test(tag) && /loading="lazy"/.test(tag)) err(`${url}: priority image is lazy ${src}`);
    for (const s of [src, ...((tag.match(/srcset="([^"]+)"/) || [])[1] || '').split(',').map((x) => x.trim().split(' ')[0])].filter(Boolean)) if (!(await exists(path.join(DIST, s)))) err(`${url}: missing image ${s}`);
  }
  for (const m of html.matchAll(/<(?:link|script)\b[^>]*(?:href|src)="(\/[^"]+)"/g)) if (!(await exists(path.join(DIST, m[1])))) { if (!pages[m[1]]) err(`${url}: missing asset ${m[1]}`); }
  for (const m of html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>/g)) {
    const [tag, raw] = m, href = raw.replace(/&amp;/g, '&');
    if (/^https?:/.test(href)) {
      const rel = (tag.match(/rel="([^"]+)"/) || [])[1] || '';
      if (/class="(btn|shop)/.test(tag) && rel !== 'nofollow sponsored noopener') err(`${url}: store button has rel="${rel}": ${href}`);
      if (/target="_blank"/.test(tag) && !/noopener/.test(rel)) err(`${url}: target=_blank without noopener: ${href}`);
      continue;
    }
    if (href.startsWith('mailto:')) { if (href !== 'mailto:' + site.email) err(`${url}: unknown e-mail ${href}`); continue; }
    const [p, frag] = href.split('#'), target = p === '' ? url : p;
    if (!pages[target]) { err(`${url}: broken internal link ${href}`); continue; }
    if (frag && !ids(pages[target]).includes(frag)) err(`${url}: missing anchor ${href}`);
  }
  const text = strip(html);
  for (const bad of ['{{', '{year}', '{company}', '{email}', '{name}', 'undefined', 'NaN', '[object Object]', 'lorem ipsum']) if (text.includes(bad)) err(`${url}: stray text "${bad}"`);
  if (/fonts\.(googleapis|gstatic)/.test(html)) err(`${url}: Google Fonts request`);
}
for (const f of ['404.html', 'robots.txt', 'favicon.ico', 'site.webmanifest', 'search-index.json', '_headers', 'og/default.jpg']) if (!(await exists(path.join(DIST, f)))) err(`dist/${f} is missing`);

// Only the public address may appear, and the author's photo must be the original file, byte for byte.
const ADDRESS = /[\w.+-]+@[\w-]+\.[a-z]{2,}/gi;
for (const f of (await walk(DIST)).filter((f) => /\.(html|js|json|css|xml|svg|webmanifest)$/.test(f))) for (const m of (await readFile(f, 'utf8')).match(ADDRESS) || []) if (m !== site.email) err(`${path.relative(DIST, f)}: unexpected e-mail address ${m}`);
const PHOTO = '38fb9b041901839e754c097ccf913f1e15901c3436bfebe8b30a996ea927bd08';
if (createHash('sha256').update(await readFile(path.join(DIST, site.photo.src))).digest('hex') !== PHOTO) err('the author photo has been changed, copy the original file back to static/om/');

// ---------- 2. Articles ----------
const arts = (await readdir(path.join(ROOT, 'content/articles'))).filter((f) => f.endsWith('.json')), pid = new Map();
for (const f of arts) {
  const a = await json('content/articles/' + f);
  for (const k of ['type', 'slug', 'category', 'breadcrumb', 'seoTitle', 'description', 'h1', 'teaser', 'excerpt', 'published', 'updated', 'hero', 'intro', 'sections']) if (a[k] === undefined) err(`${f}: missing "${k}"`);
  if (a.type === 'guide' && /\b20\d\d\b/.test(a.seoTitle)) err(`${f}: write {year} in seoTitle, not a fixed year`);
  let last = 11;
  for (const p of a.products || []) {
    if (pid.has(p.id)) err(`${f}: product id ${p.id} is also used in ${pid.get(p.id)}`); pid.set(p.id, f);
    if (p.scores?.length !== a.criteria.length || p.scores.some((s) => s < 1 || s > 10)) err(`${f}: ${p.id} needs ${a.criteria.length} scores from 1 to 10`);
    const avg = p.scores.reduce((x, y) => x + y, 0) / p.scores.length;
    if (avg > last + 0.001) err(`${f}: ${p.id} scores higher than the product above it`); last = avg;
    if (!p.stores?.length) err(`${f}: ${p.id} has no store`);
    for (const s of p.stores || []) { if (!site.stores[s.store]) err(`${f}: unknown store ${s.store}`); if (!/^https:\/\//.test(s.url)) err(`${f}: ${p.id} has a bad store link`); }
    for (const c of a.columns) if (p.table?.[c.key] === undefined) err(`${f}: ${p.id} is missing table value ${c.key}`);
    for (const t of [p.verdict, ...p.text, ...p.pros, ...p.cons]) if (/\d[\d.]*\s*(kr\b|kroner)/i.test(t)) err(`${f}: exact price in the text for ${p.id}, use "price"`);
  }
}

// ---------- 3. Deploy config ----------
const w = JSON.parse((await readFile(path.join(ROOT, 'wrangler.jsonc'), 'utf8')).replace(/^\s*\/\/.*$/gm, ''));
if (w.name !== 'musikblogger-dk') err('wrangler.jsonc: name must be musikblogger-dk (the Worker name in Cloudflare)');
if (w.assets?.directory !== './dist' || w.assets?.not_found_handling !== '404-page') err('wrangler.jsonc: check assets.directory and not_found_handling');
const rules = {}; let cur;
for (const l of (await readFile(path.join(DIST, '_headers'), 'utf8')).split('\n')) { if (!l.trim()) continue; if (!/^\s/.test(l)) rules[(cur = l.trim())] = []; else rules[cur].push(l.trim().split(':')[0].toLowerCase()); }
for (const [r, n] of Object.entries(rules)) if (r !== '/*') for (const x of n) if ((rules['/*'] || []).includes(x)) err(`_headers: ${x} is set in both /* and ${r} (gives HTTP 500)`);
if (await exists(path.join(DIST, '_redirects'))) { const red = await readFile(path.join(DIST, '_redirects'), 'utf8'); if (/\shttps?:\/\//.test(red)) err('_redirects: absolute targets are rejected'); if (/\s410\b/.test(red)) err('_redirects: status 410 is not allowed'); }

// ---------- 4. Danish style ----------
const SKIP = new Set(['url', 'href', 'path', 'image', 'id', 'slug', 'category', 'key', 'lang', 'locale', 'origin', 'domain', 'store', 'email', 'dot', 'pos', 'square', 'group', 'keywords', 'type', 'dots', 'region', 'map', 'src', 'linkedin', 'schema', 'checked', 'published', 'updated']);
const BANNED = ['spiller en vigtig rolle', 'spiller en afgørende rolle', 'det er vigtigt at bemærke', 'det er værd at bemærke', 'vidnesbyrd om', 'afslutningsvis', 'alt i alt', 'sammenfattende', 'i en verden', 'uanset om du er', 'banebrydende', 'revolutionerende', 'nøje udvalgt', 'dyk ned i', 'lad os dykke', 'uundværlig'];
const walkText = (o, where, out) => { if (typeof o === 'string') out.push([where, o]); else if (Array.isArray(o)) o.forEach((v, i) => walkText(v, `${where}[${i}]`, out)); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!SKIP.has(k)) walkText(v, `${where}.${k}`, out); return out; };
for (const f of ['site.json', 'categories.json', ...(await readdir(path.join(ROOT, 'content/pages'))).map((x) => 'pages/' + x), ...arts.map((x) => 'articles/' + x)]) for (const [where, raw] of walkText(await json('content/' + f), f, [])) {
  const s = raw.replace(/<[^>]+>/g, ''), low = s.toLowerCase();
  if (s.includes('—')) err(`style: em dash in ${where}, use –`);
  if (/\s-\s/.test(s)) err(`style: hyphen used as dash in ${where}`);
  if (/\bjeg\b/i.test(s) && !/\.faq\[|\.q$/.test(where)) err(`style: "jeg" in ${where}`);
  if (/:(?!\/\/)/.test(s)) err(`style: colon in ${where}: ${s.slice(0, 70)}`);
  for (const b of BANNED) if (low.includes(b)) err(`style: cliché "${b}" in ${where}`);
  if (/\b[\wæøå-]+, [\wæøå-]+ (og|eller) [\wæøå-]+\b/i.test(s) && f.startsWith('articles/')) warn(`style: three-part list in ${where}: ${s.slice(0, 80)}`);
  for (const q of s.split(/(?<=[.!?])\s+/)) { const n = q.split(/\s+/).length; if (n > 32) err(`style: ${n}-word sentence in ${where}: ${q.slice(0, 70)}…`); }
}
for (const x of warnings) console.log('  warn   ' + x);
for (const x of errors) console.log('  ERROR  ' + x);
console.log(`${Object.keys(pages).length} pages checked, ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
