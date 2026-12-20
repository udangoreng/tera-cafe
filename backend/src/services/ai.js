
const axios = require('axios');
const config = require('../config');

class AIUnavailable extends Error {
  constructor(msg) {
    super(msg);
    this.code = 'AI_UNAVAILABLE';
  }
}

// Front-end tidak pernah memanggil layanan AI langsung.
// URL dan API key hanya tersedia di server (FS-8).
async function post(path, body) {
  if (!config.ai.url) {
    throw new AIUnavailable('AI_SERVICE_URL belum dikonfigurasi');
  }

  try {
    const { data } = await axios.post(config.ai.url + path, body, {
      timeout: config.ai.timeoutMs,
      headers: config.ai.key
        ? { 'x-api-key': config.ai.key }
        : {},
    });

    return data;
  } catch (e) {
    throw new AIUnavailable(
      e.response
        ? `AI service ${e.response.status}`
        : e.message
    );
  }
}

module.exports = {
  AIUnavailable,

  isConfigured: () => Boolean(config.ai.url),

  // Kontrak API terhadap layanan FastAPI:
  //
  // POST /predict-intent
  // Request  : { text }
  // Response : { intent, confidence }
  //
  // POST /predict-sentiment
  // Request  : { text }
  // Response : { sentiment, score }
  //
  // POST /chat
  // Request  : {
  //   message: string,
  //   session_id: string | null,
  //   channel: 'web' | 'telegram',
  //   history: [
  //     {
  //       role: 'user' | 'assistant',
  //       content: string
  //     }
  //   ]
  // }
  //
  // Response : {
  //   reply: string,
  //   intent: string,
  //   action?: object
  // }
  //
  // POST /weekly-summary
  // Request  : { stats }
  // Response : { summary }
  //
  // POST /promo-draft
  // Request  : { quiet_hours, tariffs }
  // Response : { caption }
  //
  // POST /forecast
  // Request  : { hours }
  // Response : { forecast: [{ hour, level }] }

  predictSentiment: (text) =>
    post('/predict-sentiment', { text }),

  // Payload chat diteruskan ke FastAPI, termasuk history.
  chat: (payload) =>
    post('/chat', payload),

  weeklySummary: (stats) =>
    post('/weekly-summary', { stats }),

  promoDraft: (payload) =>
    post('/promo-draft', payload),

  forecast: (payload) =>
    post('/forecast', payload),
};
