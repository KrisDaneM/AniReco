import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Heart, Play, Star, Users, Clock, Calendar, ChevronLeft, X } from 'lucide-react';
import { useAniList } from '../hooks/useAniList';
import { getAnimeDetails } from '../services/anilist';
import { storage } from '../storage/anirecoStorage';
import { cleanText, imageUrl, statusLabel, formatLabel } from '../utils/helpers';
import Poster from '../components/common/Poster';
import AnimeCard from '../components/anime/AnimeCard';
import { ErrorState } from '../components/common/States';
import { SEO } from '../components/common/SEO';

export default function AnimeDetailsPage() {
  const { id } = useParams();
  const { data: anime, loading, error } = useAniList(signal => getAnimeDetails(id, signal), [id]);
  const [tab, setTab] = useState('Overview');
  const [favorite, setFavorite] = useState(false);
  const [trailer, setTrailer] = useState(false);

  useEffect(() => {
    if (anime) {
      storage.addRecentlyViewed(anime);
      setFavorite(storage.getFavorites().some(item => item.id === anime.id));
    }
  }, [anime]);

  if (loading) return <><SEO title="Anime Details | AniReco" description="Explore anime details, characters, staff, related titles, and recommendations on AniReco." path={`/anime/${id}`}/><div className="details-loading skeleton"/></>;
  if (error || !anime) return <><SEO title="Anime Not Found | AniReco" description="This anime could not be loaded on AniReco." path={`/anime/${id}`} robots="noindex, follow"/><div className="page"><ErrorState message={error}/></div></>;

  const title = anime.title?.english || anime.title?.romaji || anime.title?.native || 'AniReco';
  const seoDescription = `Explore ${title} on AniReco. See its rating, genres, status, episodes, characters, staff, related anime, and recommendations.`;
  const tabs = ['Overview', 'Characters', 'Staff', 'Related', 'Recommendations'];
  return <div className="details-page">
    <SEO title={`${title} | AniReco`} description={seoDescription} path={`/anime/${anime.id}`} image={anime.bannerImage || imageUrl(anime)} imageAlt={`${title} anime artwork`} type="article"/>
    <section className="detail-hero" style={{ '--banner': anime.bannerImage ? `url(${anime.bannerImage})` : 'none', '--cover': anime.coverImage?.color || '#10172d' }}>
      <Link className="back" to="/explore"><ChevronLeft/> Back</Link>
      <div className="detail-layout"><Poster src={imageUrl(anime)} alt={`${title} anime poster`} loading="eager"/><div className="detail-copy">
        <small>{anime.title.native}</small><h1>{title}</h1>
        <div className="facts"><span>{formatLabel(anime.format)}</span>{anime.seasonYear && <span><Calendar/>{anime.seasonYear}</span>}{anime.episodes && <span>{anime.episodes} episodes</span>}{anime.duration && <span><Clock/>{anime.duration}m</span>}</div>
        <div className="score-row">{anime.averageScore && <div><Star fill="currentColor"/><strong>{(anime.averageScore / 10).toFixed(1)}</strong><small>AniList score</small></div>}<div><Users/><strong>{anime.popularity?.toLocaleString()}</strong><small>Popularity</small></div></div>
        <p>{cleanText(anime.description) || 'No synopsis is currently available.'}</p><div className="chips">{anime.genres?.map(genre => <span key={genre}>{genre}</span>)}</div>
        <div className="button-row">{anime.trailer?.site === 'youtube' && <button className="btn primary" onClick={() => setTrailer(true)}><Play/>Watch Trailer</button>}<button className={`btn secondary ${favorite ? 'favorite' : ''}`} onClick={() => setFavorite(storage.toggleFavorite(anime))}><Heart fill={favorite ? 'currentColor' : 'none'}/>{favorite ? 'Favorited' : 'Favorite'}</button></div>
      </div></div>
    </section>
    <div className="detail-body"><div className="tabs">{tabs.map(name => <button key={name} className={tab === name ? 'active' : ''} onClick={() => setTab(name)}>{name}</button>)}</div><div className="tab-content" key={tab}>{tab === 'Overview' && <Overview anime={anime}/>} {tab === 'Characters' && <People edges={anime.characters.edges}/>} {tab === 'Staff' && <People edges={anime.staff.edges} staff/>} {tab === 'Related' && <CardRow data={anime.relations.edges.map(item => item.node)}/>} {tab === 'Recommendations' && <CardRow data={anime.recommendations.nodes.map(item => item.mediaRecommendation).filter(Boolean)}/>}</div></div>
    {trailer && <div className="modal-backdrop"><div className="trailer-modal"><button className="close" onClick={() => setTrailer(false)}><X/></button><iframe src={`https://www.youtube-nocookie.com/embed/${anime.trailer.id}?autoplay=1`} title={`${title} trailer`} allow="autoplay; encrypted-media" allowFullScreen/></div></div>}
  </div>;
}

function Overview({ anime }) {
  const rows = [['Status', statusLabel(anime.status)], ['Season', anime.season && `${anime.season} ${anime.seasonYear || ''}`], ['Source', formatLabel(anime.source)], ['Studio', anime.studios.nodes.map(item => item.name).join(', ') || 'Unknown'], ['Format', formatLabel(anime.format)]];
  return <div className="overview-grid"><div className="metadata">{rows.map(([key, value]) => <div key={key}><span>{key}</span><strong>{value || 'Unknown'}</strong></div>)}</div><div className="themes"><h3>Themes & tags</h3><div className="chips">{anime.tags.filter(item => !item.isMediaSpoiler).slice(0, 12).map(item => <span key={item.id}>{item.name} · {item.rank}%</span>)}</div></div></div>;
}

function People({ edges, staff = false }) {
  return <div className="people-grid">{edges.map(({ node, role }) => <div key={node.id}><Poster src={node.image?.large} alt={`${node.name.full} portrait`}/><span><strong>{node.name.full}</strong><small>{staff ? role : role?.replaceAll('_', ' ')}</small></span></div>)}</div>;
}

function CardRow({ data }) {
  return data.length ? <div className="anime-grid">{data.map(item => <AnimeCard key={item.id} anime={item}/>)}</div> : <p className="muted">AniList has no entries for this section yet.</p>;
}
