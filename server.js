const express = require('express');
const Database = require('better-sqlite3');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const db = new Database(path.join(__dirname, 'budget.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS budgets (
    month_key TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    saved_at TEXT NOT NULL
  )
`);

// Get all saved months
app.get('/api/months', (req, res) => {
  const rows = db.prepare('SELECT month_key, saved_at FROM budgets ORDER BY month_key DESC').all();
  res.json(rows);
});

// Get budget for a specific month
app.get('/api/budget/:monthKey', (req, res) => {
  const row = db.prepare('SELECT * FROM budgets WHERE month_key = ?').get(req.params.monthKey);
  if (row) {
    res.json({ ...row, data: JSON.parse(row.data) });
  } else {
    res.json(null);
  }
});

// Save budget for a month
app.post('/api/budget', (req, res) => {
  const { monthKey, data } = req.body;
  const saved_at = new Date().toISOString();
  db.prepare(
    'INSERT INTO budgets (month_key, data, saved_at) VALUES (?, ?, ?) ON CONFLICT(month_key) DO UPDATE SET data = ?, saved_at = ?'
  ).run(monthKey, JSON.stringify(data), saved_at, JSON.stringify(data), saved_at);
  res.json({ ok: true, saved_at });
});

app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => console.log(`Budget server running on port ${PORT}`));
