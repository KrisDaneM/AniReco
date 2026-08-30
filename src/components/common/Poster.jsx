import { useState } from 'react';
import { ImageOff } from 'lucide-react';
export default function Poster({src,alt,className='',loading='lazy'}){const [bad,setBad]=useState(!src);return <div className={`poster ${className}`}>{!bad?<img src={src} alt={alt} loading={loading} onError={()=>setBad(true)}/>:<div className="image-fallback"><ImageOff/><span>AniReco</span></div>}</div>}
