const axios = require('axios');
const config = require('../config');

class AIUnavailable extends Error {
  constructor(msg) { super(msg); this.code = 'AI_UNAVAILABLE'; }
}

// Front-end tidak pernah memanggil layanan AI langsung. URL & kunci hanya ada di server (FS-8).
async function post(path, body) {
  if (!config.ai.url) throw new AIUnavailable('AI_SERVICE_URL belum dikonfigurasi');
  try {
    const { data } = await axios.post(config.ai.url + path, body, {
      timeout: config.ai.timeoutMs,
      headers: config.ai.key ? { 'x-api-key': config.ai.key } : {},
    });
    return data;
  } catch (e) {
    throw new AIUnavailable(e.response ? `AI service ${e.response.status}` : e.message);
  }
}

module.exports = {
  AIUnavailable,
  isConfigured: () => Boolean(config.ai.url),
  // Kontrak yang diasumsikan terhadap layanan FastAPI (sesuaikan dengan kontrak API tim Gen AI):
  //   POST /predict-intent    {text}                      -> {intent, confidence}
  //   POST /predict-sentiment {text}                      -> {sentiment: 'positif'|'negatif', score}
  //   POST /chat              {message, session_id, channel} -> {reply, intent, action?}
  //   POST /weekly-summary    {stats}                     -> {summary}
  //   POST /promo-draft       {quiet_hours, tariffs}      -> {caption}
  //   POST /forecast          {hours}                     -> {forecast:[{hour, level}]}
  predictSentiment: (text) => post('/predict-sentiment', { text }),
  chat: (payload) => post('/chat', payload),
  weeklySummary: (stats) => post('/weekly-summary', { stats }),
  promoDraft: (payload) => post('/promo-draft', payload),
  forecast: (payload) => post('/forecast', payload),
};
