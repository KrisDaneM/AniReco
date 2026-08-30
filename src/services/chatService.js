export async function sendChatMessage(messages, context = {}, signal) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: messages.slice(-12), context }),
    signal,
  });
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    console.error('[ANI CHAT] /api/chat returned a non-JSON response', { status: response.status, contentType });
    throw new Error('The chat API is not available. Check the local API routing.');
  }
  const payload = await response.json().catch(() => null);
  if (!payload) throw new Error('The chat API returned an invalid response.');
  if (!response.ok || payload.success !== true) {
    console.error('[ANI CHAT] Request failed', { status: response.status, error: payload.error || 'UNKNOWN_ERROR' });
    throw new Error(payload.message || "Ani is taking a ramen break. Try again in a moment.");
  }
  if (typeof payload.reply !== 'string' || !payload.reply.trim()) throw new Error('Ani returned an empty response.');
  return payload;
}
