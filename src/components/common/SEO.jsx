import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { absoluteSiteUrl, DEFAULT_SOCIAL_IMAGE, SITE_NAME } from '../../config/site';

const DEFAULT_TITLE = 'AniReco — Anime Discovery & Recommendations';
const DEFAULT_DESCRIPTION = 'Discover your next anime with AniReco. Explore trending titles, personalized recommendations, mood-based discovery, anime comparisons, and Anime Roulette using live anime data.';
const DEFAULT_TWITTER_DESCRIPTION = 'Discover anime that matches your taste and mood with AniReco.';

const ROUTES = {
  '/': [DEFAULT_TITLE, DEFAULT_DESCRIPTION],
  '/explore': ['Explore Anime | AniReco', 'Explore trending, airing, top-rated, upcoming, and popular anime using live anime data on AniReco.'],
  '/discover': ['Discover Anime | AniReco', 'Browse and discover anime by genre, status, format, year, rating, and more with AniReco.'],
  '/for-you': ['Anime Recommendations For You | AniReco', 'Discover anime recommendations shaped by your locally saved AniReco preferences and activity.', 'noindex, follow'],
  '/mood': ['Anime Mood Finder | AniReco', 'Find anime that matches your mood, from exciting and emotional to romantic, relaxing, thoughtful, or dark.'],
  '/match': ['Anime Match | AniReco', 'Discover anime that fits your preferences with AniReco Anime Match.'],
  '/compare': ['Compare Anime | AniReco', 'Compare anime side by side using ratings, popularity, genres, episodes, status, studios, and other live anime information.'],
  '/roulette': ['Anime Roulette | AniReco', 'Not sure what to watch? Set your preferences and let AniReco Anime Roulette choose your next anime.'],
  '/favorites': ['Favorites | AniReco', 'View the anime you have saved locally on AniReco.', 'noindex, follow'],
  '/search': ['Search Anime | AniReco', 'Search the live anime catalog on AniReco.', 'noindex, follow'],
};

function setMeta(selector, attribute, value) {
  let element = document.head.querySelector(selector);
  if (!value) { element?.remove(); return; }
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute[0], attribute[1]);
    document.head.appendChild(element);
  }
  element.setAttribute('content', value);
}

function setCanonical(href) {
  let element = document.head.querySelector('link[rel="canonical"]');
  if (!href) { element?.remove(); return; }
  if (!element) { element = document.createElement('link'); element.rel = 'canonical'; document.head.appendChild(element); }
  element.href = href;
}

export function SEO({ title = DEFAULT_TITLE, description = DEFAULT_DESCRIPTION, twitterDescription = description, path = '/', canonicalPath, robots = 'index, follow, max-image-preview:large', image = '', imageAlt = '', type = 'website' }) {
  useEffect(() => {
    const canonical = absoluteSiteUrl(canonicalPath || path);
    const socialImage = image || (DEFAULT_SOCIAL_IMAGE ? absoluteSiteUrl(DEFAULT_SOCIAL_IMAGE) : '');
    document.title = title;
    setMeta('meta[name="description"]', ['name', 'description'], description);
    setMeta('meta[name="robots"]', ['name', 'robots'], robots);
    setMeta('meta[property="og:type"]', ['property', 'og:type'], type);
    setMeta('meta[property="og:site_name"]', ['property', 'og:site_name'], SITE_NAME);
    setMeta('meta[property="og:title"]', ['property', 'og:title'], title);
    setMeta('meta[property="og:description"]', ['property', 'og:description'], description);
    setMeta('meta[property="og:url"]', ['property', 'og:url'], canonical);
    setMeta('meta[property="og:image"]', ['property', 'og:image'], socialImage);
    setMeta('meta[property="og:image:alt"]', ['property', 'og:image:alt'], socialImage ? imageAlt || title : '');
    setMeta('meta[name="twitter:card"]', ['name', 'twitter:card'], 'summary_large_image');
    setMeta('meta[name="twitter:title"]', ['name', 'twitter:title'], title);
    setMeta('meta[name="twitter:description"]', ['name', 'twitter:description'], twitterDescription);
    setMeta('meta[name="twitter:image"]', ['name', 'twitter:image'], socialImage);
    setCanonical(canonical);
  }, [canonicalPath, description, image, imageAlt, path, robots, title, twitterDescription, type]);
  return null;
}

export function RouteSEO() {
  const { pathname } = useLocation();
  if (pathname.startsWith('/anime/')) return null;
  const alias = pathname === '/surprise';
  const route = alias ? ROUTES['/roulette'] : ROUTES[pathname];
  const [title, description, robots] = route || ['Page Not Found | AniReco', 'The requested page could not be found on AniReco.', 'noindex, follow'];
  return <SEO title={title} description={description} twitterDescription={pathname === '/' ? DEFAULT_TWITTER_DESCRIPTION : description} path={pathname} canonicalPath={alias ? '/roulette' : pathname} robots={robots}/>;
}
