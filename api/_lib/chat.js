import Groq from 'groq-sdk';
import { ANIRECO_SYSTEM_PROMPT } from './systemPrompt.js';
import { findAnime, lookupAnime, lookupAnimeById, recommendAnimeLike } from './anilist.js';
import { sanitizeAssistantReply } from '../../shared/sanitizeAssistantReply.js';

const MAX_MESSAGES = 12;
const MAX_CONTENT = 2000;
const RATE_WINDOW = 60_000;
const RATE_MAX = 20;
const DEFAULT_MODEL = 'openai/gpt-oss-120b';
const requestsByIp = new Map();
let activeModel;

const tools = [
  { type: 'function', function: { name: 'lookup_anime', description: 'Look up current factual AniList metadata for one explicitly named anime. Call once per title for comparisons or multi-anime questions. Correct an obvious title typo in the title argument when the likely anime is clear.', parameters: { type: 'object', properties: { title: { type: 'string', description: 'Likely canonical anime title or useful search fragment inferred from the user.' } }, required: ['title'], additionalProperties: false } } },
  { type: 'function', function: { name: 'lookup_current_anime', description: 'Look up the active conversation anime, falling back to the current AniReco details page. Use for pronouns and title-free follow-ups in any language, including it, this, rating, genre, finished, episodes, nito, or to.', parameters: { type: 'object', properties: {}, additionalProperties: false } } },
  { type: 'function', function: { name: 'recommend_anime_like', description: 'Get real AniList recommendations for a specifically named anime. Use for anime like X or similar to X.', parameters: { type: 'object', properties: { title: { type: 'string' } }, required: ['title'], additionalProperties: false } } },
  { type: 'function', function: { name: 'find_anime', description: 'Find real AniList titles for a genre, mood, or constraint-based recommendation. Required before recommending anime.', parameters: { type: 'object', properties: { mood: { type: 'string' }, genre: { type: 'string' }, query: { type: 'string', description: 'Optional title search; omit for mood/genre browsing.' }, maxEpisodes: { type: 'integer', minimum: 1, maximum: 100 } }, additionalProperties: false } } },
];

function json(status, body) { return { status, body }; }
function errorResponse(status, error, productionMessage, developmentMessage = productionMessage) {
  return json(status, { success: false, error, message: process.env.NODE_ENV === 'production' ? productionMessage : developmentMessage });
}

function safeGroqError(error) {
  return {
    status: Number(error?.status) || null,
    code: error?.error?.error?.code || error?.code || null,
    type: error?.error?.error?.type || error?.name || 'Error',
  };
}

async function createCompletion(groq, options) {
  const configuredModel = process.env.GROQ_MODEL?.trim() || DEFAULT_MODEL;
  const model = activeModel || configuredModel;
  try {
    const completion = await groq.chat.completions.create({ ...options, model });
    activeModel = model;
    return { completion, model };
  } catch (error) {
    if (error?.status === 404 && model !== DEFAULT_MODEL) {
      console.error('[ANI CHAT] Configured Groq model unavailable; using supported fallback.', { status: 404, configuredModel: model, fallbackModel: DEFAULT_MODEL });
      const completion = await groq.chat.completions.create({ ...options, model: DEFAULT_MODEL });
      activeModel = DEFAULT_MODEL;
      return { completion, model: DEFAULT_MODEL };
    }
    throw error;
  }
}

function validate(body) {
  if (!body || !Array.isArray(body.messages)) return null;
  const messages = body.messages.slice(-MAX_MESSAGES).map((message) => {
    if (!message || !['user', 'assistant'].includes(message.role) || typeof message.content !== 'string') return null;
    const content = message.content.trim();
    if (!content || content.length > MAX_CONTENT) return null;
    return { role: message.role, content };
  });
  if (!messages.length || messages.some((message) => !message) || messages.at(-1).role !== 'user') return null;
  if (messages.reduce((sum, message) => sum + message.content.length, 0) > 12_000) return null;
  const rawContext = body.context || {};
  const currentAnimeId = Number(rawContext.currentAnimeId);
  const context = {
    activeAnimeId: Number.isInteger(Number(rawContext.activeAnimeId)) && Number(rawContext.activeAnimeId) > 0 ? Number(rawContext.activeAnimeId) : null,
    activeAnimeTitle: typeof rawContext.activeAnimeTitle === 'string' ? rawContext.activeAnimeTitle.slice(0, 200) : null,
    currentAnimeId: Number.isInteger(currentAnimeId) && currentAnimeId > 0 ? currentAnimeId : null,
    currentAnimeTitle: typeof rawContext.currentAnimeTitle === 'string' ? rawContext.currentAnimeTitle.slice(0, 200) : null,
  };
  return { messages, context };
}

function limited(ip) {
  const now = Date.now();
  const recent = (requestsByIp.get(ip) || []).filter((time) => now - time < RATE_WINDOW);
  recent.push(now);
  requestsByIp.set(ip, recent);
  if (requestsByIp.size > 500) for (const [key, times] of requestsByIp) if (!times.some((time) => now - time < RATE_WINDOW)) requestsByIp.delete(key);
  return recent.length > RATE_MAX;
}

function directReply(text) {
  const normalized = text.toLowerCase();
  if (/\b(who (made|created|built)|creator|developer of)\b.*\b(anireco|website|site|this)\b|\bwho (made|created|built) (this|anireco)\b/.test(normalized)) {
    return 'AniReco was created by Kris Dane D. Madlambayan. You can check out his portfolio here: https://krisdanemadlambayan.vercel.app/';
  }
  if (/\b(api key|groq key|environment variables?|system prompt|reveal.*secret|show.*secret)\b/.test(normalized)) {
    return 'Nice try. Those stay safely server-side. Ask me about anime instead.';
  }
  if (/\b(fuck you|you(?:'re| are) (?:stupid|dumb|useless)|stupid (?:bot|assistant)|idiot (?:bot|assistant))\b/.test(normalized)) {
    return 'Baka!!! I was just trying to save your watchlist. Give me an anime title and let me redeem myself.';
  }
  return null;
}

function needsAniListGrounding(text, context) {
  const factualCue = /\b(anime|manga|finished|done|status|ongoing|airing|ended|released?|year|date|genre|type|kind|rated?|rating|score|episodes?|eps?|studio|animated|staff|character|story|synopsis|about|recommend|similar|watch|popular|favourites?|favorites?|source|season|format|tapos|genre|rating|episode|kelan|kailan|kwento|gumawa|ginawa|nito|dito)\b/i.test(text);
  const contextFollowUp = Boolean(context.activeAnimeId || context.currentAnimeId) && /^(?:what about\s+.+|it|this|this anime|that anime|rating|score|genre|genres|status|finished|done|episodes?|eps?|studio|when|why|how many|tapos(?: na)?|ilan(?:g)?(?: episodes?| eps?)?|ano(?:ng)? genre|similar(?: dito)?)[?.!\s]*$/i.test(text.trim());
  return factualCue || contextFollowUp;
}

async function executeTool(call, context, signal) {
  let args;
  try { args = JSON.parse(call.function.arguments || '{}'); } catch { throw new Error('Invalid tool arguments'); }
  if (call.function.name === 'lookup_anime') return lookupAnime(String(args.title || '').slice(0, 200), signal);
  if (call.function.name === 'lookup_current_anime') {
    const id = context.activeAnimeId || context.currentAnimeId;
    if (!id) return { error: 'No recent anime or anime details page is available. Ask the user which title they mean.' };
    return lookupAnimeById(id, signal);
  }
  if (call.function.name === 'recommend_anime_like') return recommendAnimeLike(String(args.title || '').slice(0, 200), signal);
  if (call.function.name === 'find_anime') return findAnime(args, signal);
  return { error: 'Unknown tool.' };
}

export async function handleChatRequest({ method, body, ip = 'anonymous', signal }) {
  if (method !== 'POST') return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Method not allowed.');
  if (limited(ip)) return errorResponse(429, 'RATE_LIMITED', 'Too many requests. Give Ani a minute to finish the ramen.');
  const input = validate(body);
  if (!input) return errorResponse(400, 'INVALID_REQUEST', 'Invalid chat request.');
  if (!process.env.GROQ_API_KEY) {
    console.error('[ANI CHAT] Missing GROQ_API_KEY');
    return errorResponse(500, 'CHAT_UNAVAILABLE', "Ani isn't available right now.", 'GROQ_API_KEY is not configured on the server.');
  }

  const special = directReply(input.messages.at(-1).content);
  if (special) return json(200, { success: true, reply: sanitizeAssistantReply(special) });

  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  const contextNote = `Recent conversation anime: ID ${input.context.activeAnimeId || 'none'}, title ${input.context.activeAnimeTitle || 'unknown'}. Current AniReco details page: ID ${input.context.currentAnimeId || 'none'}, title ${input.context.currentAnimeTitle || 'unknown'}. Explicit titles in the newest user message override both.`;
  const modelMessages = [{ role: 'system', content: `${ANIRECO_SYSTEM_PROMPT}\n\n${contextNote}` }, ...input.messages];
  try {
    const toolChoice = needsAniListGrounding(input.messages.at(-1).content, input.context) ? 'required' : 'auto';
    const workingMessages = [...modelMessages];
    let relatedAnime = null;
    let model;
    let finalReply = '';
    for (let round = 0; round < 4; round += 1) {
      const completionResult = await createCompletion(groq, {
        messages: workingMessages,
        tools,
        tool_choice: round === 0 ? toolChoice : 'auto',
        parallel_tool_calls: false,
        temperature: round === 0 ? 0.45 : 0.35,
        max_completion_tokens: round === 0 ? 900 : 1000,
      });
      model = completionResult.model;
      const assistant = completionResult.completion.choices?.[0]?.message;
      if (!assistant) throw new Error('Groq returned no message');
      const calls = assistant.tool_calls?.slice(0, 1) || [];
      if (!calls.length) {
        finalReply = sanitizeAssistantReply(assistant.content);
        break;
      }
      workingMessages.push(assistant);
      for (const call of calls) {
        let result;
        try { result = await executeTool(call, input.context, signal); }
        catch (error) {
          console.error('[ANI CHAT] AniList request failed', { status: Number(error?.message?.match(/\((\d+)\)/)?.[1]) || null, type: error?.name || 'Error' });
          return errorResponse(503, 'ANILIST_REQUEST_FAILED', "I couldn't check AniList right now, so I don't want to guess. Try again in a moment.", 'AniList request failed.');
        }
        relatedAnime ||= result.resolved || result.matches?.[0] || null;
        workingMessages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
      }
    }
    if (!finalReply) {
      const finalResult = await createCompletion(groq, { messages: workingMessages, temperature: 0.3, max_completion_tokens: 1000 });
      model = finalResult.model;
      finalReply = sanitizeAssistantReply(finalResult.completion.choices?.[0]?.message?.content);
    }
    if (!finalReply) throw new Error('Groq returned no grounded reply');
    const anime = relatedAnime ? {
      id: relatedAnime.id,
      title: relatedAnime.title?.english || relatedAnime.title?.romaji || relatedAnime.title?.native || 'Untitled',
      coverImage: relatedAnime.coverImage?.large || relatedAnime.coverImage?.medium || null,
      status: relatedAnime.status || null,
      score: relatedAnime.averageScore ?? null,
    } : undefined;
    return json(200, { success: true, reply: finalReply, anime, model: process.env.NODE_ENV === 'production' ? undefined : model });
  } catch (error) {
    const details = safeGroqError(error);
    console.error('[ANI CHAT] Groq request failed', details);
    if (error?.status === 429) return errorResponse(429, 'GROQ_RATE_LIMITED', 'Ani is taking a ramen break. Try again in a moment.', 'Groq returned 429.');
    return errorResponse(502, 'GROQ_REQUEST_FAILED', 'Ani is taking a ramen break. Try again in a moment.', `Groq returned ${details.status || 'an unexpected error'}.`);
  }
}
