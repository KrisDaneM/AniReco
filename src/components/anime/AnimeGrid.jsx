import AnimeCard from './AnimeCard';
export default function AnimeGrid({anime=[],ranked=false,className='',showReleaseStatus=false}){return <div className={`anime-grid ${className}`.trim()}>{anime.map((a,i)=><AnimeCard key={a.id} anime={a} rank={ranked?i+1:null} showReleaseStatus={showReleaseStatus}/>)}</div>}
