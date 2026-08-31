import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const siteUrl = 'https://anireco-eta.vercel.app';

const routes = ['/', '/explore', '/discover', '/mood', '/match', '/compare', '/roulette'];
const urls = routes.map(route => `  <url><loc>${siteUrl}${route}</loc></url>`).join('\n');
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
await writeFile(resolve('public', 'sitemap.xml'), xml, 'utf8');
process.stdout.write(`Generated sitemap.xml for ${siteUrl}\n`);
