// Generates static, crawlable pages: city landing pages, one page per centre, one page per blog post.
// Run: npm run pages   (re-run after editing centre cards in index.html or POSTS in blog-single.html)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { readCentres } from './centres.mjs';

const SITE = 'https://mastermindabacusodisha.com';
const PHONE = '+91-95560-23002', WA = 'https://wa.me/919556023002?text=Hi%20Mastermind%20Abacus%2C%20I%20visited%20your%20website%20and%20would%20like%20to%20book%20a%20free%20demo%20class%20for%20my%20child.';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtTel = t => t.replace(/^\+91(\d{5})(\d{5})$/, '+91 $1 $2');
const ld = o => `<script type="application/ld+json">\n${JSON.stringify(o)}\n</script>`;
const write = (path, html) => { mkdirSync(path.replace(/\/[^/]+$/, ''), { recursive: true }); writeFileSync(path, html); };

// ---- shared chrome (nav, footer, popups, scripts) cut from blogs.html, with root-absolute URLs
const src = readFileSync('blogs.html', 'utf8');
const fix = h => h.replace(/index\.html#/g, '/#').replace(/href="index\.html"/g, 'href="/"')
  .replace(/href="blogs\.html"/g, 'href="/blogs"').replace(/href="gallery\.html"/g, 'href="/gallery"')
  .replace(/(src|href)="(images\/|styles\.min|main\.min)/g, '$1="/$2')
  .replace(/ style="color: var\(--saffron\);"/g, '');
const pre = fix(src.slice(src.indexOf('<body>'), src.indexOf('<main>')));
const post = fix(src.slice(src.indexOf('</main>') + 7));
const gtag = src.match(/<script async src="https:\/\/www\.googletagmanager[\s\S]*?<\/script>\s*<script>[\s\S]*?<\/script>/)[0];
const ORG = { '@type': 'EducationalOrganization', '@id': SITE + '/#org', name: 'Mastermind Abacus Odisha', url: SITE + '/', telephone: PHONE, email: 'mmaodisha2026@gmail.com' };

function page({ path, title, desc, image = SITE + '/images/brand/mastermind-abacus-odisha-logo.png', type = 'website', schema = [], crumbs, main, modified = TODAY }) {
  const url = SITE + path;
  schema = [...schema, { '@context': 'https://schema.org', '@type': type === 'article' ? 'Article' : 'WebPage', '@id': url + '#page', url, name: title, dateModified: modified, isPartOf: { '@id': SITE + '/#org' } }].filter(o => o['@type'] !== 'Article'); // blog posts already carry BlogPosting
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) };
  const html = `<!DOCTYPE html>
<html lang="en" class="no-js">

<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <base href="/">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <link rel="canonical" href="${url}">
  <link rel="icon" type="image/png" href="/images/brand/mastermind-abacus-odisha-logo.png">
  <link rel="apple-touch-icon" href="/images/brand/mastermind-abacus-odisha-logo.png">
  <meta name="theme-color" content="#F26A21">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="${image}">
  <meta property="og:type" content="${type}">
  <meta property="og:url" content="${url}">
  <meta property="og:updated_time" content="${modified}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${image}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap" rel="stylesheet">
  ${[bc, ...schema].map(ld).join('\n  ')}
  <link rel="stylesheet" href="/styles.min.css?v=2.2">
  ${gtag}
</head>

${pre}<main>
${main}
  </main>
${post}`;
  write(path.slice(1) + 'index.html', html);
}

const NOW = new Date(), TODAY = NOW.toISOString().slice(0, 10), MONTH_YEAR = NOW.toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const stamp = `<p class="updated" style="margin-top:32px;color:var(--muted-2);font-size:.9rem">Last updated: <time datetime="${TODAY}">${MONTH_YEAR}</time></p>`;
const H = (t, sub) => `<section class="hero px" style="padding-bottom: 24px; background: none; padding-block-start: clamp(40px, 8vh, 60px);">
      <div class="hero-top" style="text-align:left; max-width:900px; margin:0 auto;">
        <h1 class="text-display wflash" style="font-size:clamp(2rem,5vw,3.4rem);line-height:1.1">${t}</h1>
        <p class="hero-lead rise" data-d="1" style="text-align:left;margin:18px 0 0;color:var(--muted);font-size:1.1rem">${sub}</p>
        <p style="margin-top:22px;display:flex;gap:12px;flex-wrap:wrap"><a class="btn btn-dark" href="${WA}" target="_blank" rel="noopener">Book a free demo class</a><a class="btn btn-ghost" href="tel:+919556023002">Call +91 95560 23002</a></p>
      </div>
    </section>`;
const S = (inner) => `<section class="sec px sec-notop" style="padding-top:10px;padding-bottom:30px"><div style="max-width:900px;margin:0 auto;line-height:1.75;font-size:1.05rem">${inner}</div></section>`;
const h2 = t => `<h2 style="font-size:1.5rem;font-weight:700;margin:32px 0 14px;color:var(--navy)">${t}</h2>`;
const faqHtml = f => f.map(([q, a]) => `<h3 style="font-size:1.1rem;margin:20px 0 6px">${esc(q)}</h3><p>${esc(a)}</p>`).join('');
const faqLd = f => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: f.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
const PROGRAMMES = `<ul><li><b>Lingo Bingo (ages 5–6):</b> game-based number sense, twice a week, one hour each.</li><li><b>Foundation (ages 5–8):</b> two-hand bead coordination and two-digit addition and subtraction.</li><li><b>Mental calculation (ages 9–11):</b> three-digit sums done mentally, without the frame.</li><li><b>Abacus Mastery (ages 12–14):</b> timed multi-step calculation and competition preparation.</li></ul>`;
const BASE_FAQ = [
  ['What age should a child start abacus?', 'Children aged 5 to 14 can join. Younger children start with the game-based Lingo Bingo programme, and older children move straight into mental calculation.'],
  ['How many students are in a batch?', 'Batches are limited to 12 students so the teacher can watch every child’s progress.'],
  ['What happens in the free assessment?', 'The child answers a sheet of 27 typical maths questions against a timer. We check the answers and note the time to calculate their DPM (Digits Per Minute), then measure improvement after 3 months of regular classes.'],
  ['When will I see results?', 'Parents usually notice results after 3 months of regular attendance and sincere home practice. Each level takes about 3 months.'],
];
const KW_FAQ = [
  ['What are the abacus class fees?', 'We confirm the current fees when you book your free demo class. Call or WhatsApp +91 95560 23002, or ask at your nearest centre. The demo class and assessment are free.'],
  ['Do you offer a free abacus demo class?', 'Yes. Every child can attend a free demo class and assessment before joining. Book by WhatsApp or phone on +91 95560 23002.'],
  ['Are there abacus classes for beginners and for 10 year olds?', 'Yes. Children aged 5 to 14 can start as complete beginners. The free assessment finds each child’s starting level, so an older beginner is not placed with much younger children.'],
  ['What is the difference between abacus and Vedic maths?', 'Vedic maths teaches written shortcut methods for calculation. Abacus training uses a bead frame, and children then picture the beads in their mind to calculate mentally. Our curriculum is abacus-based mental arithmetic.'],
  ['Do you run mental maths classes for kids?', 'Yes. Mental maths is the goal of the abacus programme. Children work on the frame first, then from about ages 9–11 calculate three-digit sums mentally.'],
];
const centres = readCentres().map(c => ({ ...c, tel: c.tel || '+919556023002' })); // shortcut: Bhadrak has no own number yet, uses the main line
const byCity = c => centres.filter(x => x.city === c);
const cLink = c => `/centres/${c.slug}/`;
const cLd = c => ({
  '@context': 'https://schema.org', '@type': 'LocalBusiness', '@id': SITE + cLink(c) + '#centre', url: SITE + cLink(c),
  name: `Mastermind Abacus – ${c.name}, ${c.city}`, description: c.desc, telephone: c.tel, parentOrganization: { '@id': SITE + '/#org' },
  ...(c.img && { image: SITE + '/' + c.img.src }), hasMap: c.map,
  address: { '@type': 'PostalAddress', streetAddress: c.address, addressLocality: c.city, addressRegion: 'Odisha', addressCountry: 'IN' },
});

// ---- city pages
const CITIES = {
  Bhubaneswar: { slug: 'abacus-classes-bhubaneswar', t: 'Abacus Classes in Bhubaneswar for Kids 5–14 | Free Demo Class', d: 'Abacus and mental maths classes for kids 5–14 at 6 Bhubaneswar centres: Kalinga Nagar, Siripur, Sundarpada, VSS Nagar, Khandagiri, Chandrasekharpur. Free demo class.' },
  Cuttack: { slug: 'abacus-classes-cuttack', t: 'Abacus Classes in Cuttack for Kids 5–14 | Free Demo Class', d: 'Abacus and mental maths classes for kids 5–14 at 2 Cuttack centres: Chandi Chhak and Sector-6 CDA. Small batches of 12, certified levels, free demo class.' },
};
for (const [city, m] of Object.entries(CITIES)) {
  const list = byCity(city), path = `/${m.slug}/`, names = list.map(c => c.name).join(', ');
  const faq = [[`Where can I find abacus classes in ${city}?`, `Mastermind Abacus runs ${list.length} centres in ${city}: ${names}.`], [`Are there abacus classes near me in ${city}?`, `Yes. Pick the ${city} centre closest to your home from the list above, then call it or WhatsApp +91 95560 23002 to book a free demo class.`], [`Do you offer abacus coaching and mental maths classes in ${city}?`, `Yes. All ${list.length} ${city} centres teach the same certified abacus and mental maths curriculum for children aged 5 to 14.`], ...BASE_FAQ, ...KW_FAQ];
  page({
    path, title: m.t, desc: m.d, crumbs: [['Home', '/'], [`Abacus Classes in ${city}`, path]],
    schema: [faqLd(faq), { '@context': 'https://schema.org', '@type': 'ItemList', name: `Mastermind Abacus centres in ${city}`, itemListElement: list.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + cLink(c), name: c.name })) }],
    main: H(`Abacus Classes in ${city} for Children Aged 5–14`, `Mastermind Abacus has ${list.length} centres in ${city}. Every child learns in a batch of no more than 12, follows a certified level-by-level curriculum and starts with a free assessment.`) +
      S(`${h2(`Our centres in ${city}`)}<ul style="list-style:none;padding:0;display:grid;gap:16px">${list.map(c => `<li style="padding:18px;border:1px solid var(--line);border-radius:12px"><h3 style="margin:0 0 6px"><a href="${cLink(c)}">Abacus classes in ${esc(c.name)}, ${city}</a></h3><p style="margin:0 0 8px;color:var(--muted)">${esc(c.address)}</p><p style="margin:0"><a href="tel:${c.tel}">${fmtTel(c.tel)}</a> · <a href="${cLink(c)}">Centre details</a> · <a href="${c.map}" target="_blank" rel="noopener">Directions</a></p></li>`).join('')}</ul>` +
        `${h2('What your child learns')}${PROGRAMMES}${h2('Frequently asked questions')}${faqHtml(faq)}` +
        `${stamp}<p style="margin-top:28px">Also see our ${Object.entries(CITIES).filter(([c]) => c !== city).map(([c, x]) => `<a href="/${x.slug}/">abacus classes in ${c}</a>`).join(', ')}, or read our <a href="/blogs">parent guides</a>.</p>`),
  });
}

// ---- centre pages
for (const c of centres) {
  const path = cLink(c), city = CITIES[c.city], near = byCity(c.city).filter(x => x !== c);
  const faq = [[`Where is the Mastermind Abacus ${c.name} centre?`, `${c.address}${c.address.toLowerCase().includes(c.name.toLowerCase()) ? '' : ', ' + c.name}, ${c.city}, Odisha.`], ['How do I book a free demo class?', `Call ${fmtTel(c.tel)} or WhatsApp +91 95560 23002 and we will arrange a free demo and assessment for your child.`], [`Are there abacus classes for beginners near ${c.name}?`, `Yes. Children aged 5 to 14 can join the ${c.name} centre as complete beginners. Book a free demo class and assessment to find the right starting level.`], ...BASE_FAQ, ...KW_FAQ];
  page({
    path, title: `Abacus Classes in ${c.name}, ${c.city} | Kids 5–14, Free Demo`, image: c.img && SITE + '/' + c.img.src,
    desc: `Abacus and mental maths classes for kids 5–14 at Mastermind Abacus ${c.name}, ${c.city}. Small batches of 12, certified levels, free demo class. Call ${fmtTel(c.tel)}.`,
    crumbs: [['Home', '/'], ...(city ? [[`Abacus Classes in ${c.city}`, `/${city.slug}/`]] : []), [c.name, path]],
    schema: [cLd(c), faqLd(faq)],
    main: H(`Abacus Classes in ${esc(c.name)}, ${c.city}`, esc(c.desc)) +
      S(`${c.img ? `<img src="/${c.img.src}" alt="${esc(c.img.alt)}" width="800" height="600" style="width:100%;height:auto;max-height:420px;object-fit:cover;border-radius:16px;margin-bottom:24px">` : ''}${h2('Centre details')}<ul><li><b>Address:</b> ${esc(c.address)}${c.address.toLowerCase().includes(c.name.toLowerCase()) ? '' : ', ' + esc(c.name)}, ${c.city}, Odisha</li><li><b>Phone:</b> <a href="tel:${c.tel}">${fmtTel(c.tel)}</a></li>${c.head ? `<li><b>Centre head:</b> ${esc(c.head)}</li>` : ''}<li><a href="${c.map}" target="_blank" rel="noopener">Get directions on Google Maps</a></li></ul><p>Call or WhatsApp the centre for current batch timings.</p>` +
        `${h2('Programmes for ages 5–14')}${PROGRAMMES}${h2('Frequently asked questions')}${faqHtml(faq)}` +
        `${h2(`More centres in ${c.city}`)}<p>${near.length ? near.map(x => `<a href="${cLink(x)}">${esc(x.name)}</a>`).join(' · ') + ' · ' : ''}<a href="${city ? `/${city.slug}/` : '/#locations'}">${city ? `All abacus classes in ${c.city}` : 'All centres'}</a></p>${stamp}`),
  });
}

// ---- blog posts (text lives in blog-single.html's POSTS; each gets its own static URL)
const bs = readFileSync('blog-single.html', 'utf8');
const POSTS = new Function(bs.slice(bs.indexOf('var POSTS = '), bs.indexOf('function escapeHtml')) + '; return POSTS;')();
const slugs = Object.keys(POSTS);
for (const slug of slugs) {
  const p = POSTS[slug], path = `/blog/${slug}/`, iso = new Date(p.date + ' UTC').toISOString().slice(0, 10), img = SITE + '/' + p.image;
  const body = p.body.map(b => typeof b === 'string' ? `<p style="margin-bottom:24px">${esc(b)}</p>` : b.h2 ? `<h2 style="font-size:1.5rem;font-weight:700;margin:32px 0 16px;color:var(--navy)">${esc(b.h2)}</h2>` : `<div style="background:var(--cream);padding:30px;border-radius:12px;margin:40px 0;border-left:4px solid var(--saffron)"><p style="font-size:1.2rem;font-style:italic;font-weight:600;color:var(--saffron-2);margin:0">"${esc(b.quote)}"</p></div>`).join('\n');
  const more = slugs.filter(s => s !== slug).map(s => `<li><a href="/blog/${s}/">${esc(POSTS[s].title)}</a></li>`).join('');
  page({
    path, title: `${p.title} | Mastermind Abacus Odisha`, desc: p.lead, image: img, type: 'article', crumbs: [['Home', '/'], ['Blogs', '/blogs'], [p.title, path]],
    schema: [{ '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': SITE + path + '#article', headline: p.title, description: p.lead, keywords: p.keywords || '', image: img, datePublished: iso, dateModified: iso, author: { '@type': 'Organization', name: 'Mastermind Abacus Odisha', url: SITE + '/' }, publisher: { '@type': 'Organization', name: 'Mastermind Abacus Odisha', logo: { '@type': 'ImageObject', url: SITE + '/images/brand/mastermind-abacus-odisha-logo.png' } }, mainEntityOfPage: { '@type': 'WebPage', '@id': SITE + path } }],
    main: `<section class="hero px" style="padding-bottom:40px;background:none;padding-block-start:clamp(40px,8vh,60px)"><div class="hero-top" style="text-align:left;max-width:800px;margin:0 auto"><span style="font-size:.95rem;font-weight:700;color:var(--saffron);text-transform:uppercase">${esc(p.category)}</span><h1 class="text-display wflash" style="margin-top:10px;font-size:clamp(2rem,5vw,3.5rem);line-height:1.1">${esc(p.title)}</h1><p class="hero-lead" style="text-align:left;margin:20px 0 0;color:var(--muted);font-size:1.1rem">${esc(p.lead)}</p><div style="margin-top:24px;font-size:.9rem;color:var(--muted-2);font-weight:600">${esc(p.date)} &bull; ${esc(p.readTime)}</div></div></section>
    <section class="sec px sec-notop" style="padding-top:0"><div style="max-width:800px;margin:0 auto"><div style="width:100%;aspect-ratio:3/2;background:var(--cream);border-radius:16px;overflow:hidden;margin-bottom:40px"><img src="/${p.image}" width="1200" height="800" style="width:100%;height:100%;object-fit:cover" alt="${esc(p.imageAlt)}"></div>
    <div style="font-size:1.1rem;line-height:1.8;color:var(--ink);font-weight:500">${body}</div>
    <p style="margin:28px 0 0;color:var(--muted)">Looking for classes near you? See abacus classes in <a href="/abacus-classes-bhubaneswar/">Bhubaneswar</a> and <a href="/abacus-classes-cuttack/">Cuttack</a>, or <a href="/#locations">all 11 Mastermind Abacus centres across Odisha</a>.</p>
    <h2 style="font-size:1.3rem;margin:36px 0 12px;color:var(--navy)">More from the blog</h2><ul>${more}</ul>
    <p style="margin-top:40px"><a href="/blogs" class="btn btn-ghost">&larr; Back to All Articles</a></p></div></section>`,
  });
}

// ---- sitemap: replace everything after the homepage entry's images with fresh page entries
const today = new Date().toISOString().slice(0, 10);
const entry = (p, pr, cf = 'monthly', lm = today) => `  <url>\n    <loc>${SITE}${p}</loc>\n    <lastmod>${lm}</lastmod>\n    <changefreq>${cf}</changefreq>\n    <priority>${pr}</priority>\n  </url>\n`;
let sm = readFileSync('sitemap.xml', 'utf8');
const keep = sm.slice(0, sm.indexOf('</url>') + 7).replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${TODAY}</lastmod>`);          // homepage <url> with its image entries
const tail = [...sm.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].filter(m => /\/(blogs|gallery)$/.test(m[1])).map(m => [m[1].replace(SITE, ''), TODAY]);
writeFileSync('sitemap.xml', keep +
  Object.values(CITIES).map(m => entry(`/${m.slug}/`, '0.9', 'monthly')).join('') + centres.map(c => entry(cLink(c), '0.8')).join('') +
  tail.map(([p, lm]) => entry(p, '0.8', 'weekly', lm)).join('') + slugs.map(s => entry(`/blog/${s}/`, '0.6', 'monthly', new Date(POSTS[s].date + ' UTC').toISOString().slice(0, 10))).join('') + '</urlset>\n');
for (const f of ['index.html', 'blogs.html', 'gallery.html']) { // footer stamp on hand-written pages
  const h = readFileSync(f, 'utf8'), t = `<span class="updated">Last updated: <time datetime="${TODAY}">${MONTH_YEAR}</time></span>`;
  writeFileSync(f, h.replace(/<span class="updated">[\s\S]*?<\/span>/, t));
}
console.log(`pages: ${Object.keys(CITIES).length} city, ${centres.length} centre, ${slugs.length} blog`);
