import { Send } from 'lucide-react';

export default function ChatInput({ value, onChange, onSend, disabled, inputRef }) {
  const keyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); onSend(); }
  };
  return <div className="chat-input-row">
    <label className="sr-only" htmlFor="anireco-chat-input">Ask Ani about anime</label>
    <textarea id="anireco-chat-input" ref={inputRef} rows="1" value={value} onChange={(event) => onChange(event.target.value)} onKeyDown={keyDown} placeholder="Ask about an anime..." maxLength="2000" disabled={disabled}/>
    <button type="button" onClick={onSend} disabled={disabled || !value.trim()} aria-label="Send message"><Send/></button>
  </div>;
}
