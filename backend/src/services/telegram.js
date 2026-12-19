const axios = require('axios');
const config = require('../config');

// Notifikasi giliran. Tanpa token (dev/test) pesan hanya dicatat di log.
async function send(chatId, text) {
  if (!chatId) return false;
  if (!config.telegram.token) {
    console.log(`[telegram:dry-run] -> ${chatId}: ${text}`);
    return false;
  }
  try {
    await axios.post(`https://api.telegram.org/bot${config.telegram.token}/sendMessage`,
      { chat_id: chatId, text }, { timeout: 5000 });
    return true;
  } catch (e) {
    console.error('[telegram] gagal kirim:', e.message); // token tidak ikut dicatat
    return false;
  }
}

module.exports = { send };
