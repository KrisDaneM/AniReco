import { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import ChatInput from './ChatInput';
import ChatMessage from './ChatMessage';
import { sendChatMessage } from '../../services/chatService';

const STORAGE_KEY = 'anireco-chat-history';
const GREETING = { id: 'greeting', role: 'assistant', content: "Yo! I'm Ani. Ask me about an anime, or tell me what you're in the mood for." };
const SUGGESTIONS = ['Is One Piece finished?', 'Recommend something dark', "What's Solo Leveling rated?", 'Give me a romance anime'];

function readHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(value) ? value.filter((item) => ['user', 'assistant'].includes(item?.role) && typeof item.content === 'string').slice(-20) : [];
  } catch { return []; }
}

export default function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(readHistory);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null), endRef = useRef(null), requestRef = useRef(null);
  const location = useLocation();
  const match = location.pathname.match(/^\/anime\/(\d+)/);

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20))); } catch { /* Chat still works when storage is unavailable. */ } }, [messages]);
  useEffect(() => { if (open) window.setTimeout(() => inputRef.current?.focus(), 80); }, [open]);
  useEffect(() => { if (open) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, loading, open]);
  useEffect(() => {
    const key = (event) => { if (event.key === 'Escape' && open) setOpen(false); };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); requestRef.current?.abort(); };
  }, [open]);

  async function submit(suggested) {
    const content = (suggested || input).trim();
    if (!content || loading) return;
    const userMessage = { id: crypto.randomUUID(), role: 'user', content };
    const next = [...messages, userMessage].slice(-20);
    setMessages(next); setInput(''); setLoading(true);
    const controller = new AbortController(); requestRef.current = controller;
    try {
      const history = next.map(({ role, content: text }) => ({ role, content: text })).slice(-12);
      const activeAnime = [...next].reverse().find((message) => message.role === 'assistant' && message.anime)?.anime;
      const result = await sendChatMessage(history, {
        activeAnimeId: activeAnime?.id || null,
        activeAnimeTitle: activeAnime?.title || null,
        currentAnimeId: match ? Number(match[1]) : null,
      }, controller.signal);
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'assistant', content: result.reply, anime: result.anime }].slice(-20));
    } catch (error) {
      if (error.name !== 'AbortError') setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'assistant', content: error.message }].slice(-20));
    } finally { if (requestRef.current === controller) { requestRef.current = null; setLoading(false); } }
  }

  function clearChat() { requestRef.current?.abort(); setMessages([]); setLoading(false); setInput(''); inputRef.current?.focus(); }

  return <div className={`chat-assistant ${open ? 'open' : ''}`}>
    {open && <section className="chat-panel" role="dialog" aria-modal="false" aria-label="AniReco Assistant">
      <header><div><strong>AniReco Assistant</strong><span>Ask me anything about anime.</span></div><button onClick={clearChat} aria-label="Clear chat" title="Clear chat"><Trash2/></button><button onClick={() => setOpen(false)} aria-label="Close AniReco Assistant"><X/></button></header>
      <div className="chat-log" aria-live="polite">
        <ChatMessage message={GREETING}/>
        {messages.map((message) => <ChatMessage key={message.id} message={message}/>)}
        {!messages.length && <div className="chat-suggestions">{SUGGESTIONS.map((suggestion) => <button key={suggestion} onClick={() => submit(suggestion)}>{suggestion}</button>)}</div>}
        {loading && <div className="chat-typing" aria-label="Ani is typing"><i/><i/><i/></div>}
        <div ref={endRef}/>
      </div>
      <ChatInput value={input} onChange={setInput} onSend={() => submit()} disabled={loading} inputRef={inputRef}/>
    </section>}
    <button className="chat-launcher" onClick={() => setOpen((value) => !value)} aria-label={open ? 'Close AniReco Assistant' : 'Open AniReco Assistant'} aria-expanded={open}><span className="chat-monogram" aria-hidden="true"><b>A</b><b>R</b></span></button>
  </div>;
}
