import express from 'express';
import bodyParser from 'body-parser';
import { db } from './db.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(bodyParser.json());
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.static('public'));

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

  await db.execute(
    `INSERT INTO pastes (id, ciphertext, iv, salt, remaining_views, is_secret)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      id,
      payload.ciphertext,
      JSON.stringify(payload.iv),
      JSON.stringify(payload.salt),
      views || 1,
      isSecret || 'off'
    ]
  );

  res.json({ id });
});

/* View Paste */
app.get('/view', async (req, res) => {
  const { pasteId } = req.query;

  if (!pasteId) {
    return res.status(400).send('Paste ID is required.');
  }

  const [rows] = await db.execute(
    `SELECT * FROM pastes WHERE id = BINARY(?)`,
    [pasteId]
  );

  if (rows.length === 0) {
    return res.status(404).send('Paste not found.');
  }

  const paste = rows[0];
  res.render('paste', { pasteId, paste });
});

/* Get Paste */
app.get('/paste/:id', async (req, res) => {
  const pasteId = req.params.id;
  const [rows] = await db.execute(
    `SELECT * FROM pastes WHERE id = BINARY(?)`,
    [pasteId]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: 'Not found' });
  }

  const paste = rows[0];

  if (paste.remaining_views <= 0) {
    await db.execute(`DELETE FROM pastes WHERE id = BINARY(?)`, [paste.id]);
    return res.status(410).json({ error: 'Expired' });
  }

  // Decrease views
  await db.execute(
    `UPDATE pastes SET remaining_views = remaining_views - 1 WHERE id = BINARY(?)`,
    [paste.id]
  );

  // If remaining_views is 0 than delete paste
  if (paste.remaining_views - 1 <= 0) {
    await db.execute(`DELETE FROM pastes WHERE id = BINARY(?)`, [paste.id]);
  }

  res.json({
    ciphertext: paste.ciphertext,
    iv: JSON.parse(paste.iv),
    salt: JSON.parse(paste.salt),
    isSecret: paste.is_secret
  });
});

app.listen(3000, () =>
  console.log('Server running at http://localhost:3000')
);
