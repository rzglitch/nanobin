import express from 'express';
import bodyParser from 'body-parser';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { AdminAPI, DatabaseClient } from './db_client.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
app.use(bodyParser.json());
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static('public'));

const db = new DatabaseClient(process.env.DB_TOKEN);
console.log(await (db.schema([`
  CREATE TABLE IF NOT EXISTS pastes (
    id TEXT NOT NULL PRIMARY KEY,
    ciphertext TEXT NOT NULL,
    iv TEXT NOT NULL,
    salt TEXT NOT NULL,
    remaining_views INTEGER NOT NULL,
    is_secret TEXT NOT NULL DEFAULT 'off'
        CHECK (is_secret IN ('on', 'off')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`])));

/* Generate ID */
function generateId() {
  const d = new Date();
  const ymd =
    d.getFullYear().toString() +
    String(d.getMonth() + 1).padStart(2, '0') +
    String(d.getDate()).padStart(2, '0');

  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let rand = '';
  for (let i = 0; i < 6; i++) {
    rand += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${ymd}_${rand}`;
}

/* Index */
app.get('/', async (req, res) => {
  res.render('index', { });
});

/* About NanoBin */
app.get('/about', async (req, res) => {
  res.render('about', { });
});

/* Create Paste */
app.post('/paste', async (req, res) => {
  const id = generateId();
  const { payload, views, isSecret } = req.body;

  await db.query(
    `INSERT INTO pastes (id, ciphertext, iv, salt, remaining_views, is_secret)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      id,
      payload.ciphertext,
      JSON.stringify(payload.iv),
      JSON.stringify(payload.salt),
      views || 1,
      isSecret ? 'on' : 'off'
    ]
  );

  res.json({ id });
});

/* View Paste */
app.get([
  '/view',
  '/view/:pasteId',
  '/v/:pasteId',
], async (req, res) => {
  const pasteId = req.params.pasteId || req.query.pasteId;

  if (!pasteId) {
    return res.status(400).send('Paste ID is required.');
  }

  const q = await db.query(
    `SELECT * FROM pastes WHERE id = ?`,
    [pasteId]
  );

  const rows = q.rows;

  if (rows.length === 0) {
    return res.status(404).send('Paste not found.');
  }

  const paste = rows[0];
  res.render('paste', { pasteId, paste });
});

/* Get Paste */
app.get('/paste/:id', async (req, res) => {
  const pasteId = req.params.id;
  const q = await db.query(
    `SELECT * FROM pastes WHERE id = ?`,
    [pasteId]
  );

  const rows = q.rows;

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Not found' });
  }

  const paste = rows[0];

  if (paste.remaining_views <= 0) {
    await db.query(`DELETE FROM pastes WHERE id = ?`, [paste.id]);
    return res.status(410).json({ error: 'Expired' });
  }

  // Decrease views
  await db.query(
    `UPDATE pastes SET remaining_views = remaining_views - 1 WHERE id = ?`,
    [paste.id]
  );

  // If remaining_views is 0 than delete paste
  if (paste.remaining_views - 1 <= 0) {
    await db.query(`DELETE FROM pastes WHERE id = ?`, [paste.id]);
  }

  res.json({
    ciphertext: paste.ciphertext,
    iv: JSON.parse(paste.iv),
    salt: JSON.parse(paste.salt),
    isSecret: paste.is_secret
  });
});

const port = process.env.PORT || 3000;

app.listen(port, () =>
  console.log(`Server running at http://localhost:${port}`)
);
