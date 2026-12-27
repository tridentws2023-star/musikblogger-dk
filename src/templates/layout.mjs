import { esc, fill, calYear, mail } from './util.mjs';
import { ICON, logo } from './parts.mjs';
const cur = (p, href) => (p.path === href || p.nav === href ? ' aria-current="page"' : '');
export function layout(site, p, ctx) {
  const S = site.strings, url = site.origin + p.path, title = fill(site, p.title), desc = fill(site, p.description);
  const og = site.origin + (p.og || '/og/default.jpg');
  const links = [...ctx.nav.map((c) => ({ href: c.path, label: c.name })), { href: '/artikler/', label: S.allPosts }];
  const top = site.footer.links.filter((l) => l.top);
  const li = (l) => `<li><a href="${l.href}"${cur(p, l.href)}>${esc(l.label)}</a></li>`;
  return `<!DOCTYPE html>
<html lang="${site.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${p.noindex || !site.indexable ? 'noindex,follow' : 'index,follow,max-image-preview:large'}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="${esc(site.name)}"><meta property="og:locale" content="${site.locale}"><meta property="og:type" content="${p.ogType || 'website'}"><meta property="og:title" content="${esc(p.ogTitle || title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#2b2b2b">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/brand/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/rubik.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/concert-one.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${ctx.assets.css}">
<script type="module" src="${ctx.assets.js}"></script>
${(p.ld || []).filter(Boolean).map((l) => `<script type="application/ld+json">${JSON.stringify(l).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">${S.skip}</a>
<header class="head">
<div class="bar"><div class="wrap"><ul>${top.map(li).join('')}<li class="hot"><a href="/grejguides/"${cur(p, '/grejguides/')}>${S.guides}</a></li></ul><button class="find" type="button" data-open="search">${ICON.search}<span>${S.search}</span></button></div></div>
<div class="wrap mast">${logo(site)}<button class="burger" type="button" data-open="menu" aria-label="${S.menu}">${ICON.menu}</button></div>
<nav class="nav" aria-label="${S.mainNav}"><div class="wrap"><ul>${links.map(li).join('')}</ul></div></nav>
</header>
<main id="main">
${p.body}
</main>
<footer class="foot"><div class="wrap">
<p class="f-n">${esc(site.name)} | ${esc(site.tagline)}</p>
<p class="f-l">${fill(site, site.footer.line)}</p>
<nav aria-label="${S.footNav}"><ul>${[{ href: '/grejguides/', label: S.guides }, ...links].map((l) => `<li><a href="${l.href}">${esc(l.label)}</a></li>`).join('')}</ul></nav>
<p class="f-ad">${esc(site.footer.ad)}</p>
<div class="f-b"><p>© ${calYear} ${esc(site.name)}.dk ${mail(site)}</p><ul>${site.footer.links.map((l) => `<li><a href="${l.href}">${esc(l.label)}</a></li>`).join('')}</ul></div>
</div></footer>
<dialog id="search" closedby="any" aria-label="${S.search}"><form action="/soeg/" role="search"><label for="q">${S.searchLabel}</label><div class="sf"><input id="q" name="q" type="search" autocomplete="off" placeholder="${S.searchPh}"><button class="btn" type="submit">${S.search}</button></div></form><ul class="hits" aria-live="polite"></ul><button class="x" type="button" data-close aria-label="${S.close}">${ICON.close}</button></dialog>
<dialog id="menu" closedby="any" aria-label="${S.menu}"><ul>${links.map(li).join('')}${li({ href: '/grejguides/', label: S.guides })}</ul><ul class="m-more">${site.footer.links.map(li).join('')}</ul><button class="x" type="button" data-close aria-label="${S.close}">${ICON.close}</button></dialog>
</body>
</html>
`;
}
