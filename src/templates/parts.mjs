import { esc, fill, fmtDate, img, num, slugify } from './util.mjs';

export const ICON = {
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19"/></svg>',
  chev: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5"/></svg>'
};
export const logo = (site) => `<a class="logo" href="/" aria-label="${esc(site.name)}, ${esc(site.strings.home.toLowerCase())}"><span class="lg-n">${esc(site.name)}<i>.dk</i></span><span class="lg-t">${esc(site.tagline)}</span></a>`;

// Red tags that hang from a red line. The same shape carries categories and awards.
export const tags = (list) => `<p class="tags">${list.map((t) => (t.href ? `<a href="${t.href}">${esc(t.label)}</a>` : `<span>${esc(t.label)}</span>`)).join('')}</p>`;
export const catTags = (site, a) => tags([{ label: a.cat.name, href: a.cat.path }, ...(a.type === 'guide' ? [{ label: site.strings.guides, href: '/grejguides/' }] : [])]);
export const meta = (site, a) => `<p class="meta"><span>${site.strings.updated} <time datetime="${a.updated}">${fmtDate(a.updated)}</time></span><span>${a.minutes} ${site.strings.minRead}</span></p>`;

export const crumbs = (site, trail) => `<nav class="crumbs" aria-label="${site.strings.breadcrumb}"><ol>${[{ label: site.strings.home, href: '/' }, ...trail].map((t, i, all) => (i === all.length - 1 ? `<li aria-current="page">${esc(t.label)}</li>` : `<li><a href="${t.href}">${esc(t.label)}</a></li>`)).join('')}</ol></nav>`;
export const crumbLd = (site, trail) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ label: site.strings.home, href: '/' }, ...trail].map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.label, item: site.origin + t.href })) });

// Numbers stay on the same line as their unit
export const keep = (c) => String(c).replace(/(\d) (?=(?:g|kg|m|cm|mm|W|dB|kbit\/s|kHz|kr)(?![\wæøå]))/g, '$1&nbsp;').replace(/−(\d)/g, '−\u2060$1');
export const table = (head, rows, caption) => `<div class="scroll" tabindex="0" role="region" aria-label="${esc(caption)}"><table><thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${keep(c)}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;

export const buy = (site, p, { all = false } = {}) => {
  const list = all ? p.stores : p.stores.slice(0, 1), S = site.strings;
  return `<div class="buy">${list.map((s, i) => { const shop = site.stores[s.store].name; return `<a class="shop" href="${esc(s.url)}" target="_blank" rel="nofollow sponsored noopener" aria-label="${esc(`${S.toStore}, ${shop}, ${p.name}${s.note ? ` ${s.note}` : ''}. ${S.adBadge}`)}"><span class="btn${i ? ' btn-2' : ''}">${esc(S.toStore)}</span><small>${esc(shop + (all && s.note ? `, ${s.note}` : ''))} <em>${S.adBadge}</em></small></a>`; }).join('')}</div>`;
};

const pm = (h, S, pros, cons) => `<div class="pm"><div><${h}>${esc(S.pros)}</${h}><ul class="plus">${pros.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><${h}>${esc(S.cons)}</${h}><ul class="minus">${cons.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>`;

export const blocks = (site, list, m) => list.map((b) => {
  if (typeof b === 'string') return `<p>${fill(site, b)}</p>`;
  if (b.h3) return `<h3>${esc(b.h3)}</h3>`;
  if (b.ul) return `<ul>${b.ul.map((x) => `<li>${fill(site, x)}</li>`).join('')}</ul>`;
  if (b.ol) return `<ol class="steps-ol">${b.ol.map((x) => `<li>${fill(site, x)}</li>`).join('')}</ol>`;
  if (b.note) return `<aside class="note"><p>${fill(site, b.note)}</p></aside>`;
  if (b.table) return table(b.table.head, b.table.rows, b.table.caption);
  if (b.album) { const a = b.album; return `<article class="album"><p class="yr">${a.year}</p><div><h3>${esc(a.title)}</h3><p class="by">${esc(a.artist)}</p>${a.text.map((t) => `<p>${fill(site, t)}</p>`).join('')}<p class="start"><b>${esc(site.strings.startWith)}</b> ${esc(a.track)}</p></div></article>`; }
  if (b.gear) { const g = b.gear; return `<aside class="gear">${img(m, 'p-' + g.id, { alt: g.name, sizes: '120px', max: 480 })}<div><h3>${esc(g.name)}</h3><p>${esc(g.text)}</p><p class="price">${esc(g.price)} <span>${site.strings.checked} ${fmtDate(g.checked)}</span></p></div>${buy(site, g)}</aside>`; }
  if (b.fig) return `<figure class="fig">${img(m, b.fig.image, { alt: b.fig.alt, sizes: '(max-width:1040px) 92vw, 796px' })}<figcaption>${fill(site, b.fig.caption)}</figcaption></figure>`;
  if (b.mailbox) return `<p class="mailbox">${fill(site, '{email}')}</p>`;
  if (b.photo) { const p = site.photo; return `<figure class="portrait"><img src="${p.src}" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}"><figcaption><b>${esc(p.name)}</b>${b.photo.map((t) => `<p>${fill(site, t)}</p>`).join('')}<a href="${esc(p.linkedin)}" target="_blank" rel="noopener">LinkedIn</a></figcaption></figure>`; }
  throw new Error('Unknown block: ' + JSON.stringify(b).slice(0, 80));
}).join('\n');
export const sections = (site, list, m) => list.map((s) => `<section id="${slugify(s.nav || s.title)}"><h2>${esc(s.title)}</h2>${blocks(site, s.blocks, m)}</section>`).join('\n');

// A score as ten steps on a sequencer
export const steps = (v) => `<i class="steps" style="--v:${v}"></i>`;
export const score = (site, v) => `<span class="sc" aria-label="${num(v)} ${site.strings.outOf}">${num(v)}</span>`;

export const quick = (site, a, m) => `<ol class="quick">${a.products.filter((p) => p.pick !== false).map((p) => `<li>${img(m, 'p-' + p.id, { alt: p.name, sizes: '120px', max: 480 })}<div><p class="award">${esc(p.award)}</p><h3><a href="#${p.id}">${esc(p.name)}</a></h3><p>${esc(p.verdict)}</p></div>${score(site, p.score)}${buy(site, p)}</li>`).join('')}</ol>`;

export const product = (site, a, p, m) => { const S = site.strings; return `<article class="product" id="${p.id}">
${tags([{ label: p.award }])}
<h3>${esc(p.name)}</h3><p class="verdict">${esc(p.verdict)}</p>
<div class="p-top"><div class="p-img">${img(m, 'p-' + p.id, { alt: p.alt || p.name, sizes: '(max-width:700px) 86vw, 340px', max: 900 })}</div>
<div class="p-rate"><p class="total">${score(site, p.score)}<span>${S.total}<small>${S.outOf}</small></span></p>
<dl>${a.criteria.map((c, k) => `<div><dt>${esc(c)}</dt><dd>${steps(p.scores[k])}<b>${p.scores[k]}</b></dd></div>`).join('')}</dl>
${buy(site, p, { all: true })}<p class="price">${esc(p.price)} <span>${S.checked} ${fmtDate(a.checked)}</span></p></div></div>
${pm('h4', S, p.pros, p.cons)}
<div class="p-text">${p.text.map((t) => `<p>${fill(site, t)}</p>`).join('')}</div>
<details class="specs"><summary>${S.specs}${ICON.chev}</summary><dl>${p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${keep(esc(v))}</dd></div>`).join('')}</dl></details></article>`; };

export const faq = (site, title, list) => `<section id="faq"><h2>${esc(title)}</h2>${list.map((f) => `<details class="q"><summary><h3>${esc(f.q)}</h3>${ICON.chev}</summary><p>${fill(site, f.a)}</p></details>`).join('')}</section>`;

// Small card: photo, category and title
export const card = (site, a, m, { h = 'h3' } = {}) => `<article class="card"><a class="c-img" href="${a.path}" tabindex="-1" aria-hidden="true">${img(m, a.hero.image, { alt: a.hero.alt, sizes: '(max-width:700px) 92vw, 370px', max: 800, pos: a.hero.pos })}</a><p class="c-cat">${esc(a.cat.name)}</p><${h}><a href="${a.path}">${esc(a.h1)}</a></${h}></article>`;

// Full post in the feed, as in the reference: tags on a line, title, dek, picture, a taste of the text
export const post = (site, a, m, { h = 'h2', priority = false } = {}) => `<article class="feed">${catTags(site, a)}<${h}><a href="${a.path}">${esc(a.h1)}</a></${h}><p class="dek">${esc(a.teaser)}</p>${meta(site, a)}<a class="f-img" href="${a.path}" tabindex="-1" aria-hidden="true">${img(m, a.hero.image, { alt: a.hero.alt, sizes: '(max-width:1000px) 92vw, 740px', max: 1700, pos: a.hero.pos, priority })}</a><p class="ex">${fill(site, a.excerpt)}</p><a class="more" href="${a.path}" aria-label="${esc(`${site.strings.readMore}, ${a.h1}`)}">${site.strings.readMore}</a></article>`;

const sideGear = (site, ctx, m) => { const S = site.strings, g = ctx.guides[0]; return g ? `<section class="gears"><p class="s-h">${esc(S.sideGear)}</p><ol class="s-gear">${g.products.slice(0, 4).map((p) => `<li>${img(m, 'p-' + p.id, { alt: p.name, sizes: '52px', max: 240 })}<span><a href="${g.path}#${p.id}">${esc(p.name)}</a><small>${esc(p.award)}</small></span>${score(site, p.score)}</li>`).join('')}</ol><a class="s-all" href="${g.path}">${esc(S.sideGearAll)}</a></section>` : ''; };
export const sidebar = (site, ctx, m) => { const S = site.strings; return `<aside class="side">${sideGear(site, ctx, m)}
<section><p class="s-h">${esc(S.topics)}</p><ul class="s-cats">${ctx.nav.map((c) => `<li><a href="${c.path}">${esc(c.name)}</a><span>${c.list.length}</span></li>`).join('')}</ul></section>
<section><p class="s-h">${esc(S.write)}</p><p>${esc(S.writeText)}</p><p><a class="mail" href="mailto:${site.email}">${site.email}</a></p></section></aside>`; };
// Beside an article: the table of contents, and the top products unless this is the guide itself
export const tocSide = (site, ctx, a, items, m) => `<aside class="side"><nav class="toc" aria-label="${site.strings.toc}"><details open><summary>${site.strings.toc}${ICON.chev}</summary><ol>${items.map((i) => `<li><a href="#${i.id}">${esc(i.label)}</a></li>`).join('')}</ol></details></nav>${a.type === 'guide' ? '' : sideGear(site, ctx, m)}</aside>`;
