import { Link } from 'react-router-dom';
import Poster from '../common/Poster';
import { statusLabel } from '../../utils/helpers';
import { sanitizeAssistantReply } from '../../../shared/sanitizeAssistantReply';

function LinkedText({ text }) {
  const parts = text.split(/(https?:\/\/[^\s]+)/g);
  return parts.map((part, index) => /^https?:\/\//.test(part)
    ? <a key={index} href={part} target="_blank" rel="noopener noreferrer">{part}</a>
    : <span key={index}>{part}</span>);
}

export default function ChatMessage({ message }) {
  const score = message.anime?.score != null ? `${(message.anime.score / 10).toFixed(1)}/10` : null;
  const content = message.role === 'assistant' ? sanitizeAssistantReply(message.content) : message.content;
  return <article className={`chat-message ${message.role}`}>
    <div className="chat-bubble"><LinkedText text={content}/></div>
    {message.role === 'assistant' && message.anime && <Link className="chat-anime-preview" to={`/anime/${message.anime.id}`}>
      <Poster src={message.anime.coverImage} alt=""/>
      <span><strong>{message.anime.title}</strong><small>{[statusLabel(message.anime.status), score].filter(Boolean).join(' · ')}</small><em>View details →</em></span>
    </Link>}
  </article>;
}
