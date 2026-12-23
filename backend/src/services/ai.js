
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
async function request(method, path, { body, params } = {}) {
  if (!config.ai.url) {
    throw new AIUnavailable('AI_SERVICE_URL belum dikonfigurasi');
  }

  try {
    const { data } = await axios.request({
      method,
      url: config.ai.url + path,
      data: body,
      params,
      paramsSerializer: { indexes: null }, // hari=Senin&hari=Selasa (format FastAPI)
      timeout: config.ai.timeoutMs,
      headers: config.ai.key ? { 'x-api-key': config.ai.key } : {},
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

const post = (path, body) => request('post', path, { body });
const get = (path, params) => request('get', path, { params });

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const jamLabel = (h) => (h === null || h === undefined ? null : `${String(h).padStart(2, '0')}.00`);

// Angka dasbor (analytics.weekly) -> format POST /weekly-summary milik FastAPI.
// Hanya angka dari dasbor; nilai kosong dibuang oleh layanan AI.
function weeklyPayload(w) {
  return {
    week_label: `${w.mingguMulai} s.d. ${w.mingguSelesai}`,
    metrics: {
      total_booking: w.totalSesi,
      hari_ramai: w.hariRamai === null ? null : HARI[w.hariRamai],
      jam_ramai: jamLabel(w.jamRamai),
      jam_sepi: jamLabel(w.jamSepi),
      meja_terbanyak: w.mejaTerpopuler ? `Meja ${w.mejaTerpopuler}` : null,
      rata_durasi_menit: w.rataRataDurasiMenit,
      persen_terlambat: w.persenGiliranTerlambat,
      sentimen_positif: w.sentimen.positif,
      sentimen_negatif: w.sentimen.negatif,
    },
  };
}

module.exports = {
  AIUnavailable,

  isConfigured: () => Boolean(config.ai.url),

  // Kontrak terhadap layanan FastAPI (lihat ai-service/app/main.py & ds_api.py):
  //   POST /predict-intent    { text }                          -> { intent, confidence, probabilities }
  //   POST /predict-sentiment { text }                          -> { sentiment, confidence }
  //   POST /chat              { message, history[] }            -> { reply, intent, confidence, action, ... }
  //   POST /weekly-summary    { week_label, metrics }           -> { summary, used_llm }
  //   POST /promo-caption     { quiet_hours[], platform }       -> { caption, used_llm }
  //   GET  /ds/forecast                                         -> { model_terpilih, prediksi[], slot_sepi[], ... }
  //   GET  /ds/quiet-hours                                      -> { quiet_hours[] }
  //   GET  /ds/summary?hari=&meja=&jam_min=&jam_max=            -> { kpis, message, sumber_data }
  predictSentiment: (text) => post('/predict-sentiment', { text }),

  // Payload chat diteruskan ke FastAPI, termasuk history.
  chat: (payload) => post('/chat', payload),

  weeklySummary: (weekly) => post('/weekly-summary', weeklyPayload(weekly)),

  promoCaption: ({ quietHours, platform = 'Instagram' }) =>
    post('/promo-caption', { quiet_hours: quietHours, platform }),

  forecast: () => get('/ds/forecast'),
  quietHours: () => get('/ds/quiet-hours'),
  dsSummary: (params) => get('/ds/summary', params),
};
