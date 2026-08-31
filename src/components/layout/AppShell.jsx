import { useState } from 'react';
import { NavLink,Outlet,useNavigate } from 'react-router-dom';
import { Compass,Dices,Heart,ScanSearch,Columns2,Smile,Menu,X,Home } from 'lucide-react';
import Brand from '../common/Brand';
import SearchBox from '../common/SearchBox';
import ChatAssistant from '../chat/ChatAssistant';
import { storage } from '../../storage/anirecoStorage';

const nav=[['/explore','Explore',Home],['/discover','Discover',Compass],['/for-you','For You',Heart],['/mood','Mood Finder',Smile],['/roulette','Anime Roulette',Dices],['/match','Anime Match',ScanSearch],['/compare','Compare',Columns2]];

export default function AppShell(){
  const [menu,setMenu]=useState(false),navigate=useNavigate(),mood=storage.getMood(),taste=storage.getTasteProfile()[0]?.[0];
  return <div className="app-shell">
    <aside className="sidebar"><Brand/><nav>{nav.map(([to,label,Icon])=><NavLink key={to} to={to} aria-label={label} title={label}><Icon/><span>{label}</span></NavLink>)}</nav><div className="side-spacer"/><div className="insight"><small>TODAY'S VIBE</small><strong>{mood?.label||'Find your mood'}</strong><button onClick={()=>navigate('/mood')}>Change mood →</button></div><div className="insight"><small>QUICK INSIGHT</small>{taste?<><span>Your taste leans toward</span><strong>{taste.toUpperCase()}</strong></>:<span>Start exploring to discover your taste.</span>}</div><p className="sidebar-tagline">Find your next obsession.</p></aside>
    <header className="mobile-header"><Brand to="/explore"/><SearchBox compact/><button className="icon-btn" onClick={()=>setMenu(true)} aria-label="Open menu"><Menu/></button></header>
    {menu&&<div className="mobile-menu" role="dialog" aria-modal="true"><button className="close" onClick={()=>setMenu(false)} aria-label="Close menu"><X/></button><Brand/><nav>{nav.map(([to,label,Icon])=><NavLink key={to} to={to} onClick={()=>setMenu(false)}><Icon/><span>{label}</span></NavLink>)}</nav></div>}
    <main className="app-main"><Outlet/></main>
    <nav className="bottom-nav">{nav.slice(0,5).map(([to,label,Icon])=><NavLink key={to} to={to}><Icon/><span>{label.replace(' Finder','').replace('Anime ','')}</span></NavLink>)}</nav>
    <ChatAssistant/>
  </div>
}
