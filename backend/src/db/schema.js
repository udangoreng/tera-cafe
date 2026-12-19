module.exports = [
  `CREATE TABLE IF NOT EXISTS staff_users (
    id SERIAL PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'staff',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS billiard_tables (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'kosong',
    rate_day INTEGER NOT NULL,
    rate_night INTEGER NOT NULL,
    est_finish TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS usage_logs (
    id SERIAL PRIMARY KEY,
    table_id INTEGER NOT NULL,
    started_at TIMESTAMPTZ NOT NULL,
    ended_at TIMESTAMPTZ,
    source TEXT NOT NULL DEFAULT 'staff'
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    table_id INTEGER NOT NULL,
    nickname TEXT NOT NULL,
    play_date TEXT NOT NULL,
    start_hour INTEGER NOT NULL,
    duration INTEGER NOT NULL,
    total INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'aktif',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS queue_entries (
    id SERIAL PRIMARY KEY,
    code TEXT NOT NULL,
    nickname TEXT NOT NULL,
    pref_table_id INTEGER,
    duration INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'menunggu',
    held_table_id INTEGER,
    called_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    telegram_chat_id TEXT,
    notified_near BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS table_requests (
    id SERIAL PRIMARY KEY,
    table_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'baru',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    handled_at TIMESTAMPTZ
  )`,
  `CREATE TABLE IF NOT EXISTS feedback (
    id SERIAL PRIMARY KEY,
    topic TEXT NOT NULL,
    message TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'web',
    sentiment TEXT,
    sentiment_score REAL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS menu_items (
    id SERIAL PRIMARY KEY,
    category TEXT NOT NULL,
    subcategory TEXT NOT NULL,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    available BOOLEAN NOT NULL DEFAULT true,
    image TEXT
  )`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS image TEXT`,
  `CREATE TABLE IF NOT EXISTS scores (
    id SERIAL PRIMARY KEY,
    nickname TEXT NOT NULL,
    score INTEGER NOT NULL,
    week_start TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS chat_history (
    id SERIAL PRIMARY KEY,
    channel TEXT NOT NULL DEFAULT 'web',
    session_id TEXT,
    message TEXT NOT NULL,
    intent TEXT,
    reply TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'ai',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
];
