import { useCallback,useEffect,useRef,useState } from 'react';
import MoodSelector from '../components/recommendation/MoodSelector';
import AnimeGrid from '../components/anime/AnimeGrid';
import { GridSkeleton,ErrorState,EmptyState } from '../components/common/States';
import { getAnimeByMood } from '../services/anilist';
import { storage } from '../storage/anirecoStorage';

const PER_PAGE=30;
const statuses=[['','All'],['RELEASING','Ongoing'],['FINISHED','Finished'],['NOT_YET_RELEASED','Upcoming'],['HIATUS','Hiatus'],['CANCELLED','Cancelled']];
const sorts=[['POPULARITY_DESC','Popular'],['SCORE_DESC','Highest Rated'],['TRENDING_DESC','Trending'],['START_DATE_DESC','Newest'],['START_DATE','Oldest']];
const uniqueById=anime=>[...new Map(anime.map(item=>[item.id,item])).values()];

export default function MoodPage(){
  const [mood,setMood]=useState(storage.getMood());
  const [status,setStatus]=useState(''),[sort,setSort]=useState('POPULARITY_DESC');
  const [state,setState]=useState({anime:[],pageInfo:null,loading:false,loadingMore:false,error:null});
  const requestId=useRef(0),controllerRef=useRef(null),lastRequestPage=useRef(1);

  const fetchPage=useCallback(async(page,{append=false}={})=>{
    if(!mood)return;
    controllerRef.current?.abort();const controller=new AbortController();controllerRef.current=controller;const id=++requestId.current;lastRequestPage.current=page;
    setState(current=>({...current,loading:!append,loadingMore:append,error:null,...(!append?{anime:[],pageInfo:null}:{})}));
    try{const data=await getAnimeByMood({genres:mood.genres,page,perPage:PER_PAGE,status,sort},controller.signal);if(id!==requestId.current)return;setState(current=>({anime:uniqueById(append?[...current.anime,...data.media]:data.media),pageInfo:data.pageInfo,loading:false,loadingMore:false,error:null}))}catch(error){if(error.name!=='AbortError'&&id===requestId.current)setState(current=>({...current,loading:false,loadingMore:false,error:error.message}))}
  },[mood,status,sort]);

  useEffect(()=>{if(mood)fetchPage(1);return()=>controllerRef.current?.abort()},[fetchPage,mood]);
  const choose=selected=>setMood(selected);
  const loadMore=()=>{if(!state.loadingMore&&state.pageInfo?.hasNextPage)fetchPage((state.pageInfo.currentPage||1)+1,{append:true})};
  const retry=()=>fetchPage(lastRequestPage.current,{append:Boolean(state.anime.length)});

  return <div className="page mood-page"><header className="page-heading"><div><span className="eyebrow">MOOD FINDER</span><h1>What fits right now?</h1><p>Choose a feeling. AniReco maps it to relevant genres in the live catalog.</p></div></header><section className="mood-panel standalone"><MoodSelector onChange={choose}/></section>{mood&&<><div className="mood-results-header"><div><h2>{mood.label}</h2><p>Anime matching your current mood from AniList.</p><small>{state.anime.length} anime loaded</small></div><div className="mood-filters"><label>Status<select value={status} onChange={event=>setStatus(event.target.value)}>{statuses.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label><label>Sort<select value={sort} onChange={event=>setSort(event.target.value)}>{sorts.map(([value,label])=><option value={value} key={value}>{label}</option>)}</select></label></div></div>{state.loading?<GridSkeleton count={24}/>:state.error&&!state.anime.length?<ErrorState message="Couldn't load anime right now." retry={retry}/>:!state.anime.length?<EmptyState title="No anime found for this mood and filter." text="Try another status or mood."/>:<><AnimeGrid anime={state.anime} className="mood-anime-grid" showReleaseStatus/>{state.error&&<div className="mood-pagination-error"><span>Couldn't load more anime.</span><button onClick={retry}>Try again</button></div>}{state.pageInfo?.hasNextPage?<button className="btn secondary load-more" onClick={loadMore} disabled={state.loadingMore}>{state.loadingMore?'Loading…':'Load More Anime'}</button>:<p className="mood-end">You've reached the end.</p>}</>}</>}</div>
}
