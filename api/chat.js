import { handleChatRequest } from './_lib/chat.js';

export default async function handler(req, res) {
  try {
    const forwarded = req.headers['x-forwarded-for'];
    const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]) || req.socket?.remoteAddress || 'anonymous';
    const result = await handleChatRequest({ method: req.method, body: req.body, ip });
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error('[ANI CHAT] /api/chat handler error', { type: error?.name || 'Error' });
    return res.status(500).json({ success: false, error: 'HANDLER_ERROR', message: "Ani isn't available right now." });
  }
}
