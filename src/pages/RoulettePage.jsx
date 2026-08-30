import { useCallback,useEffect,useMemo,useRef,useState } from 'react';
import { ChevronDown,Dices,Eye,RotateCcw,Shuffle,SlidersHorizontal,Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Poster from '../components/common/Poster';
import { moods } from '../components/recommendation/MoodSelector';
import { getRouletteCandidates } from '../services/anilist';
import { storage } from '../storage/anirecoStorage';
import { animeTitle,cleanText,formatLabel,imageUrl,statusLabel } from '../utils/helpers';

const DEFAULTS={mood:'',genre:'',status:'',format:'',length:'',minimumScore:'',excludeFavorites:false};
const GENRES=['Action','Adventure','Comedy','Drama','Fantasy','Romance','Sci-Fi','Slice of Life','Sports','Supernatural','Mystery','Psychological','Thriller','Horror'];
const STATUSES=[['','Any Status'],['RELEASING','Ongoing'],['FINISHED','Finished'],['NOT_YET_RELEASED','Upcoming'],['HIATUS','Hiatus']];
const FORMATS=[['','Any Format'],['TV','TV'],['MOVIE','Movie'],['OVA','OVA'],['ONA','ONA'],['TV_SHORT','TV Short'],['SPECIAL','Special']];
const LENGTHS=[['','Any Length'],['quick','Quick Watch'],['short','Short'],['medium','Medium'],['long','Long']];
const SCORES=[['','Any Score'],['60','6.0+'],['70','7.0+'],['75','7.5+'],['80','8.0+'],['85','8.5+']];
const PRESETS={
  'Anything Goes':{},
  'Weekend Binge':{status:'FINISHED',length:'medium'},
  'Short & Great':{length:'short',minimumScore:'75'},
  'Finished Gem':{status:'FINISHED',minimumScore:'75'},
  'Hidden Gem':{minimumScore:'70'},
  'Movie Night':{format:'MOVIE',minimumScore:'70'},
  'Pure Chaos':{chaos:true}
};
const CHAOS_GENRES=['Action','Comedy','Drama','Fantasy','Romance','Sci-Fi','Mystery','Psychological','Sports','Supernatural'];
const CHAOS_FORMATS=['','TV','MOVIE','OVA','ONA'];
const CHAOS_STATUSES=['','FINISHED','RELEASING'];
const CHAOS_SCORES=['','60','70','75'];
const SPIN_MESSAGES=['Scanning the anime universe…','Shuffling your watchlist destiny…','Consulting the AniList gods…','This might ruin your sleep schedule…'];
const pick=list=>list[Math.floor(Math.random()*list.length)];
const lengthMatch=(anime,length)=>!length||(length==='quick'?(anime.format==='MOVIE'||(anime.episodes&&anime.episodes<=6)):length==='short'?(anime.episodes>=1&&anime.episodes<=13):length==='medium'?(anime.episodes>=14&&anime.episodes<=26):anime.episodes>=27);

function makeChaos(){return {...DEFAULTS,genre:pick(CHAOS_GENRES),format:pick(CHAOS_FORMATS),status:pick(CHAOS_STATUSES),minimumScore:pick(CHAOS_SCORES)};}
function rulesText(filters){const mood=moods.find(item=>item.id===filters.mood);const parts=[mood?.label,filters.genre,filters.status?statusLabel(filters.status):null,filters.format?formatLabel(filters.format):null,filters.length?LENGTHS.find(x=>x[0]===filters.length)?.[1]:null,filters.minimumScore?`${Number(filters.minimumScore)/10}+`:null].filter(Boolean);return parts.length?parts.join(' • ').toUpperCase():'ANYTHING GOES';}
function whyText(filters){const summary=rulesText(filters).toLowerCase();return summary==='anything goes'?'Randomly selected from a broad, quality-focused AniList candidate pool.':`Randomly selected from real AniList anime matching ${summary}.`;}

export default function RoulettePage(){
  const [filters,setFilters]=useState(DEFAULTS),[chaos,setChaos]=useState(false),[chaosRules,setChaosRules]=useState(null),[filtersOpen,setFiltersOpen]=useState(false);
  const [state,setState]=useState('idle'),[candidates,setCandidates]=useState([]),[sequence,setSequence]=useState([]),[selectedDisplayIndex,setSelectedDisplayIndex]=useState(-1),[winner,setWinner]=useState(null),[error,setError]=useState(''),[history,setHistory]=useState(()=>storage.getRouletteHistory()),[whyOpen,setWhyOpen]=useState(false);
  const viewportRef=useRef(null),trackRef=useRef(null),winnerRef=useRef(null),requestRef=useRef(0),controllerRef=useRef(null),animationRef=useRef(null),spinSessionRef=useRef(null),cacheRef=useRef({key:'',items:[]});
  const busy=['loading','spinning','slowing'].includes(state),effectiveFilters=chaosRules||filters;
  const summary=useMemo(()=>rulesText(chaos?chaosRules||filters:filters),[chaos,chaosRules,filters]);

  const change=(key,value)=>{if(busy)return;setChaos(false);setChaosRules(null);setFilters(current=>({...current,[key]:value}));setWinner(null);setError('');};
  const reset=()=>{if(busy)return;setFilters(DEFAULTS);setChaos(false);setChaosRules(null);setWinner(null);setError('');};
  const preset=(name)=>{if(busy)return;if(name==='Pure Chaos'){setChaos(true);setChaosRules(null);setWinner(null);return}setChaos(false);setChaosRules(null);setFilters({...DEFAULTS,...PRESETS[name]});setWinner(null);setError('');};

  const fetchPool=useCallback(async(activeFilters,force=false)=>{
    const mood=moods.find(item=>item.id===activeFilters.mood);
    const key=JSON.stringify(activeFilters);
    if(!force&&cacheRef.current.key===key&&cacheRef.current.items.length>=5)return cacheRef.current.items;
    controllerRef.current?.abort();const controller=new AbortController();controllerRef.current=controller;const requestId=++requestRef.current;
    const sorts=['POPULARITY_DESC','TRENDING_DESC','SCORE_DESC'];
    const page=Math.floor(Math.random()*5)+1;
    const data=await getRouletteCandidates({moodGenres:mood?.genres||[],genre:activeFilters.genre,status:activeFilters.status,format:activeFilters.format,minimumScore:Number(activeFilters.minimumScore)||undefined,page,perPage:35,sort:pick(sorts)},controller.signal);
    if(requestId!==requestRef.current)throw new DOMException('Stale request','AbortError');
    const favoriteIds=activeFilters.excludeFavorites?new Set(storage.getFavorites().map(item=>item.id)):null;
    const items=data.media.filter(anime=>imageUrl(anime)&&lengthMatch(anime,activeFilters.length)&&(!favoriteIds||!favoriteIds.has(anime.id)));
    cacheRef.current={key,items};setCandidates(items);return items;
  },[]);

  const animate=useCallback((items,selected,winnerIndex)=>{
    const loops=window.innerWidth<600?4:5,run=Array.from({length:loops},()=>items).flat();
    const target=run.length-items.length+winnerIndex;
    spinSessionRef.current={winner:selected,winnerIndex,targetDisplayIndex:target,sequence:run};
    setSequence(run);setSelectedDisplayIndex(target);setState('spinning');setWhyOpen(false);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const session=spinSessionRef.current,track=trackRef.current,viewport=viewportRef.current;
      const targetCard=track?.querySelector(`[data-display-index="${session?.targetDisplayIndex}"]`),startCard=track?.querySelector('[data-display-index="1"]');
      if(!session||session.winner.id!==selected.id||!track||!viewport||!targetCard||!startCard)return;
      track.style.transform='translate3d(0,0,0)';
      const viewportRect=viewport.getBoundingClientRect(),viewportCenter=viewportRect.left+viewportRect.width/2;
      const cardCenter=card=>{const rect=card.getBoundingClientRect();return rect.left+rect.width/2};
      const start=viewportCenter-cardCenter(startCard),end=viewportCenter-cardCenter(targetCard);
      track.style.transform=`translate3d(${start}px,0,0)`;
      const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches,duration=reduced?450:3400;
      const earlyDistance=Math.min(900,Math.abs(end-start)*.28);
      animationRef.current=track.animate([{transform:`translate3d(${start}px,0,0)`,offset:0},{transform:`translate3d(${start-earlyDistance}px,0,0)`,offset:.16},{transform:`translate3d(${end}px,0,0)`,offset:1}],{duration,easing:'cubic-bezier(.12,.72,.12,1)',fill:'forwards'});
      if(!reduced)window.setTimeout(()=>setState('slowing'),1700);
      animationRef.current.onfinish=()=>{
        const locked=spinSessionRef.current;if(!locked||locked.winner.id!==selected.id)return;
        track.style.transform=`translate3d(${end}px,0,0)`;animationRef.current?.cancel();
        const visualCard=[...track.querySelectorAll('[data-anime-id]')].reduce((closest,card)=>Math.abs(card.getBoundingClientRect().left+card.offsetWidth/2-(viewport.getBoundingClientRect().left+viewport.clientWidth/2))<Math.abs(closest.getBoundingClientRect().left+closest.offsetWidth/2-(viewport.getBoundingClientRect().left+viewport.clientWidth/2))?card:closest,targetCard);
        const visualId=Number(visualCard.dataset.animeId);
        if(visualId!==locked.winner.id)console.error('[Anime Roulette] Winner alignment mismatch',{expectedId:locked.winner.id,visualId});
        setWinner(locked.winner);setState('selected');setHistory(storage.addRouletteResult(locked.winner));window.setTimeout(()=>winnerRef.current?.focus(),80);
      };
    }));
  },[]);

  const spin=async(force=false)=>{
    if(busy)return;setError('');setWinner(null);setState('loading');
    const active=chaos?makeChaos():filters;if(chaos)setChaosRules(active);
    try{
      const pool=await fetchPool(active,force);
      if(!pool.length){setState('empty');return;}
      const recent=new Set(storage.getRouletteHistory().map(item=>item.id));let eligible=pool.filter(item=>!recent.has(item.id));if(!eligible.length)eligible=pool.filter(item=>item.id!==winner?.id);if(!eligible.length)eligible=pool;
      const selected=pick(eligible),winnerIndex=pool.findIndex(item=>item.id===selected.id);
      animate(pool,selected,winnerIndex);
    }catch(fetchError){if(fetchError.name!=='AbortError'){setError("Couldn't load the roulette right now.");setState('error');}}
  };

  useEffect(()=>()=>{controllerRef.current?.abort();animationRef.current?.cancel();requestRef.current+=1},[]);
  useEffect(()=>{if(state!=='selected')return;const viewport=viewportRef.current,track=trackRef.current;const recenter=()=>{const target=track?.querySelector(`[data-display-index="${spinSessionRef.current?.targetDisplayIndex}"]`);if(!viewport||!track||!target)return;track.style.transform='translate3d(0,0,0)';const viewportRect=viewport.getBoundingClientRect(),targetRect=target.getBoundingClientRect();track.style.transform=`translate3d(${viewportRect.left+viewportRect.width/2-(targetRect.left+targetRect.width/2)}px,0,0)`};const observer=new ResizeObserver(recenter);observer.observe(viewport);recenter();return()=>observer.disconnect()},[state,sequence]);

  return <div className={`page roulette-page phase-${state}`}>
    <header className="roulette-header"><span className="eyebrow">FEELING LUCKY?</span><h1>Anime Roulette</h1><p>Set a few preferences — or leave everything random — and let AniReco choose your next anime.</p></header>
    <div className="roulette-presets" aria-label="Quick presets">{Object.keys(PRESETS).map(name=><button key={name} className={chaos&&name==='Pure Chaos'?'active':''} onClick={()=>preset(name)} disabled={busy}>{name}</button>)}</div>
    <div className="roulette-layout">
      <aside className={`roulette-rules ${filtersOpen?'open':''}`} aria-disabled={busy}><button className="mobile-filter-toggle" onClick={()=>setFiltersOpen(open=>!open)} aria-expanded={filtersOpen}><SlidersHorizontal/> Your Rules <ChevronDown/></button><div className="rules-content"><div className="rules-heading"><div><small>YOUR RULES</small><strong>{summary}</strong></div><button onClick={reset} disabled={busy}><RotateCcw/> Reset</button></div><div className="roulette-fields">
        <Select label="Mood" value={filters.mood} onChange={value=>change('mood',value)} options={[['','Any Mood'],...moods.filter(item=>item.id!=='surprise').map(item=>[item.id,item.label])]} disabled={busy}/>
        <Select label="Genre" value={filters.genre} onChange={value=>change('genre',value)} options={[['','Any Genre'],...GENRES.map(value=>[value,value])]} disabled={busy}/>
        <Select label="Status" value={filters.status} onChange={value=>change('status',value)} options={STATUSES} disabled={busy}/>
        <Select label="Format" value={filters.format} onChange={value=>change('format',value)} options={FORMATS} disabled={busy}/>
        <Select label="Length" value={filters.length} onChange={value=>change('length',value)} options={LENGTHS} disabled={busy}/>
        <Select label="Minimum Score" value={filters.minimumScore} onChange={value=>change('minimumScore',value)} options={SCORES} disabled={busy}/>
      </div><label className="roulette-check"><input type="checkbox" checked={filters.excludeFavorites} onChange={event=>change('excludeFavorites',event.target.checked)} disabled={busy}/><span>Exclude Favorites</span></label></div></aside>
      <main className="roulette-stage">
        <div className="stage-heading"><div><small>ROULETTE</small><strong>{state==='loading'?'Preparing real AniList picks':state==='spinning'||state==='slowing'?pick(SPIN_MESSAGES):winner?'The roulette has spoken':candidates.length?`${candidates.length} candidates ready`:'Your next anime is waiting'}</strong></div><span>{summary}</span></div>
        <div className="roulette-viewport" ref={viewportRef}><ChevronDown className="roulette-arrow" aria-hidden="true"/><div className="speed-lines" aria-hidden="true"/><div className="roulette-track" ref={trackRef}>{sequence.length?sequence.map((anime,index)=><RouletteCard anime={anime} index={index} key={`${anime.id}-${index}`} selected={state==='selected'&&index===selectedDisplayIndex}/>):state==='loading'?Array.from({length:5},(_,index)=><div className="roulette-card roulette-skeleton" key={index}><i/><span/></div>):<IdleCards/>}</div></div>
        <div className="roulette-feedback" aria-live="polite">{state==='empty'?<><strong>No anime matched those rules.</strong><span>Try loosening one of your filters.</span><button onClick={reset}>Reset Filters</button></>:state==='error'?<><strong>{error}</strong><button onClick={()=>spin(true)}>Try Again</button></>:null}</div>
        <button className="roulette-spin btn primary" onClick={()=>spin(false)} disabled={busy}>{state==='loading'?<><Shuffle/> PREPARING…</>:state==='spinning'||state==='slowing'?<><Dices/> CHOOSING…</>:winner?<><Shuffle/> SPIN AGAIN</>:<><Dices/> SPIN THE ROULETTE</>}</button>
      </main>
    </div>
    {chaosRules&&<section className="chaos-summary"><small>PURE CHAOS CHOSE</small><strong>{rulesText(chaosRules)}</strong></section>}
    {winner&&<Result anime={winner} filters={effectiveFilters} whyOpen={whyOpen} setWhyOpen={setWhyOpen} winnerRef={winnerRef} spin={()=>spin(false)} changeFilters={()=>{setFiltersOpen(true);document.querySelector('.roulette-rules')?.scrollIntoView({behavior:'smooth'})}}/>}
    {history.length>1&&<History items={history} clear={()=>{storage.clearRouletteHistory();setHistory([])}}/>}
    <div className="sr-only" aria-live="polite">{winner?`Anime selected: ${animeTitle(winner)}`:''}</div>
  </div>
}

function Select({label,value,onChange,options,disabled}){return <label><span>{label}</span><select value={value} onChange={event=>onChange(event.target.value)} disabled={disabled}>{options.map(([option,labelText])=><option key={option} value={option}>{labelText}</option>)}</select></label>}
function RouletteCard({anime,index,selected}){return <div className={`roulette-card ${selected?'winner':''}`} data-anime-id={anime.id} data-display-index={index}><Poster src={imageUrl(anime)} alt=""/><strong>{animeTitle(anime)}</strong></div>}
function IdleCards(){return Array.from({length:5},(_,index)=><div className="roulette-card idle" key={index}><div><Dices/></div><strong>{index===2?'Ready to roll':'AniReco pick'}</strong></div>)}
function Result({anime,filters,whyOpen,setWhyOpen,winnerRef,spin,changeFilters}){const score=anime.averageScore?`${(anime.averageScore/10).toFixed(1)}/10`:'N/A';return <section className="roulette-result" ref={winnerRef} tabIndex="-1"><div className="result-poster"><Poster src={imageUrl(anime)} alt={`${animeTitle(anime)} poster`}/></div><div className="result-copy"><small>YOUR NEXT ANIME</small><h2>{animeTitle(anime)}</h2><p className="result-genres">{anime.genres?.slice(0,3).join(' • ')||'Genre unavailable'}</p><div className="result-facts"><span>{statusLabel(anime.status)}</span><span>{anime.episodes?`${anime.episodes} Episodes`:formatLabel(anime.format)}</span><span>{score}</span>{anime.seasonYear&&<span>{anime.seasonYear}</span>}</div><p className="result-description">{cleanText(anime.description)||'Open the anime details to learn more about this pick.'}</p><div className="button-row"><Link className="btn primary" to={`/anime/${anime.id}`}><Eye/> View Details</Link><button className="btn secondary" onClick={spin}><Shuffle/> Spin Again</button><button className="text-action" onClick={changeFilters}>Change Filters</button></div><button className="why-toggle" onClick={()=>setWhyOpen(open=>!open)} aria-expanded={whyOpen}>Why this pick?</button>{whyOpen&&<p className="why-copy">{whyText(filters)}</p>}</div></section>}
function History({items,clear}){return <section className="roulette-history"><div><small>RECENT ROLLS</small><button onClick={clear}><Trash2/> Clear</button></div><div>{items.map(anime=><Link to={`/anime/${anime.id}`} key={anime.id}><Poster src={imageUrl(anime)} alt=""/><span>{animeTitle(anime)}</span></Link>)}</div></section>}
