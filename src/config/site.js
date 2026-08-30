const rawSiteUrl = (import.meta.env.VITE_SITE_URL || '').trim();
const configuredUrl = rawSiteUrl.replace(/\/+$/, '');

export const SITE_NAME = 'AniReco';
export const SITE_URL = /^https:\/\//i.test(configuredUrl) && !/localhost|127\.0\.0\.1/i.test(configuredUrl)
  ? configuredUrl
  : '';

// Add /images/og-anireco.jpg after a real 1200x630 image is created.
export const DEFAULT_SOCIAL_IMAGE = '';

export function absoluteSiteUrl(path = '/') {
  if (!SITE_URL) return '';
  return new URL(path, `${SITE_URL}/`).href;
}
