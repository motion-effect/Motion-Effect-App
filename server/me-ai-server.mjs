/**
 * Motion Effect — ME AI secure Gemini proxy
 * Node.js 20+; run with: GEMINI_API_KEY=... node server/me-ai-server.mjs
 * Keep GEMINI_API_KEY on the server. Never put it in www/ or the Android APK.
 */
import http from 'node:http';

const PORT = Number(process.env.PORT || 8787);
const API_KEY = process.env.GEMINI_API_KEY || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
const SYSTEM_INSTRUCTION = process.env.ME_AI_SYSTEM_INSTRUCTION ||
  'You are ME AI, the helpful, honest and capable assistant inside Motion Effect. Reply in the user\'s language. Be clear, friendly and practical. Help with everyday conversation, learning, coding, debugging and creative video workflows. Do not claim to have performed actions you have not performed. If uncertain, say so.';

function send(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 12 * 1024 * 1024) {
        reject(new Error('Request too large (12 MB maximum).'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch { reject(new Error('Invalid JSON request.')); }
    });
    req.on('error', reject);
  });
}

function buildContents(messages, message, attachment) {
  const contents = (Array.isArray(messages) ? messages : []).slice(-30).map(item => ({
    role: item.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(item.content || '').slice(0, 30000) }]
  }));
  const parts = [{ text: String(message || '').slice(0, 30000) }];
  if (attachment?.text) parts.push({ text: `Attached text file (${String(attachment.name || 'file').slice(0,120)}):\n${String(attachment.text).slice(0,40000)}` });
  if (attachment?.data && String(attachment.mimeType || '').startsWith('image/')) {
    const match = String(attachment.data).match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
    if (match) parts.push({ inline_data: { mime_type: match[1], data: match[2] } });
  }
  contents.push({ role: 'user', parts });
  return contents;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS'
    });
    return res.end();
  }
  if (req.method === 'GET' && req.url === '/health') return send(res, 200, { ok: true, service: 'ME AI', model: MODEL });
  if (req.method !== 'POST' || req.url !== '/api/ai/chat') return send(res, 404, { error: 'Not found.' });
  if (!API_KEY) return send(res, 503, { error: 'Gemini is not configured on the ME AI server.' });

  try {
    const body = await readBody(req);
    if (!String(body.message || '').trim()) return send(res, 400, { error: 'Message is required.' });
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: buildContents(body.messages, body.message, body.attachment),
        generationConfig: { temperature: 0.7, maxOutputTokens: 4096 }
      })
    });
    if (!upstream.ok) {
      const detail = (await upstream.text()).slice(0, 1200);
      return send(res, upstream.status, { error: `Gemini request failed (${upstream.status}). ${detail}` });
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Access-Control-Allow-Origin': ALLOWED_ORIGIN
    });
    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() || '';
      for (const event of events) {
        const line = event.split(/\r?\n/).find(part => part.startsWith('data:'));
        if (!line) continue;
        try {
          const data = JSON.parse(line.slice(5).trim());
          const text = (data.candidates?.[0]?.content?.parts || []).map(part => part.text || '').join('');
          if (text) res.write(`data: ${JSON.stringify({ text })}\n\n`);
          const finish = data.candidates?.[0]?.finishReason;
          if (finish && finish !== 'STOP') res.write(`data: ${JSON.stringify({ warning: `Model finish reason: ${finish}` })}\n\n`);
        } catch { /* ignore malformed upstream event */ }
      }
    }
    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    if (!res.headersSent) send(res, 500, { error: error.message || 'ME AI server error.' });
    else { res.write(`data: ${JSON.stringify({ error: error.message || 'Stream interrupted.' })}\n\n`); res.end(); }
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`ME AI server listening on :${PORT}`);
  console.log(`Model: ${MODEL}`);
  console.log(`Gemini API key: ${API_KEY ? 'configured' : 'MISSING'}`);
});
