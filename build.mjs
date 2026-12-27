// Static site build for musikblogger.dk → dist/
import { readFile, writeFile, mkdir, rm, readdir, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';
import { layout } from './src/templates/layout.mjs';
import { home, article, hub, info, searchPage, notFound } from './src/templates/pages.mjs';
import { crumbLd } from './src/templates/parts.mjs';
import { fill, strip, seoYear } from './src/templates/util.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname), DIST = path.join(ROOT, 'dist');
const json = async (p) => JSON.parse(await readFile(path.join(ROOT, p), 'utf8'));
const dir = async (p) => Promise.all((await readdir(path.join(ROOT, p))).filter((f) => f.endsWith('.json')).sort().map(async (f) => ({ file: `${p}/${f}`, ...(await json(`${p}/${f}`)) })));

async function images() {
  const out = path.join(DIST, 'img'), man = {};
  await mkdir(out, { recursive: true });
  const files = (await readdir(path.join(ROOT, 'images'))).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort();
  await Promise.all(files.map(async (file) => {
    const name = file.replace(/\.[^.]+$/, ''), src = path.join(ROOT, 'images', file), meta = await sharp(src).metadata();
    const widths = [...new Set([240, 480, 800, 1200].filter((w) => w < meta.width).concat(Math.min(meta.width, 1920)))].sort((a, b) => a - b);
    const variants = [];
    for (const w of widths) { const fn = `${name}-${w}.webp`; await sharp(src).rotate().resize({ width: w }).webp({ quality: 80 }).toFile(path.join(out, fn)); variants.push({ w, src: `/img/${fn}` }); }
    man[name] = { w: meta.width, h: meta.height, variants };
  }));
  return man;
}
async function hashed(name, buf, outDir = 'assets') {
  const ext = path.extname(name), fn = `${path.basename(name, ext)}.${createHash('sha256').update(buf).digest('hex').slice(0, 10)}${ext}`;
  await mkdir(path.join(DIST, outDir), { recursive: true });
  await writeFile(path.join(DIST, outDir, fn), buf);
  return `/${outDir}/${fn}`;
}
async function page(url, html) {
  const f = url.endsWith('.html') ? path.join(DIST, url) : path.join(DIST, url, 'index.html');
  await mkdir(path.dirname(f), { recursive: true });
  await writeFile(f, html);
}
async function og(name, slug) {
  const src = path.join(ROOT, 'images', (await readdir(path.join(ROOT, 'images'))).find((f) => f.replace(/\.[^.]+$/, '') === name));
  await mkdir(path.join(DIST, 'og'), { recursive: true });
  await sharp(src).resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82 }).toFile(path.join(DIST, 'og', `${slug}.jpg`));
  return `/og/${slug}.jpg`;
}
const words = (o) => (typeof o === 'string' ? strip(o).split(/\s+/).length : Array.isArray(o) ? o.reduce((n, x) => n + words(x), 0) : o && typeof o === 'object' ? Object.values(o).reduce((n, x) => n + words(x), 0) : 0);

async function main() {
  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });
  await cp(path.join(ROOT, 'static'), DIST, { recursive: true });
  const site = await json('content/site.json'), cats = await json('content/categories.json');
  const pages = Object.fromEntries((await dir('content/pages')).map((p) => [path.basename(p.file, '.json'), p]));
  const byCat = Object.fromEntries(cats.map((c) => [c.slug, { ...c, path: `/${c.slug}/`, list: [] }]));
  const arts = (await dir('content/articles')).filter((a) => !a.draft).map((a) => {
    const cat = byCat[a.category];
    if (!cat) throw new Error(`${a.file}: unknown category "${a.category}"`);
    for (const p of a.products || []) p.score = Math.round((p.scores.reduce((x, y) => x + y, 0) / p.scores.length) * 10) / 10;
    const r = { ...a, h1: fill(site, a.h1), cat, path: `/${a.slug}/` };
    r.words = words([a.intro, a.tableIntro, (a.products || []).map((p) => [p.text, p.verdict, p.pros, p.cons]), a.sections, a.faq]);
    r.minutes = Math.max(1, Math.round(r.words / 200));
    cat.list.push(r);
    return r;
  }).sort((x, y) => y.updated.localeCompare(x.updated) || x.slug.localeCompare(y.slug));
  for (const c of Object.values(byCat)) c.list.sort((x, y) => y.updated.localeCompare(x.updated));
  const live = Object.values(byCat).filter((c) => c.list.length);
  const bySlug = Object.fromEntries(arts.map((a) => [a.slug, a]));

  const m = await images();
  const css = await readFile(path.join(ROOT, 'src/styles/site.css'), 'utf8');
  const js = await readFile(path.join(ROOT, 'src/scripts/site.js'));
  const ctx = { nav: live, guides: arts.filter((a) => a.type === 'guide'), assets: { css: await hashed('site.css', css), js: await hashed('site.js', js) } };
  await writeFile(path.join(DIST, 'site.webmanifest'), JSON.stringify({ name: site.name, short_name: site.name, lang: 'da', start_url: '/', display: 'browser', background_color: '#ffffff', theme_color: '#2b2b2b', icons: [192, 512].map((n) => ({ src: `/brand/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));

  const org = { '@type': 'Organization', name: site.name, url: site.origin + '/', logo: { '@type': 'ImageObject', url: site.origin + '/brand/icon-512.png' } };
  const out = [];
  const h = pages.home;
  await og(h.og, 'default');
  out.push({ path: '/', title: h.seoTitle, description: h.description, body: home(site, h, { articles: arts, bySlug, ctx }, m), ld: [{ '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: site.origin + '/', inLanguage: 'da-DK', publisher: org }], lastmod: arts[0].updated });

  // A category page with a single article says nothing the article does not, so it stays out of the index until there are two
  const hubs = [{ ...pages.artikler, path: '/artikler/', list: arts }, { ...pages.grejguides, path: '/grejguides/', list: ctx.guides, noindex: ctx.guides.length < 2 }, ...live.map((c) => ({ ...c, noindex: c.list.length < 2 }))];
  for (const c of hubs) out.push({ path: c.path, title: c.seoTitle, description: c.description, noindex: c.noindex, body: hub(site, c, c.list, { ctx }, m), ld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: c.h1, url: site.origin + c.path, inLanguage: 'da-DK' }, crumbLd(site, [{ label: c.name, href: c.path }])], lastmod: c.list[0].updated });
  for (const a of arts) {
    const ogImg = await og(a.hero.image, a.slug);
    out.push({
      path: a.path, nav: a.cat.path, title: a.seoTitle, ogTitle: a.h1, description: a.description, ogType: 'article', og: ogImg, body: article(site, a, { bySlug, ctx }, m), lastmod: a.updated,
      ld: [
        { '@context': 'https://schema.org', '@type': 'Article', headline: a.h1, description: fill(site, a.description), inLanguage: 'da-DK', mainEntityOfPage: site.origin + a.path, datePublished: a.published, dateModified: a.updated, image: [site.origin + ogImg], author: { '@type': 'Organization', name: site.name, url: site.origin + '/om-os/' }, publisher: org },
        crumbLd(site, [{ label: a.cat.name, href: a.cat.path }, { label: a.breadcrumb, href: a.path }]),
        a.products && { '@context': 'https://schema.org', '@type': 'ItemList', name: a.h1, itemListElement: a.products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: `${site.origin}${a.path}#${p.id}` })) },
        a.faq && { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: a.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: strip(f.a) } })) }
      ]
    });
  }
  const infos = Object.entries(pages).filter(([k]) => !['home', 'artikler', 'grejguides'].includes(k)).map(([, p]) => p);
  for (const p of infos) out.push({ path: p.path, title: p.seoTitle, description: p.description, body: info(site, p, m), ld: [crumbLd(site, [{ label: p.breadcrumb, href: p.path }]), p.schema && { '@context': 'https://schema.org', '@type': p.schema, name: p.h1, url: site.origin + p.path, inLanguage: 'da-DK', mainEntity: { ...org, email: site.email, ...(p.schema === 'AboutPage' && { employee: { '@type': 'Person', name: site.photo.name, image: site.origin + site.photo.src, sameAs: [site.photo.linkedin] } }) } }], lastmod: p.updated });

  for (const p of out) await page(p.path, layout(site, p, ctx));
  await page('/soeg/', layout(site, { path: '/soeg/', title: `${site.strings.searchTitle} – ${site.name}`, description: site.strings.searchDesc, noindex: true, body: searchPage(site) }, ctx));
  await page('/404.html', layout(site, { path: '/404.html', title: `${site.strings.nfTitle} – ${site.name}`, description: site.strings.nfText, noindex: true, body: notFound(site, arts.slice(0, 3), m) }, ctx));

  await writeFile(path.join(DIST, 'search-index.json'), JSON.stringify([
    ...arts.map((a) => ({ t: a.h1, u: a.path, c: a.cat.name, k: [a.navLabel, a.breadcrumb, a.teaser, a.keywords, (a.products || []).map((p) => p.name).join(' ')].filter(Boolean).join(' ') })),
    ...live.map((c) => ({ t: c.h1, u: c.path, c: site.strings.topics, k: c.name })),
    ...infos.map((p) => ({ t: p.h1, u: p.path, c: site.name, k: p.breadcrumb }))
  ]));
  await writeFile(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${out.filter((p) => !p.noindex).map((p) => `<url><loc>${site.origin}${p.path}</loc><lastmod>${p.lastmod}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  await writeFile(path.join(DIST, 'robots.txt'), site.indexable ? `User-agent: *\nAllow: /\n\nSitemap: ${site.origin}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
  console.log(`Built ${out.length + 2} pages, ${Object.keys(m).length} images, title year ${seoYear}`);
  for (const a of arts) console.log(`  ${a.path} ${a.words} words`);
}
main().catch((e) => { console.error(e); process.exit(1); });
