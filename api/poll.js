const { randomUUID } = require('node:crypto');

const allowed = {
  length: ['Under 15 minutes','15–30 minutes','30–45 minutes','45–60 minutes','Over an hour'],
  style: ['Structured interview','Casual conversation','A mixture of both','Storytelling with occasional questions'],
  enjoy: ['Natural chemistry','Humour','Relatable experiences','Meaningful conversations','Learning something new','Good follow-up questions','Storytelling'],
  stop: ['Too much small talk','Repetitive conversation','Long introduction','Interruptions','Too scripted','Off topic','Poor audio or video'],
  topics: ['Funny or unexpected stories','The bond with a pet','Difficult moments','Training and behaviour','Health and wellness','Life changes','Adoption stories'],
};

const cleanChoices = (value, key, limit) => {
  if (!Array.isArray(value) || value.length > limit || value.some(item => !allowed[key].includes(item))) return null;
  return [...new Set(value)];
};

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  const origin = req.headers.origin;
  if (origin && origin !== 'https://velveteentails.com' && origin !== 'https://www.velveteentails.com') {
    return res.status(403).json({ error: 'Invalid origin.' });
  }
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  if (typeof body.website === 'string' && body.website.length) return res.status(200).json({ ok: true });
  if (!allowed.length.includes(body.length) || !allowed.style.includes(body.style)) {
    return res.status(400).json({ error: 'Please answer the first two questions.' });
  }
  const enjoy = cleanChoices(body.enjoy, 'enjoy', 3);
  const stop = cleanChoices(body.stop, 'stop', 7);
  const topics = cleanChoices(body.topics, 'topics', 3);
  const currentlyEnjoying = typeof body.currentlyEnjoying === 'string' ? body.currentlyEnjoying.trim().slice(0, 500) : '';
  const thoughts = typeof body.thoughts === 'string' ? body.thoughts.trim().slice(0, 1000) : '';
  if (!enjoy || !stop || !topics) return res.status(400).json({ error: 'Please check your answers and try again.' });
  try {
    const { put } = await import('@vercel/blob');
    await put(`pet-tales-poll/${randomUUID()}.json`, JSON.stringify({
      submittedAt: new Date().toISOString(),
      answers: { length: body.length, style: body.style, enjoy, stop, topics, currentlyEnjoying, thoughts },
    }), {
      access: 'private',
      addRandomSuffix: false,
      contentType: 'application/json',
    });
    return res.status(201).json({ ok: true });
  } catch (_) {
    return res.status(500).json({ error: 'Unable to save this response.' });
  }
};

module.exports.config = { api: { bodyParser: { sizeLimit: '16kb' } } };
