const bcrypt = require('bcryptjs');
const db = require('./index');
const config = require('../config');

// Data menu disalin dari frontend/src/pages/user/menu.jsx (harga perlu dikonfirmasi owner).
const MENU = {
  coffee: {
    'Espresso based': [['Americano', 18000], ['Cappuccino', 18000], ['Cafe Latte', 18000], ['Macchiato', 18000], ['Dirty Latte', 25000], ['Magic', 25000], ['Spicy Latte', 23000]],
    'Iced coffee': [['Kopi Susu Caramel', 18000], ['Kopi Susu Almond', 18000], ['Kopi Susu Hazelnut', 18000], ['Kopi Susu Brown Sugar', 18000], ['Kopi Susu Aren', 18000], ['Kopi Susu Butterscotch', 20000], ['Kopi Susu Choco Hazelnut', 20000], ['Kopi Susu Salted Caramel', 20000]],
    'Add-on & lainnya': [['Extra Shot', 4000], ['Oat Milk', 5000], ['Air Mineral', 8000]],
  },
  signature: {
    Signature: [['Fizzy Sunset', 20000], ['Bloom in Berry', 21000], ['Summer Groove', 20000], ['Filling Blue', 20000], ['Gumdrood White', 22000], ['Breeze White', 22000], ['Creamy Violet', 20000], ['Kelly Pink Lady', 22000]],
  },
  tea: {
    'Tea based': [['Black Tea', 10000], ['Bubblegum Tea', 15000], ['Rose Tea', 15000], ['Mint Tea', 15000], ['Lychee Tea', 15000]],
    'Milk & matcha': [['Red Velvet', 18000], ['Taro', 18000], ['Iced Matcha', 18000], ['Coklat', 15000], ['Coklat Spicy', 20000], ['Coklat Story', 20000], ['Choco Cheesecake', 20000], ['Matcha Cheesecake', 20000], ['Matcha Coffee', 22000], ['Matcha Oat Latte', 24000]],
  },
  food: {
    Makanan: [['Nasi Goreng', 19000], ['Nasi Goreng Katsu', 28000], ['Chicken Katsu Curry', 21000], ['Classic Cheese Burger', 24000], ['Nasi Ayam Goreng Garlic', 21000], ['Mie Goreng', 19000], ['Nashville Hot Wings', 19000], ['Crispy Chicken Skin', 15000], ['Cordon Bleu', 20000], ['Ricebowl Spicy Chicken', 20000], ['Ricebowl Beef', 20000], ['Smoothies Bowl', 23000], ['Chicken Salad', 18000], ['Creamy Yogurt Fruits Salad', 23000]],
    'Add-on makanan': [['Telur', 4000], ['Keju', 5000], ['Nasi', 5000]],
  },
  snacks: {
    Snacks: [['Corn Ribs', 15000], ['Sweet Potato', 15000], ['Onion Rings', 14000], ['Chicken Wings', 19000], ['Potato Chips', 15000], ['Nachos Cheese Bolognaise', 18000], ['Tempe Mendoan', 10000], ['Mix Platter', 23000]],
  },
};

// Aturan sama dengan slug() di frontend/src/pages/user/menu.jsx: "Nasi Goreng" -> /images/menu/nasi-goreng.jpg
const slug = (s) => s.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const imagePath = (name) => `/images/menu/${slug(name)}.jpg`;

// Tarif dari frontend/src/pages/user/billiard.jsx
const TABLES = [
  ['Meja 01', 30000, 35000],
  ['Meja 02', 20000, 25000],
  ['Meja 03', 20000, 25000],
];

async function seed() {
  const [{ n }] = await db.query('SELECT COUNT(*)::int AS n FROM billiard_tables');
  if (n === 0) {
    for (const [name, day, night] of TABLES) {
      await db.query('INSERT INTO billiard_tables (name, rate_day, rate_night) VALUES ($1,$2,$3)', [name, day, night]);
    }
  }

  const [{ m }] = await db.query('SELECT COUNT(*)::int AS m FROM menu_items');
  if (m === 0) {
    for (const [cat, subs] of Object.entries(MENU)) {
      for (const [sub, items] of Object.entries(subs)) {
        for (const [name, price] of items) {
          await db.query('INSERT INTO menu_items (category, subcategory, name, price, image) VALUES ($1,$2,$3,$4,$5)', [cat, sub, name, price, imagePath(name)]);
        }
      }
    }
  }

  // Isi gambar untuk menu yang sudah ada tetapi belum punya
  const noImg = await db.query('SELECT id, name FROM menu_items WHERE image IS NULL');
  for (const row of noImg) await db.query('UPDATE menu_items SET image=$1 WHERE id=$2', [imagePath(row.name), row.id]);

  const accounts = [
    ['staff', process.env.SEED_STAFF_PASSWORD, 'staff'],
    ['owner', process.env.SEED_OWNER_PASSWORD, 'owner'],
  ];
  for (const [username, pw, role] of accounts) {
    const exists = await db.one('SELECT id FROM staff_users WHERE username=$1', [username]);
    if (exists) continue;
    let password = pw;
    if (!password) {
      if (config.isProd) { console.warn(`[seed] SEED_${role.toUpperCase()}_PASSWORD kosong, akun ${username} dilewati`); continue; }
      password = `${username}123`; // hanya untuk development
      console.warn(`[seed] akun dev ${username} / ${password}`);
    }
    await db.query('INSERT INTO staff_users (username, password_hash, role) VALUES ($1,$2,$3)', [username, await bcrypt.hash(password, 10), role]);
  }
}

module.exports = { seed, slug, imagePath };
