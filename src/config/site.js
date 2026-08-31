export const SITE_NAME = 'AniReco';
export const SITE_URL = 'https://anireco-eta.vercel.app';

// Add /images/og-anireco.jpg after a real 1200x630 image is created.
export const DEFAULT_SOCIAL_IMAGE = '';

export function absoluteSiteUrl(path = '/') {
  return new URL(path, `${SITE_URL}/`).href;
}
