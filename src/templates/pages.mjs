import { esc, fill, img, slugify } from './util.mjs';
import { blocks, card, catTags, crumbs, faq, meta, post, product, quick, score, sections, sidebar, table, tocSide } from './parts.mjs';

export function home(site, h, { articles, bySlug, ctx }, m) {
  const S = site.strings, lead = bySlug[h.lead], rest = articles.filter((a) => a !== lead);
  return `<h1 class="vh">${esc(h.h1)}</h1>
<section class="wrap"><div class="hero">${img(m, lead.hero.image, { alt: lead.hero.alt, priority: true, sizes: '(max-width:1240px) 100vw, 1180px', pos: lead.hero.pos })}
<div class="h-main"><p class="c-cat">${esc(lead.cat.name)}</p><h2><a href="${lead.path}">${esc(lead.h1)}</a></h2><p>${esc(lead.teaser)}</p><a class="ghost" href="${lead.path}">${esc(h.leadCta)}</a></div>
<ol class="h-list">${rest.slice(0, 4).map((a) => `<li><a href="${a.path}"><span class="c-cat">${esc(a.cat.name)}</span>${esc(a.h1)}</a></li>`).join('')}</ol></div></section>
<div class="wrap cols"><div class="main">${rest.slice(0, h.feed).map((a) => post(site, a, m)).join('\n')}<p class="load"><a href="/artikler/">${esc(S.allPosts)}</a></p></div>${sidebar(site, ctx, m)}</div>`;
}

export function article(site, a, { bySlug, ctx }, m) {
  const S = site.strings, guide = a.type === 'guide', items = [];
  let body = `<div class="intro">${blocks(site, a.intro, m)}</div>`;
  if (guide) {
    items.push({ id: 'valg', label: a.picksNav }, { id: 'vurderinger', label: a.reviewsNav }, { id: 'tabel', label: a.tableNav });
    body += `<section id="valg"><h2>${esc(a.picksTitle)}</h2>${quick(site, a, m)}</section>
<section id="vurderinger"><h2>${esc(a.reviewsTitle)}</h2>${a.products.map((p) => product(site, a, p, m)).join('\n')}</section>
<section id="tabel"><h2>${esc(a.tableTitle)}</h2><p>${fill(site, a.tableIntro)}</p>${table([S.model, S.score, ...a.columns.map((c) => c.label)], a.products.map((p) => [`<a href="#${p.id}">${esc(p.name)}</a>`, score(site, p.score), ...a.columns.map((c) => esc(p.table[c.key]))]), a.tableTitle)}</section>`;
  }
  for (const s of a.sections) items.push({ id: slugify(s.nav || s.title), label: s.nav || s.title });
  body += sections(site, a.sections, m);
  if (a.faq) { items.push({ id: 'faq', label: S.faqNav }); body += faq(site, a.faqTitle, a.faq); }
  return `<div class="wrap">${crumbs(site, [{ label: a.cat.name, href: a.cat.path }, { label: a.breadcrumb, href: a.path }])}</div>
<article class="wrap cols post"><header>${catTags(site, a)}<h1>${esc(a.h1)}</h1><p class="dek">${esc(a.teaser)}</p>${meta(site, a)}${img(m, a.hero.image, { alt: a.hero.alt, priority: true, sizes: '(max-width:1040px) 100vw, 796px', pos: a.hero.pos, cls: 'p-hero' })}</header>
${tocSide(site, ctx, a, items, m)}
<div class="prose">${guide ? `<p class="disc">${esc(S.disclosure)} <a href="/saadan-vurderer-vi/">${esc(S.disclosureLink)}</a></p>` : ''}${body}</div></article>
${a.related?.length ? `<section class="wrap rel"><p class="s-h">${esc(S.related)}</p><div class="cards">${a.related.map((x) => card(site, bySlug[x], m)).join('')}</div></section>` : ''}`;
}

export const hub = (site, c, list, { ctx }, m) => `<div class="wrap">${crumbs(site, [{ label: c.name, href: c.path }])}</div><div class="wrap cols"><div class="main"><div class="page-h"><h1>${esc(c.h1)}</h1><p class="dek">${esc(c.intro)}</p></div>${list.map((a) => post(site, a, m)).join('\n')}</div>${sidebar(site, ctx, m)}</div>`;

export const info = (site, p, m) => `<div class="wrap">${crumbs(site, [{ label: p.breadcrumb, href: p.path }])}</div><div class="wrap solo"><div class="page-h"><h1>${esc(p.h1)}</h1>${p.lede ? `<p class="dek">${fill(site, p.lede)}</p>` : ''}</div><div class="prose">${blocks(site, p.intro || [], m)}${sections(site, p.sections || [], m)}</div></div>`;

export const searchPage = (site) => `<div class="wrap solo"><div class="page-h"><h1>${site.strings.searchTitle}</h1></div><form class="sf" action="/soeg/" role="search"><input name="q" type="search" aria-label="${site.strings.searchLabel}" placeholder="${site.strings.searchPh}"><button class="btn" type="submit">${site.strings.search}</button></form><ul class="hits full" aria-live="polite"></ul></div>`;
export const notFound = (site, list, m) => `<div class="wrap solo"><div class="page-h"><h1>${site.strings.nfTitle}</h1><p class="dek">${site.strings.nfText} <a href="/">${site.strings.nfHome}</a></p></div></div><section class="wrap rel"><div class="cards">${list.map((a) => card(site, a, m, { h: 'h2' })).join('')}</div></section>`;
