import { AlertCircle, Compass } from 'lucide-react';
export function CardSkeleton(){return <div className="card-skeleton"><div className="skeleton poster-skel"/><div className="skeleton line"/><div className="skeleton tiny"/></div>}
export function GridSkeleton({count=10}){return <div className="anime-grid">{Array.from({length:count},(_,i)=><CardSkeleton key={i}/>)}</div>}
export function ErrorState({message='Something went wrong.',retry}){return <div className="state"><AlertCircle/><h3>We lost the signal</h3><p>{message}</p>{retry&&<button className="btn secondary" onClick={retry}>Try again</button>}</div>}
export function EmptyState({title='Nothing here yet',text='Explore anime to get started.',action}){return <div className="state"><Compass/><h3>{title}</h3><p>{text}</p>{action}</div>}
