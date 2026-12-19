const db = require('../db');
const config = require('../config');
const { wib, weekStart, addDays } = require('../lib');

const round1 = (n) => Math.round(n * 10) / 10;

// Statistik dasar untuk dasbor owner. Semua angka dihitung dari database (dasar ringkasan mingguan & caption promo).
async function stats(f = {}) {
  const [logs, queue, fb] = await Promise.all([
    db.query('SELECT * FROM usage_logs ORDER BY started_at'),
    db.query('SELECT status FROM queue_entries'),
    db.query('SELECT sentiment, created_at FROM feedback'),
  ]);

  const rows = logs.filter((l) => {
    const w = wib(new Date(l.started_at));
    if (f.hari !== undefined && w.weekday !== f.hari) return false;
    if (f.meja && l.table_id !== f.meja) return false;
    if (f.jamDari !== undefined && w.hour < f.jamDari) return false;
    if (f.jamSampai !== undefined && w.hour > f.jamSampai) return false;
    if (f.dari && w.date < f.dari) return false;
    if (f.sampai && w.date > f.sampai) return false;
    return true;
  });

  const perHour = Array(24).fill(0);
  const perDay = Array(7).fill(0);
  const perTable = {};
  let durTotal = 0; let durN = 0;
  for (const l of rows) {
    const w = wib(new Date(l.started_at));
    perHour[w.hour] += 1; perDay[w.weekday] += 1;
    perTable[l.table_id] = (perTable[l.table_id] || 0) + 1;
    if (l.ended_at) { durTotal += (new Date(l.ended_at) - new Date(l.started_at)) / 60000; durN += 1; }
  }
  const { openHour, closeHour } = config.rules;
  const openHours = Array.from({ length: closeHour - openHour }, (_, i) => openHour + i);
  const total = rows.length;
  const busiestHour = total ? openHours.reduce((a, h) => (perHour[h] > perHour[a] ? h : a), openHours[0]) : null;
  const quietHour = total ? openHours.reduce((a, h) => (perHour[h] < perHour[a] ? h : a), openHours[0]) : null;
  const busiestDay = total ? perDay.indexOf(Math.max(...perDay)) : null;
  const topTable = total ? Number(Object.entries(perTable).sort((a, b) => b[1] - a[1])[0][0]) : null;

  const seated = queue.filter((q) => q.status === 'selesai').length;
  const late = queue.filter((q) => q.status === 'terlewat').length;
  const sentiments = { positif: 0, negatif: 0, belumDianalisis: 0 };
  for (const x of fb) {
    if (x.sentiment === 'positif') sentiments.positif += 1;
    else if (x.sentiment === 'negatif') sentiments.negatif += 1;
    else sentiments.belumDianalisis += 1;
  }

  return {
    hasData: total > 0 || fb.length > 0,
    totalSesi: total,
    jamRamai: busiestHour, jamSepi: quietHour, hariRamai: busiestDay, mejaTerpopuler: topTable,
    sesiPerJam: perHour, sesiPerHari: perDay, sesiPerMeja: perTable,
    rataRataDurasiMenit: durN ? Math.round(durTotal / durN) : null,
    persenGiliranTerlambat: seated + late ? round1((late / (seated + late)) * 100) : null,
    sentimen: sentiments,
    totalFeedback: fb.length,
  };
}

async function weekly(weekStartDate) {
  const start = weekStartDate || weekStart();
  const end = addDays(start, 6);
  const s = await stats({ dari: start, sampai: end });
  const fb = await db.query('SELECT sentiment, created_at FROM feedback');
  const inWeek = fb.filter((x) => { const d = wib(new Date(x.created_at)).date; return d >= start && d <= end; });
  s.sentimen = { positif: 0, negatif: 0, belumDianalisis: 0 };
  inWeek.forEach((x) => { s.sentimen[x.sentiment === 'positif' ? 'positif' : x.sentiment === 'negatif' ? 'negatif' : 'belumDianalisis'] += 1; });
  s.totalFeedback = inWeek.length;
  s.hasData = s.totalSesi > 0 || inWeek.length > 0;
  return { mingguMulai: start, mingguSelesai: end, ...s };
}

module.exports = { stats, weekly };
