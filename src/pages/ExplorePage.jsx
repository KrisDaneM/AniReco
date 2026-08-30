import { ArrowRight,Compass,Flame,Film,ScanSearch,Shuffle,Star,TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AnimeGrid from '../components/anime/AnimeGrid';
import SearchBox from '../components/common/SearchBox';
import { ErrorState,GridSkeleton } from '../components/common/States';
import MoodSelector from '../components/recommendation/MoodSelector';
import { useAniList } from '../hooks/useAniList';
import { getTrendingAnime } from '../services/anilist';
import { animeTitle } from '../utils/helpers';

const cats=[['Trending','Popular right now',TrendingUp,'neutral','/discover?sort=trending'],['Top Rated','Highest scores',Star,'neutral','/discover?sort=score'],['New Releases','Fresh this season',Flame,'neutral','/discover?status=RELEASING'],['Movies','Feature-length picks',Film,'neutral','/discover?format=MOVIE'],['Browse All','Explore the catalog',Compass,'neutral','/discover']];

export default function ExplorePage(){
  const {data,loading,error}=useAniList(signal=>getTrendingAnime(1,12,signal),[]),navigate=useNavigate(),hero=data?.media?.find(anime=>anime.bannerImage)||data?.media?.[0];
  return <div className="page explore-page"><div className="desktop-search"><SearchBox/></div><section className={`explore-hero ${loading?'skeleton':''}`} style={hero?{'--banner':`url(${hero.bannerImage})`,'--cover':hero.coverImage?.color||'#10172d'}:{}}><div className="hero-content"><small>SMART RECOMMENDATIONS • LIVE ANIME DATA</small><h1>Your Next<br/><em>Anime</em> Obsession</h1><p>Smart recommendations, mood-based discovery, and a universe of anime.</p><div className="button-row"><button className="btn primary" onClick={()=>navigate('/for-you')}><ScanSearch/> Find My Anime</button><button className="btn secondary" onClick={()=>navigate('/roulette')}><Shuffle/> Anime Roulette</button></div>{hero&&<span className="hero-source">Featuring {animeTitle(hero)}</span>}</div></section><div className="category-row">{cats.map(([title,subtitle,Icon,color,to])=><button key={title} className={color} onClick={()=>navigate(to)}><Icon/><span><strong>{title}</strong><small>{subtitle}</small></span></button>)}</div><section className="section"><div className="section-head"><div><h2>Trending This Week</h2><p>What the anime world is watching now.</p></div><button onClick={()=>navigate('/discover')}>View all <ArrowRight/></button></div>{loading?<GridSkeleton count={6}/>:error?<ErrorState message={error}/>:<AnimeGrid anime={data.media.slice(0,6)} ranked/>}</section><section className="mood-panel"><div className="section-head"><div><h2>How are you feeling today?</h2><p>Pick a vibe and we'll handle the rest.</p></div><button onClick={()=>navigate('/mood')}>Explore all moods <ArrowRight/></button></div><MoodSelector onChange={()=>setTimeout(()=>navigate('/mood'),250)}/></section></div>
}
