import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import process from 'node:process';

const siteUrl = (process.env.SITE_URL || process.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
if (!/^https:\/\//i.test(siteUrl) || /localhost|127\.0\.0\.1/i.test(siteUrl)) {
  throw new Error('Set SITE_URL to the deployed HTTPS origin before generating the sitemap.');
}

const routes = ['/', '/explore', '/discover', '/mood', '/match', '/compare', '/roulette'];
const urls = routes.map(route => `  <url><loc>${siteUrl}${route}</loc></url>`).join('\n');
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
await writeFile(resolve('public', 'sitemap.xml'), xml, 'utf8');
process.stdout.write(`Generated sitemap.xml for ${siteUrl}\n`);
