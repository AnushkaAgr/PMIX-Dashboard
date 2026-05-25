const express = require('express');
const fs = require('fs');
const path = require('path');
const authenticate = require('../middleware/authenticate');
const { parseFile, inferPeriodLabel } = require('../xlsxParser');

const router = express.Router();
router.use(authenticate);

const DATA_DIR = path.resolve(__dirname, '../../data');

// In-memory cache: filename -> parsed data
const cache = new Map();

function listXlsxFiles() {
  if (!fs.existsSync(DATA_DIR)) return [];
  return fs.readdirSync(DATA_DIR)
    .filter(f => /\.xlsx?$/i.test(f))
    .sort();
}

// GET /api/sheets — list available files
router.get('/sheets', (_req, res) => {
  const files = listXlsxFiles();
  const sheets = files.map(f => ({
    filename: f,
    label: inferPeriodLabel(f),
  }));
  res.json({ sheets });
});

// GET /api/data/:filename — parse and return data
router.get('/data/:filename', (req, res) => {
  const filename = req.params.filename;
  // Prevent path traversal
  if (filename.includes('..') || filename.includes('/')) {
    return res.status(400).json({ error: 'Invalid filename' });
  }

  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'File not found' });
  }

  try {
    if (!cache.has(filename)) {
      const parsed = parseFile(filePath, filename);
      cache.set(filename, parsed);
    }
    res.json(cache.get(filename));
  } catch (err) {
    console.error('Parse error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
