import { useEffect,useRef } from 'react';
import { Link,useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Brand from '../components/common/Brand';

export default function LandingPage(){
  const navigate=useNavigate();
  const landingRef=useRef(null);

  useEffect(()=>{
    const root=landingRef.current;
    if(!root)return;
    const finePointer=window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const compact=window.matchMedia('(max-width: 767px)').matches;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pointerFrame=0,scrollFrame=0,running=false;
    const introTimer=window.setTimeout(()=>root.classList.add('intro-complete'),1500);
    const target={x:0,y:0},current={x:0,y:0};
    const renderPointer=()=>{
      current.x+=(target.x-current.x)*.075;current.y+=(target.y-current.y)*.075;
      root.style.setProperty('--art-x',`${current.x*5}px`);root.style.setProperty('--art-y',`${current.y*3}px`);
      root.style.setProperty('--text-x',`${current.x*-2}px`);root.style.setProperty('--text-y',`${current.y*-1.5}px`);
      if(Math.abs(target.x-current.x)>.002||Math.abs(target.y-current.y)>.002){pointerFrame=window.requestAnimationFrame(renderPointer)}else running=false;
    };
    const move=event=>{if(!finePointer||reduced)return;target.x=event.clientX/window.innerWidth*2-1;target.y=event.clientY/window.innerHeight*2-1;if(!running){running=true;pointerFrame=window.requestAnimationFrame(renderPointer)}};
    const leave=()=>{target.x=0;target.y=0;if(!running){running=true;pointerFrame=window.requestAnimationFrame(renderPointer)}};
    const scroll=()=>{if(reduced||compact)return;window.cancelAnimationFrame(scrollFrame);scrollFrame=window.requestAnimationFrame(()=>{const progress=Math.min(window.scrollY/180,1);root.style.setProperty('--headline-scroll',`${progress*-20}px`);root.style.setProperty('--buttons-scroll',`${progress*-8}px`);root.style.setProperty('--hero-opacity',String(1-progress*.55));root.style.setProperty('--scroll-scale',String(1+progress*.018));root.style.setProperty('--scroll-shade',String(progress*.16))})};
    if(finePointer&&!reduced){window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerleave',leave)}if(!compact)window.addEventListener('scroll',scroll,{passive:true});
    return()=>{window.clearTimeout(introTimer);if(finePointer&&!reduced){window.removeEventListener('pointermove',move);window.removeEventListener('pointerleave',leave)}if(!compact)window.removeEventListener('scroll',scroll);window.cancelAnimationFrame(pointerFrame);window.cancelAnimationFrame(scrollFrame)};
  },[]);

  const enter=event=>{event.preventDefault();landingRef.current?.classList.add('leaving');window.setTimeout(()=>navigate('/explore'),560)};
  return <div className="landing" ref={landingRef}>
    <div className="landing-art" aria-hidden="true"><img src="/images/landing-bg.png" alt="" fetchPriority="high" decoding="async"/></div>
    <div className="landing-shade" aria-hidden="true"/><div className="landing-intro-dark" aria-hidden="true"/><div className="landing-ring-light" aria-hidden="true"/><div className="landing-horizon-light" aria-hidden="true"/><div className="landing-color-wash" aria-hidden="true"/><div className="landing-scroll-shade" aria-hidden="true"/>
    <div className="shooting-light" aria-hidden="true"/><div className="atmosphere-points" aria-hidden="true">{Array.from({length:5},(_,index)=><i key={index}/>)}</div>
    <header><Brand/></header>
    <main><div className="landing-copy"><h1><span className="hero-line-mask"><span className="hero-line">Find the anime</span></span><span className="hero-line-mask"><span className="hero-line">you didn't know</span></span><span className="hero-line-mask"><span className="hero-line gradient-text">you needed.</span></span></h1><div className="button-row"><a href="/explore" onClick={enter} className="btn primary">Get Started <ArrowRight/></a><Link to="/discover?sort=trending" className="btn secondary">Explore Trending <ArrowRight/></Link></div></div></main>
  </div>
}
