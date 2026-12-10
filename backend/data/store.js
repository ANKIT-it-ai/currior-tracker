const fs = require('fs');
const path = require('path');

const BUNDLED_DB_PATH = path.join(__dirname, 'db.json');
const DB_PATH = process.env.VERCEL
  ? path.join('/tmp', 'db.json')
  : BUNDLED_DB_PATH;

// Delivery stages in exact order
const STAGES = [
  'Placed',
  'Picked Up',
  'In Transit',
  'Out for Delivery',
  'Delivered'
];

// Load data from db.json or create a fresh structure
function loadData() {
  if (!fs.existsSync(DB_PATH)) {
    if (process.env.VERCEL && fs.existsSync(BUNDLED_DB_PATH)) {
      const bundled = fs.readFileSync(BUNDLED_DB_PATH, 'utf-8');
      saveData(JSON.parse(bundled));
      return JSON.parse(bundled);
    }
    const initial = { users: [], orders: [] };
    saveData(initial);
    return initial;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  if (!raw.trim()) {
    return { users: [], orders: [] };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : []
    };
  } catch {
    return { users: [], orders: [] };
  }
}

// Save data atomically back to db.json so concurrent requests never corrupt/truncate it
function saveData(data) {
  const payload = JSON.stringify(data, null, 2);
  const tmpPath = `${DB_PATH}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
  try {
    fs.writeFileSync(tmpPath, payload);
    fs.renameSync(tmpPath, DB_PATH);
  } catch {
    if (fs.existsSync(tmpPath)) {
      try { fs.unlinkSync(tmpPath); } catch {}
    }
    fs.writeFileSync(DB_PATH, payload);
  }
}

module.exports = {
  STAGES,
  loadData,
  saveData
};

