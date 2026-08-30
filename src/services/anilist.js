const ENDPOINT = 'https://graphql.anilist.co';
const MEDIA = `id title { romaji english native } coverImage { extraLarge large medium color } bannerImage format status episodes duration season seasonYear startDate { year month day } endDate { year month day } nextAiringEpisode { airingAt episode } averageScore popularity favourites genres description(asHtml:false) source studios(isMain:true){nodes{id name isAnimationStudio}} trailer{id site thumbnail}`;

async function request(query, variables = {}, signal) {
  const response = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ query, variables }), signal });
  if (!response.ok) throw new Error(response.status === 429 ? 'AniList is busy. Please try again shortly.' : 'Could not reach AniList.');
  const json = await response.json();
  if (json.errors) throw new Error(json.errors[0]?.message || 'AniList request failed.');
  return json.data;
}
const pageQuery = `query($page:Int,$perPage:Int,$sort:[MediaSort],$search:String,$genre:String,$year:Int,$season:MediaSeason,$format:MediaFormat,$status:MediaStatus){Page(page:$page,perPage:$perPage){pageInfo{currentPage hasNextPage total} media(type:ANIME,isAdult:false,sort:$sort,search:$search,genre:$genre,seasonYear:$year,season:$season,format:$format,status:$status){${MEDIA}}}}`;
const list = async (variables, signal) => (await request(pageQuery, variables, signal)).Page;
export const getTrendingAnime = (page=1, perPage=12, signal) => list({page,perPage,sort:['TRENDING_DESC','POPULARITY_DESC']},signal);
export const getAiringAnime = (page=1, perPage=12, signal) => list({page,perPage,status:'RELEASING',sort:['TRENDING_DESC']},signal);
export const getPopularAnime = (page=1, perPage=12, signal) => list({page,perPage,sort:['POPULARITY_DESC']},signal);
export const getTopRatedAnime = (page=1, perPage=12, signal) => list({page,perPage,sort:['SCORE_DESC']},signal);
export const getUpcomingAnime = (page=1, perPage=12, signal) => list({page,perPage,status:'NOT_YET_RELEASED',sort:['POPULARITY_DESC']},signal);
export const getMovies = (page=1, perPage=12, signal) => list({page,perPage,format:'MOVIE',sort:['TRENDING_DESC']},signal);
export const searchAnime = (search, perPage=8, signal) => list({page:1,perPage,search,sort:['SEARCH_MATCH']},signal);
export const discoverAnime = (filters={}, signal) => list({page:filters.page||1,perPage:filters.perPage||30,sort:[filters.sort||'TRENDING_DESC'],genre:filters.genre||undefined,year:filters.year?Number(filters.year):undefined,season:filters.season||undefined,format:filters.format||undefined,status:filters.status||undefined},signal);
export const getAnimeByMood = ({genres=[],page=1,perPage=30,status,sort='POPULARITY_DESC'}={},signal) => list({page,perPage,genre:genres[0]||undefined,status:status||undefined,sort:[sort]},signal);
const rouletteQuery = `query($page:Int,$perPage:Int,$sort:[MediaSort],$genres:[String],$format:MediaFormat,$status:MediaStatus,$minimumScore:Int){Page(page:$page,perPage:$perPage){pageInfo{currentPage hasNextPage lastPage total} media(type:ANIME,isAdult:false,sort:$sort,genre_in:$genres,format:$format,status:$status,averageScore_greater:$minimumScore){${MEDIA}}}}`;
export async function getRouletteCandidates({moodGenres=[],genre,status,format,minimumScore,page=1,perPage=35,sort='POPULARITY_DESC'}={},signal){
  const genres=genre?[genre]:moodGenres.length?moodGenres:undefined;
  const variables={page,perPage,sort:[sort],genres,format:format||undefined,status:status||undefined,minimumScore:minimumScore?minimumScore-1:undefined};
  let result=(await request(rouletteQuery,variables,signal)).Page;
  if(!result.media.length&&page>1)result=(await request(rouletteQuery,{...variables,page:1},signal)).Page;
  return result;
}
export async function getAnimeDetails(id, signal) { const q=`query($id:Int){Media(id:$id,type:ANIME){${MEDIA} tags{ id name rank isMediaSpoiler } characters(sort:[ROLE,RELEVANCE],perPage:18){edges{role node{id name{full native} image{large medium}}}} staff(sort:[RELEVANCE],perPage:18){edges{role node{id name{full native} image{large medium}}}} relations{edges{relationType(version:2) node{${MEDIA}}}} recommendations(sort:RATING_DESC,perPage:12){nodes{rating mediaRecommendation{${MEDIA}}}}}}`; return (await request(q,{id:Number(id)},signal)).Media; }
export const getCharacters = async id => (await getAnimeDetails(id)).characters;
export const getStaff = async id => (await getAnimeDetails(id)).staff;
export const getRelatedAnime = async id => (await getAnimeDetails(id)).relations;
export const getRecommendations = async id => (await getAnimeDetails(id)).recommendations;
