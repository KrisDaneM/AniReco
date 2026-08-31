import { useEffect,useState } from 'react';
import { Heart,Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import Poster from '../common/Poster';
import { animeTitle,imageUrl,statusLabel } from '../../utils/helpers';
import { storage } from '../../storage/anirecoStorage';

export default function AnimeCard({anime,rank,reason,showReleaseStatus=false}){
  const [fav,setFav]=useState(()=>storage.getFavorites().some(item=>item.id===anime.id));
  useEffect(()=>{const sync=()=>setFav(storage.getFavorites().some(item=>item.id===anime.id));window.addEventListener('anireco:storage',sync);return()=>window.removeEventListener('anireco:storage',sync)},[anime.id]);
  const toggle=event=>{event.preventDefault();event.stopPropagation();setFav(storage.toggleFavorite(anime))};
  const releaseDate=formatReleaseDate(anime.startDate);
  const releaseYear=anime.startDate?.year||anime.seasonYear;
  const status=statusLabel(anime.status);
  return <article className={`anime-card ${showReleaseStatus?'with-release-status':''}`}>{rank&&<span className="rank">{rank}</span>}<Link to={`/anime/${anime.id}`} aria-label={`View ${animeTitle(anime)}`}><Poster src={imageUrl(anime)} alt={`${animeTitle(anime)} anime poster`}/>{showReleaseStatus&&<span className={`status-badge status-${anime.status?.toLowerCase()||'unknown'}`} title={anime.nextAiringEpisode?`Next: Episode ${anime.nextAiringEpisode.episode}`:status}>{status}</span>}<span className="card-sheen"/></Link><button className={`heart ${fav?'active':''}`} onClick={toggle} aria-label={fav?'Remove from favorites':'Add to favorites'}><Heart fill={fav?'currentColor':'none'}/></button><div className="anime-card-info"><Link to={`/anime/${anime.id}`} className="anime-title">{animeTitle(anime)}</Link><div className="anime-meta">{showReleaseStatus?<span className="anime-score">{anime.averageScore!=null?<><Star fill="currentColor"/> {(anime.averageScore/10).toFixed(1)}</>:'N/A'}</span>:anime.averageScore?<span><Star fill="currentColor"/> {(anime.averageScore/10).toFixed(1)}</span>:<span>{anime.format?.replaceAll('_',' ')}</span>}{showReleaseStatus?<span className="release-year" title={releaseDate?`Released: ${releaseDate}`:'Release date unavailable'}>{releaseYear||'TBA'}</span>:anime.seasonYear&&<span>{anime.seasonYear}</span>}</div>{showReleaseStatus&&releaseDate&&<span className="sr-only">Released: {releaseDate}</span>}{reason&&<p className="match-reason">{reason}</p>}</div></article>
}

function formatReleaseDate(date){if(!date?.year)return'';if(date.month&&date.day)return new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(date.year,date.month-1,date.day)));if(date.month)return new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',timeZone:'UTC'}).format(new Date(Date.UTC(date.year,date.month-1,1)));return String(date.year)}
