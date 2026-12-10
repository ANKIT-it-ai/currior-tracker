const fs = require('fs');
const path = require('path');

const DB_PATH = process.env.VERCEL
  ? path.join('/tmp', 'db.json')
  : path.join(__dirname, 'db.json');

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
    const initial = { users: [], orders: [] };
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

// Save data back to db.json
function saveData(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

module.exports = {
  STAGES,
  loadData,
  saveData
};

