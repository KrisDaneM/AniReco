import { useCallback,useEffect,useRef,useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import AnimeGrid from '../components/anime/AnimeGrid';
import { GridSkeleton,ErrorState } from '../components/common/States';
import { discoverAnime } from '../services/anilist';

const PER_PAGE=30;
const genres=['','Action','Adventure','Comedy','Drama','Fantasy','Mystery','Psychological','Romance','Sci-Fi','Slice of Life','Sports','Supernatural'];
const uniqueById=media=>[...new Map(media.map(anime=>[anime.id,anime])).values()];

export default function DiscoverPage(){
  const params=new URLSearchParams(window.location.search);
  const [filters,setFilters]=useState({genre:'',year:'',season:'',format:params.get('format')||'',status:params.get('status')||'',sort:normalizeSort(params.get('sort'))});
  const [state,setState]=useState({media:[],pageInfo:null,loading:true,loadingMore:false,error:null});
  const [filtersOpen,setFiltersOpen]=useState(false);
  const requestId=useRef(0);

  const fetchPage=useCallback(async(page,{append=false}={})=>{
    const id=++requestId.current;
    setState(current=>({...current,loading:!append,loadingMore:append,error:null,...(!append?{media:[],pageInfo:null}:{})}));
    try{
      const data=await discoverAnime({...filters,page,perPage:PER_PAGE});
      if(id!==requestId.current)return;
      setState(current=>({media:uniqueById(append?[...current.media,...data.media]:data.media),pageInfo:data.pageInfo,loading:false,loadingMore:false,error:null}));
    }catch(error){
      if(id!==requestId.current)return;
      setState(current=>({...current,loading:false,loadingMore:false,error:error.message}));
    }
  },[filters]);

  useEffect(()=>{fetchPage(1)},[fetchPage]);
  const updateFilter=(key,value)=>setFilters(current=>({...current,[key]:value}));
  const loadMore=()=>{if(!state.loadingMore&&state.pageInfo?.hasNextPage)fetchPage((state.pageInfo.currentPage||1)+1,{append:true})};

  return <div className="page discover-page"><header className="page-heading"><div><span className="eyebrow">LIVE ANILIST CATALOG</span><h1>Discover</h1><p>Explore the catalog without losing the thread.</p></div><button className="btn secondary filter-toggle" onClick={()=>setFiltersOpen(open=>!open)}><SlidersHorizontal/> Filters</button></header><div className={`filters ${filtersOpen?'open':''}`}><Filter label="Genre" value={filters.genre} onChange={value=>updateFilter('genre',value)} options={genres.map(value=>[value,value||'All genres'])}/><Filter label="Year" value={filters.year} onChange={value=>updateFilter('year',value)} options={[['','Any year'],...Array.from({length:40},(_,i)=>{const year=String(new Date().getFullYear()+1-i);return[year,year]})]}/><Filter label="Season" value={filters.season} onChange={value=>updateFilter('season',value)} options={[['','Any season'],...['WINTER','SPRING','SUMMER','FALL'].map(value=>[value,value])]}/><Filter label="Format" value={filters.format} onChange={value=>updateFilter('format',value)} options={[['','Any format'],...['TV','MOVIE','OVA','ONA','SPECIAL'].map(value=>[value,value])]}/><Filter label="Status" value={filters.status} onChange={value=>updateFilter('status',value)} options={[['','Any status'],['RELEASING','Ongoing'],['FINISHED','Finished'],['NOT_YET_RELEASED','Upcoming']]}/><Filter label="Sort" value={filters.sort} onChange={value=>updateFilter('sort',value)} options={[['TRENDING_DESC','Trending'],['POPULARITY_DESC','Popularity'],['SCORE_DESC','Score'],['START_DATE_DESC','Newest']]}/></div>{state.loading?<GridSkeleton count={24}/>:state.error&&!state.media.length?<ErrorState message={state.error}/>:<><AnimeGrid anime={state.media} className="discover-grid"/>{state.error&&<p className="pagination-error" role="status">{state.error}</p>}{state.pageInfo?.hasNextPage&&<button className="btn secondary load-more" disabled={state.loadingMore} onClick={loadMore}>{state.loadingMore?'Loading…':'Load More'}</button>}</>}</div>
}
function Filter({label,value,onChange,options}){return <label>{label}<select value={value} onChange={event=>onChange(event.target.value)}>{options.map(([option,text])=><option key={option} value={option}>{text}</option>)}</select></label>}
function normalizeSort(sort){const normalized=sort?.toUpperCase();return normalized==='TRENDING'||!normalized?'TRENDING_DESC':normalized}
