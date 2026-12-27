const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Dialogs (menu, search)
for (const d of $$('dialog')) {
  $('[data-close]', d).addEventListener('click', () => d.close());
  if (!('closedBy' in HTMLDialogElement.prototype)) d.addEventListener('click', (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) d.close();
  });
}
for (const b of $$('[data-open]')) b.addEventListener('click', () => { const d = document.getElementById(b.dataset.open); d.showModal(); $('input', d)?.focus(); });

// Search over the static index
const BASE = document.documentElement.dataset.base || ''; // only set in offline previews
let index;
const load = () => (index ??= fetch(BASE + '/search-index.json').then((r) => r.json()).catch(() => []));
async function find(q, ul) {
  const words = q.toLowerCase().trim().split(/\s+/).filter((w) => w.length > 1);
  ul.replaceChildren();
  if (!words.length) return;
  const hits = (await load()).map((x) => ({ x, n: words.reduce((n, w) => n + (x.t.toLowerCase().includes(w) ? 3 : 0) + (x.k.toLowerCase().includes(w) ? 1 : 0), 0), all: words.every((w) => (x.t + ' ' + x.k).toLowerCase().includes(w)) })).filter((h) => h.all).sort((a, b) => b.n - a.n).slice(0, 8);
  ul.replaceChildren(...(hits.length ? hits.map(({ x }) => { const li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('span'); a.href = BASE + x.u; a.textContent = x.t; s.textContent = x.c; li.append(a, s); return li; }) : [Object.assign(document.createElement('li'), { textContent: `Vi fandt ikke noget om “${q}”. Prøv et kortere ord.` })]));
}
for (const f of $$('form[role=search]')) {
  const i = $('input', f), ul = f.closest('dialog') ? $('.hits', f.closest('dialog')) : $('.hits.full');
  i.addEventListener('input', () => find(i.value, ul));
  f.addEventListener('submit', (e) => { e.preventDefault(); find(i.value, ul); });
  if (!f.closest('dialog')) { const q = new URLSearchParams(location.search).get('q'); if (q) { i.value = q; find(q, ul); } }
}

// Table of contents: folded on small screens, marks the section being read
const toc = $('.toc details');
if (toc) {
  const small = matchMedia('(max-width:1040px)'), fold = () => { toc.open = !small.matches; };
  fold(); small.addEventListener('change', fold);
  const links = $$('a', toc);
  const mark = (id) => { for (const l of links) l.hash === '#' + id ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); };
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) mark(e.target.id); }, { rootMargin: '-15% 0px -75% 0px' });
  for (const l of links) { const t = document.getElementById(l.hash.slice(1)); if (t) io.observe(t); l.addEventListener('click', () => { if (small.matches) toc.open = false; }); }
}
