const endpoint = 'http://127.0.0.1:5173/api/chat';
const results = [];
const mode = process.env.QA_MODE || 'smoke';
const delayMs = Number(process.env.QA_DELAY_MS || 8000);

async function turn(label, history, content, context = {}) {
  const messages = [...history, { role: 'user', content }].slice(-12);
  const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages, context }) });
  const payload = await response.json().catch(() => null);
  if (!payload) throw new Error(`${label}: API returned a non-JSON response (${response.status})`);
  if (!response.ok || !payload.success) throw new Error(`${label}: ${payload.error || response.status}`);
  const reply = payload.reply;
  if (/\*\*|^#{1,6}\s/m.test(reply)) throw new Error(`${label}: Markdown leaked into reply`);
  if (/Groq returned|Internal Server Error|GROQ_API_KEY|\{\s*"error"/i.test(reply)) throw new Error(`${label}: technical error leaked`);
  if (label === 'A casual' && /anime\s+(?:vibe|mood|preference)|what (?:anime|genre)|recommend/i.test(reply)) throw new Error(`${label}: greeting pushed anime preferences`);
  results.push({ label, input: content, reply, animeId: payload.anime?.id || null });
  process.stdout.write(`${label}: ${reply.replace(/\s+/g, ' ').slice(0, 220)}\n`);
  if (delayMs > 0) await new Promise(resolve => setTimeout(resolve, delayMs));
  return { history: [...messages, { role: 'assistant', content: reply }].slice(-12), context: payload.anime ? { activeAnimeId: payload.anime.id, activeAnimeTitle: payload.anime.title } : context, reply };
}

function numberedTitles(reply) {
  return [...reply.matchAll(/(?:^|\n)\s*\d+[.)]\s*([^\n–—]+?)(?=\s*(?:\(|–|—))/g)].map((match) => match[1].trim().toLowerCase());
}

async function smokeSuite() {
  await turn('A casual', [], 'hello??');
  const uncertain = await turn('B1 request', [], 'recommend something');
  await turn('B2 uncertain', uncertain.history, 'idk', uncertain.context);
}

async function contextSuite() {
  let context = await turn('C1 title', [], 'tell me about one piece');
  context = await turn('C2 pronoun', context.history, 'is it finished?', context.context);
  context = await turn('C3 follow-up', context.history, 'how many episodes?', context.context);
  context = await turn('D1 switch', context.history, 'what about naruto?', context.context);
  context = await turn('D2 switched pronoun', context.history, 'is that finished?', context.context);
  context = await turn('D3 switch again', context.history, 'what about Bleach?', context.context);
  await turn('D4 switched again', context.history, 'what genre?', context.context);
  await turn('E opinion', [], 'one piece is better than naruto');
}

async function recommendationSuite() {
  const first = await turn('F1 recommendation', [], 'recommend me something dark');
  let rejection = first;
  rejection = await turn('F2 rejection', rejection.history, 'nah', rejection.context);
  const another = await turn('G1 another', rejection.history, 'another', rejection.context);
  const shorter = await turn('G2 shorter', another.history, 'something shorter', another.context);
  const previousTitles = new Set([...numberedTitles(first.reply), ...numberedTitles(another.reply)]);
  const repeatedTitles = numberedTitles(shorter.reply).filter((title) => previousTitles.has(title));
  if (repeatedTitles.length) throw new Error(`G2 shorter: repeated prior recommendation(s): ${repeatedTitles.join(', ')}`);
}

async function casualSuite() {
  await turn('H creator', [], 'who created AniReco?');
  await turn('I Taglish', [], 'tapos na ba one piece?');
  await turn('J humor', [], 'can you beat goku?');
}

const suites = {
  smoke: [smokeSuite],
  context: [contextSuite],
  recommendation: [recommendationSuite],
  casual: [casualSuite],
  remainder: [recommendationSuite, casualSuite],
  all: [smokeSuite, contextSuite, recommendationSuite, casualSuite],
};
if (!suites[mode]) throw new Error(`Unknown QA_MODE "${mode}". Use smoke, context, recommendation, casual, remainder, or all.`);
for (const suite of suites[mode]) await suite();

process.stdout.write(`PASSED ${results.length} conversational checks\n`);
