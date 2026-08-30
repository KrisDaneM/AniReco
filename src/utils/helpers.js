export const animeTitle=a=>a?.title?.english||a?.title?.romaji||a?.title?.native||'Untitled anime';
export const statusLabel=s=>({RELEASING:'Ongoing',FINISHED:'Finished',NOT_YET_RELEASED:'Upcoming',CANCELLED:'Cancelled',HIATUS:'Hiatus'}[s]||s?.replaceAll('_',' ')||'Unknown');
export const formatLabel=s=>s?.replaceAll('_',' ')||'Unknown';
export const cleanText=s=>(s||'').replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,'').replace(/&quot;/g,'"').replace(/&#039;/g,"'").replace(/&amp;/g,'&').trim();
export const imageUrl=a=>a?.coverImage?.extraLarge||a?.coverImage?.large||a?.coverImage?.medium;
