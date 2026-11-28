// Parses the 11 centre cards out of index.html so pages never drift from the homepage data.
import { readFileSync } from 'node:fs';
const strip = h => h.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const SLUG = { kalinganagar: 'kalinga-nagar', vssnagar: 'vss-nagar', chandichhak: 'chandi-chhak', sector6cda: 'sector-6-cda' };
const CITY = { kalinganagar: 'Bhubaneswar', siripur: 'Bhubaneswar', sundarpada: 'Bhubaneswar', vssnagar: 'Bhubaneswar', khandagiri: 'Bhubaneswar', chandrasekharpur: 'Bhubaneswar', chandichhak: 'Cuttack', sector6cda: 'Cuttack', mangalanagar: 'Khordha', talcher: 'Talcher', bhadrak: 'Bhadrak' };
export function readCentres(file = 'index.html') {
  const html = readFileSync(file, 'utf8');
  return [...html.matchAll(/<article id="([a-z0-9]+)" class="centre-card[\s\S]*?<\/article>/g)].map(([card, id]) => {
    const meta = [...card.match(/<ul class="centre-meta">([\s\S]*?)<\/ul>/)[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => strip(m[1]));
    const head = meta.find(t => /^Centre Head:/.test(t));
    const tel = card.match(/href="tel:(\+\d+)"/);
    const img = card.match(/<img src="([^"]+)" alt="([^"]*)"/);
    return {
      id, slug: SLUG[id] || id, city: CITY[id],
      name: strip(card.match(/<h4>([\s\S]*?)<\/h4>/)[1]),
      desc: strip(card.match(/<p class="centre-desc">([\s\S]*?)<\/p>/)[1]),
      address: meta.find(t => !/^Centre Head:/.test(t)),
      head: head && head.replace('Centre Head:', '').trim(),
      tel: tel && tel[1],
      map: card.match(/class="centre-btn centre-btn--map" href="([^"]+)"/)?.[1],
      img: img && { src: img[1], alt: img[2] },
    };
  });
}
if (process.argv[1].endsWith('centres.mjs')) console.log(readCentres());
