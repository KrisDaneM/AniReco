const ANILIST_URL = 'https://graphql.anilist.co';

const MEDIA_FIELDS = `
  id
  title { romaji english native }
  coverImage { extraLarge large medium color }
  description(asHtml: false)
  status format episodes duration season seasonYear
  startDate { year month day }
  endDate { year month day }
  averageScore meanScore popularity favourites genres source
  studios { nodes { name isAnimationStudio } }
  characters(sort: ROLE, perPage: 10) { nodes { name { full } } }
  staff(perPage: 10) { nodes { name { full } } }
  nextAiringEpisode { episode airingAt }
  siteUrl
`;

async function request(query, variables, signal) {
  const response = await fetch(ANILIST_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal,
  });
  if (!response.ok) throw new Error(`AniList request failed (${response.status})`);
  const payload = await response.json();
  if (payload.errors?.length) throw new Error(`AniList: ${payload.errors[0].message || 'request error'}`);
  return payload.data;
}

function cleanMedia(media) {
  if (!media) return null;
  const recommendations = media.recommendations?.nodes
    ?.map((item) => item.mediaRecommendation && ({ ...item.mediaRecommendation, recommendationRating: item.rating }))
    .filter(Boolean);
  return { ...media, recommendations, description: media.description?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() || null };
}

export async function lookupAnime(title, signal) {
  const query = `query ($search: String!) {
    Page(page: 1, perPage: 5) {
      media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
        id title { romaji english native } status format seasonYear averageScore siteUrl
      }
    }
  }`;
  const data = await request(query, { search: title }, signal);
  const matches = data.Page?.media || [];
  const detailed = matches[0] ? await lookupAnimeById(matches[0].id, signal) : null;
  return { query: title, matches, resolved: detailed?.resolved || null };
}

export async function lookupAnimeById(id, signal) {
  const query = `query ($id: Int!) { Media(id: $id, type: ANIME) { ${MEDIA_FIELDS} } }`;
  const data = await request(query, { id }, signal);
  return { resolved: cleanMedia(data.Media), matches: data.Media ? [cleanMedia(data.Media)] : [] };
}

export async function recommendAnimeLike(title, signal) {
  const query = `query ($search: String!) {
    Media(search: $search, type: ANIME) {
      id title { romaji english native }
      recommendations(sort: RATING_DESC, perPage: 10) {
        nodes { rating mediaRecommendation { id title { romaji english native } coverImage { large medium } status format episodes duration seasonYear averageScore genres siteUrl } }
      }
    }
  }`;
  const data = await request(query, { search: title }, signal);
  return {
    source: data.Media ? { id: data.Media.id, title: data.Media.title } : null,
    matches: data.Media?.recommendations?.nodes
      ?.map((item) => item.mediaRecommendation && ({ ...item.mediaRecommendation, recommendationRating: item.rating }))
      .filter(Boolean) || [],
  };
}

const MOOD_GENRES = {
  dark: ['Horror', 'Psychological', 'Thriller'], sad: ['Drama'], emotional: ['Drama'],
  romance: ['Romance'], funny: ['Comedy'], comedy: ['Comedy'], action: ['Action'],
  fantasy: ['Fantasy'], relaxing: ['Slice of Life'], chill: ['Slice of Life'], mystery: ['Mystery'],
};

export async function findAnime({ mood, genre, query: search, maxEpisodes }, signal) {
  const key = `${mood || ''} ${genre || ''}`.toLowerCase();
  const genres = genre ? [genre] : Object.entries(MOOD_GENRES).find(([word]) => key.includes(word))?.[1];
  const query = `query ($search: String, $genres: [String], $episodes: Int) {
    Page(page: 1, perPage: 12) {
      media(type: ANIME, search: $search, genre_in: $genres, episodes_lesser: $episodes, sort: [POPULARITY_DESC, SCORE_DESC], isAdult: false) {
        id title { romaji english native } coverImage { large medium color } status format episodes seasonYear averageScore genres description(asHtml: false) siteUrl
      }
    }
  }`;
  const variables = { search: search || undefined, genres, episodes: Number.isInteger(maxEpisodes) ? maxEpisodes + 1 : undefined };
  const data = await request(query, variables, signal);
  return { criteria: { mood, genre, search, maxEpisodes }, matches: (data.Page?.media || []).map(cleanMedia) };
}
