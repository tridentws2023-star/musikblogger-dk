export const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const strip = (s = '') => String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const now = new Date();
export const calYear = now.getUTCFullYear();
export const seoYear = now.getUTCMonth() === 11 ? calYear + 1 : calYear; // titles switch to next year in December
export const mail = (site) => `<a class="mail" href="mailto:${site.email}">${site.email}</a>`;
export const fill = (site, s = '') => String(s)
  .replace(/\{year\}/g, seoYear).replace(/\{calYear\}/g, calYear)
  .replace(/\{email\}/g, () => mail(site)).replace(/\{company\}/g, site.company).replace(/\{name\}/g, site.name);
const long = new Intl.DateTimeFormat('da-DK', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
export const fmtDate = (iso) => long.format(new Date(`${iso}T00:00:00Z`));
export const num = (n) => n.toFixed(1).replace('.', ',');
export const slugify = (s) => String(s).toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function img(manifest, name, { alt = '', sizes = '100vw', cls = '', priority = false, max = 9999, pos = '' } = {}) {
  const m = manifest[name];
  if (!m) throw new Error(`Image not found in images/: ${name}`);
  let v = m.variants.filter((x) => x.w <= max);
  if (!v.length) v = [m.variants[0]];
  const big = v.at(-1);
  return `<img src="${big.src}" srcset="${v.map((x) => `${x.src} ${x.w}w`).join(', ')}" sizes="${sizes}" width="${big.w}" height="${Math.round((m.h * big.w) / m.w)}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''}${pos ? ` style="object-position:${pos}"` : ''} ${priority ? 'fetchpriority="high"' : 'loading="lazy" decoding="async"'}>`;
}
