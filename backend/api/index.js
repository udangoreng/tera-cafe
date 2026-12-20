// Entry point serverless Vercel: semua request /api/* ditangani aplikasi Express yang sama.
// Tidak ada app.listen() dan tidak ada setInterval; kedaluwarsa antrean dijalankan saat endpoint dibaca.
module.exports = require('../src/app').createApp();
