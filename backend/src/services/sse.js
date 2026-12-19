// Server-Sent Events: status meja berubah di sisi customer tanpa muat ulang (FS-1)
const clients = new Set();

function addClient(res) {
  clients.add(res);
  res.on('close', () => clients.delete(res));
}

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(payload);
}

function heartbeat() {
  for (const res of clients) res.write(': ping\n\n');
}

module.exports = { addClient, broadcast, heartbeat, count: () => clients.size };
