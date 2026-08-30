const prefix='anireco:v1:';
const read=(key,fallback)=>{try{const value=localStorage.getItem(prefix+key);return value?JSON.parse(value):fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(prefix+key,JSON.stringify(value));window.dispatchEvent(new CustomEvent('anireco:storage',{detail:{key}}))}catch{/* storage unavailable */}};
export const storage={
  getFavorites:()=>read('favorites',[]), setFavorites:v=>write('favorites',v),
  toggleFavorite(anime){const items=this.getFavorites();const exists=items.some(x=>x.id===anime.id);const next=exists?items.filter(x=>x.id!==anime.id):[{id:anime.id,title:anime.title,coverImage:anime.coverImage,averageScore:anime.averageScore,genres:anime.genres,format:anime.format},...items].slice(0,100);this.setFavorites(next);return !exists},
  getRecentlyViewed:()=>read('recentlyViewed',[]), addRecentlyViewed(anime){write('recentlyViewed',[{id:anime.id,title:anime.title,coverImage:anime.coverImage,averageScore:anime.averageScore,genres:anime.genres,format:anime.format},...this.getRecentlyViewed().filter(x=>x.id!==anime.id)].slice(0,20))},
  getMood:()=>read('selectedMood',null), setMood:v=>write('selectedMood',v),
  getRouletteHistory:()=>read('rouletteHistory',[]),
  setRouletteHistory:v=>write('rouletteHistory',v),
  addRouletteResult(anime){const item={id:anime.id,title:anime.title,coverImage:anime.coverImage};const next=[item,...this.getRouletteHistory().filter(x=>x.id!==anime.id)].slice(0,5);this.setRouletteHistory(next);return next},
  clearRouletteHistory:()=>write('rouletteHistory',[]),
  getMatchSelections:()=>read('matchSelections',[]), setMatchSelections:v=>write('matchSelections',v),
  getTasteProfile(){const media=[...this.getFavorites(),...this.getRecentlyViewed()];const counts={};media.forEach(a=>(a.genres||[]).forEach(g=>counts[g]=(counts[g]||0)+1));return Object.entries(counts).sort((a,b)=>b[1]-a[1])}
};
