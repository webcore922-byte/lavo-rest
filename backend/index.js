// index.js - LAVO Restaurant server: Express API + the front-end pages, all from one address
const express = require('express');
const path = require('path');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

const SECTIONS = ['Starters', 'Mains', 'Desserts', 'Drinks'];
const STATUSES = ['reserved', 'seated', 'cancelled'];
const OPEN = '12:00', CLOSE = '23:00';   // opening hours
const STAY_MINUTES = 120;                // how long a reservation keeps a table busy

// ---------------------------------------------------------------- middleware
app.use(express.json());                                              // read JSON request bodies
app.use((req, res, next) => {                                         // logger: prints every request
  console.log(req.method + ' ' + req.url);
  next();
});
app.use(express.static(path.join(__dirname, '..', 'frontend')));      // serve the pages

// ---------------------------------------------------------------- helpers
// Send an error as JSON: { error: { status, message, details } }
function fail(res, status, message, details) {
  return res.status(status).json({ error: { status, message, details } });
}

// Wrap a route so that any error (for example a MySQL error) becomes a JSON answer
function route(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') return fail(res, 409, 'This value already exists');
      if (err.code === 'ER_ROW_IS_REFERENCED_2') return fail(res, 409, 'Cannot delete: reservations use this table');
      console.error(err);
      fail(res, 500, 'Server error');
    }
  };
}

const today = () => new Date().toLocaleDateString('en-CA');          // YYYY-MM-DD
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s));
const isTime = (s) => /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(s);
const hhmm = (s) => String(s).slice(0, 5);
const wanted = (s) => (s === undefined || s === null ? '' : String(s).trim());

// ---------------------------------------------------------------- validation
// Each check returns a list of problems: [{ field, message }]
function checkMenuItem(b) {
  const errors = [];
  if (!wanted(b.name)) errors.push({ field: 'name', message: 'Name is required' });
  else if (wanted(b.name).length > 100) errors.push({ field: 'name', message: 'Name is too long (max 100)' });
  if (!SECTIONS.includes(b.section)) errors.push({ field: 'section', message: 'Section must be one of: ' + SECTIONS.join(', ') });
  if (typeof b.price !== 'number' || b.price < 0 || b.price > 99999) errors.push({ field: 'price', message: 'Price must be a number from 0 to 99999' });
  if (b.available !== undefined && typeof b.available !== 'boolean') errors.push({ field: 'available', message: 'Available must be true or false' });
  return errors;
}

function checkReservation(b) {
  const errors = [];
  const add = (field, message) => errors.push({ field, message });
  if (!wanted(b.name)) add('name', 'Name is required');
  if (!/^01\d{9}$/.test(wanted(b.phone))) add('phone', 'Phone must be 11 digits starting with 01');
  if (!isDate(wanted(b.date))) add('date', 'Date must look like YYYY-MM-DD');
  else if (b.date < today()) add('date', 'Date must be today or later');
  if (!isTime(wanted(b.time))) add('time', 'Time must look like HH:MM');
  else if (hhmm(b.time) < OPEN || hhmm(b.time) > CLOSE) add('time', 'Time must be within opening hours (' + OPEN + ' - ' + CLOSE + ')');
  if (!Number.isInteger(b.guests) || b.guests < 1 || b.guests > 12) add('guests', 'Guests must be a whole number from 1 to 12');
  if (!Number.isInteger(b.table_id) || b.table_id < 1) add('table_id', 'Please choose a table');
  return errors;
}

// ---------------------------------------------------------------- table availability
// SQL part: is there another active reservation on this table less than STAY_MINUTES from this time?
const BUSY_SQL = `SELECT 1 FROM reservations
  WHERE table_id = ? AND date = ? AND status IN ('reserved','seated') AND id <> ?
    AND ABS(TIME_TO_SEC(time) - TIME_TO_SEC(?)) < ? LIMIT 1`;

// Every route with :id must get a whole number (otherwise MySQL could fail with a 500)
app.param('id', (req, res, next, id) => {
  if (!/^\d+$/.test(id)) return fail(res, 400, 'Invalid id: it must be a whole number');
  next();
});

// ================================================================ MENU ITEMS
// GET /menu_items?search=&section=&minPrice=&maxPrice=&available=&latest=3
app.get('/menu_items', route(async (req, res) => {
  const { search, section, minPrice, maxPrice, available, latest } = req.query;
  const where = [], params = [];
  if (search) { where.push('name LIKE ?'); params.push('%' + search + '%'); }
  if (section) { where.push('section = ?'); params.push(section); }
  if (minPrice) { where.push('price >= ?'); params.push(Number(minPrice)); }
  if (maxPrice) { where.push('price <= ?'); params.push(Number(maxPrice)); }
  if (available === 'true' || available === 'false') { where.push('available = ?'); params.push(available === 'true' ? 1 : 0); }
  let sql = 'SELECT * FROM menu_items' + (where.length ? ' WHERE ' + where.join(' AND ') : '');
  sql += latest ? ' ORDER BY id DESC LIMIT ' + (parseInt(latest, 10) || 3)
                : " ORDER BY FIELD(section,'Starters','Mains','Desserts','Drinks'), name";
  const [rows] = await db.query(sql, params);
  res.json(rows.map((r) => ({ ...r, available: Boolean(r.available) })));
}));

app.get('/menu_items/:id', route(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM menu_items WHERE id = ?', [req.params.id]);
  if (!rows.length) return fail(res, 404, 'Menu item not found');
  res.json({ ...rows[0], available: Boolean(rows[0].available) });
}));

app.post('/menu_items', route(async (req, res) => {
  const b = req.body;
  const errors = checkMenuItem(b);
  if (errors.length) return fail(res, 400, 'Validation failed', errors);
  const [result] = await db.query(
    'INSERT INTO menu_items (name, section, price, available, image_url) VALUES (?, ?, ?, ?, ?)',
    [b.name.trim(), b.section, b.price, b.available === false ? 0 : 1, wanted(b.image_url) || null]);
  const [rows] = await db.query('SELECT * FROM menu_items WHERE id = ?', [result.insertId]);
  res.status(201).json({ ...rows[0], available: Boolean(rows[0].available) });
}));

app.put('/menu_items/:id', route(async (req, res) => {
  const b = req.body;
  const errors = checkMenuItem(b);
  if (errors.length) return fail(res, 400, 'Validation failed', errors);
  const [result] = await db.query(
    'UPDATE menu_items SET name = ?, section = ?, price = ?, available = ?, image_url = ? WHERE id = ?',
    [b.name.trim(), b.section, b.price, b.available === false ? 0 : 1, wanted(b.image_url) || null, req.params.id]);
  if (!result.affectedRows) return fail(res, 404, 'Menu item not found');
  const [rows] = await db.query('SELECT * FROM menu_items WHERE id = ?', [req.params.id]);
  res.json({ ...rows[0], available: Boolean(rows[0].available) });
}));

// Extra: mark an item available / out of stock
app.patch('/menu_items/:id/availability', route(async (req, res) => {
  if (typeof req.body.available !== 'boolean') return fail(res, 400, 'Validation failed', [{ field: 'available', message: 'Available must be true or false' }]);
  const [result] = await db.query('UPDATE menu_items SET available = ? WHERE id = ?', [req.body.available ? 1 : 0, req.params.id]);
  if (!result.affectedRows) return fail(res, 404, 'Menu item not found');
  const [rows] = await db.query('SELECT * FROM menu_items WHERE id = ?', [req.params.id]);
  res.json({ ...rows[0], available: Boolean(rows[0].available) });
}));

app.delete('/menu_items/:id', route(async (req, res) => {
  const [result] = await db.query('DELETE FROM menu_items WHERE id = ?', [req.params.id]);
  if (!result.affectedRows) return fail(res, 404, 'Menu item not found');
  res.status(204).end();
}));

// ================================================================ TABLES
app.get('/tables', route(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM `tables` ORDER BY number');
  res.json(rows);
}));

// Extra: GET /tables/available?date=&time=&guests=  -> free tables at that time
// (this route must come before /tables/:id)
app.get('/tables/available', route(async (req, res) => {
  const { date, time } = req.query;
  const guests = Number(req.query.guests) || 1;
  const errors = [];
  if (!isDate(wanted(date))) errors.push({ field: 'date', message: 'Date must look like YYYY-MM-DD' });
  if (!isTime(wanted(time))) errors.push({ field: 'time', message: 'Time must look like HH:MM' });
  if (errors.length) return fail(res, 400, 'Validation failed', errors);
  const [rows] = await db.query(
    `SELECT t.* FROM \`tables\` t
     WHERE t.seats >= ? AND NOT EXISTS (
       SELECT 1 FROM reservations r
       WHERE r.table_id = t.id AND r.date = ? AND r.status IN ('reserved','seated')
         AND ABS(TIME_TO_SEC(r.time) - TIME_TO_SEC(?)) < ?)
     ORDER BY t.seats, t.number`,
    [guests, date, time, STAY_MINUTES * 60]);
  res.json(rows);
}));

app.get('/tables/:id', route(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM `tables` WHERE id = ?', [req.params.id]);
  if (!rows.length) return fail(res, 404, 'Table not found');
  res.json(rows[0]);
}));

function checkTable(b) {
  const errors = [];
  if (!Number.isInteger(b.number) || b.number < 1) errors.push({ field: 'number', message: 'Table number must be a whole number, 1 or more' });
  if (!Number.isInteger(b.seats) || b.seats < 1 || b.seats > 50) errors.push({ field: 'seats', message: 'Seats must be a whole number from 1 to 50' });
  return errors;
}

app.post('/tables', route(async (req, res) => {
  const errors = checkTable(req.body);
  if (errors.length) return fail(res, 400, 'Validation failed', errors);
  const [result] = await db.query('INSERT INTO `tables` (number, seats) VALUES (?, ?)', [req.body.number, req.body.seats]);
  res.status(201).json({ id: result.insertId, number: req.body.number, seats: req.body.seats });
}));

app.put('/tables/:id', route(async (req, res) => {
  const errors = checkTable(req.body);
  if (errors.length) return fail(res, 400, 'Validation failed', errors);
  const [result] = await db.query('UPDATE `tables` SET number = ?, seats = ? WHERE id = ?', [req.body.number, req.body.seats, req.params.id]);
  if (!result.affectedRows) return fail(res, 404, 'Table not found');
  res.json({ id: Number(req.params.id), number: req.body.number, seats: req.body.seats });
}));

app.delete('/tables/:id', route(async (req, res) => {
  const [result] = await db.query('DELETE FROM `tables` WHERE id = ?', [req.params.id]);
  if (!result.affectedRows) return fail(res, 404, 'Table not found');
  res.status(204).end();
}));

// ================================================================ RESERVATIONS
const RESERVATION_SELECT = `SELECT r.id, r.table_id, t.number AS table_number, t.seats AS table_seats,
  r.name, r.phone, r.date, r.time, r.guests, r.status
  FROM reservations r JOIN \`tables\` t ON t.id = r.table_id`;

// GET /reservations?search=&status=   (search looks in the name and the phone)
app.get('/reservations', route(async (req, res) => {
  const { search, status } = req.query;
  const where = [], params = [];
  if (status) { where.push('r.status = ?'); params.push(status); }
  if (search) { where.push('(r.name LIKE ? OR r.phone LIKE ?)'); params.push('%' + search + '%', '%' + search + '%'); }
  const [rows] = await db.query(RESERVATION_SELECT + (where.length ? ' WHERE ' + where.join(' AND ') : '') + ' ORDER BY r.date DESC, r.time DESC', params);
  res.json(rows);
}));

app.get('/reservations/:id', route(async (req, res) => {
  const [rows] = await db.query(RESERVATION_SELECT + ' WHERE r.id = ?', [req.params.id]);
  if (!rows.length) return fail(res, 404, 'Reservation not found');
  res.json(rows[0]);
}));

app.post('/reservations', route(async (req, res) => {
  const b = req.body;
  const errors = checkReservation(b);
  if (errors.length) return fail(res, 400, 'Validation failed', errors);

  // A transaction + lock on the table row: two visitors cannot book the same table at the same moment
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [tables] = await conn.query('SELECT * FROM `tables` WHERE id = ? FOR UPDATE', [b.table_id]);
    if (!tables.length) { await conn.rollback(); return fail(res, 400, 'Validation failed', [{ field: 'table_id', message: 'This table does not exist' }]); }
    if (b.guests > tables[0].seats) { await conn.rollback(); return fail(res, 400, 'Table ' + tables[0].number + ' has only ' + tables[0].seats + ' seats', [{ field: 'guests', message: 'More guests than seats' }]); }
    const [busy] = await conn.query(BUSY_SQL, [b.table_id, b.date, 0, b.time, STAY_MINUTES * 60]);
    if (busy.length) { await conn.rollback(); return fail(res, 409, 'This table is already reserved around that time'); }
    const [result] = await conn.query(
      "INSERT INTO reservations (table_id, name, phone, date, time, guests, status) VALUES (?, ?, ?, ?, ?, ?, 'reserved')",
      [b.table_id, b.name.trim(), b.phone.trim(), b.date, b.time, b.guests]);
    await conn.commit();
    const [rows] = await db.query(RESERVATION_SELECT + ' WHERE r.id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}));

// Change the status: reserved / seated / cancelled
app.patch('/reservations/:id/status', route(async (req, res) => {
  const status = req.body.status;
  if (!STATUSES.includes(status)) return fail(res, 400, 'Validation failed', [{ field: 'status', message: 'Status must be one of: ' + STATUSES.join(', ') }]);
  const [found] = await db.query('SELECT * FROM reservations WHERE id = ?', [req.params.id]);
  if (!found.length) return fail(res, 404, 'Reservation not found');
  const r = found[0];
  if (status !== 'cancelled') {   // re-activating: the table must still be free
    const [busy] = await db.query(BUSY_SQL, [r.table_id, r.date, r.id, r.time, STAY_MINUTES * 60]);
    if (busy.length) return fail(res, 409, 'This table is already reserved around that time');
  }
  await db.query('UPDATE reservations SET status = ? WHERE id = ?', [status, r.id]);
  const [rows] = await db.query(RESERVATION_SELECT + ' WHERE r.id = ?', [r.id]);
  res.json(rows[0]);
}));

app.delete('/reservations/:id', route(async (req, res) => {
  const [result] = await db.query('DELETE FROM reservations WHERE id = ?', [req.params.id]);
  if (!result.affectedRows) return fail(res, 404, 'Reservation not found');
  res.status(204).end();
}));

// ================================================================ MESSAGES
app.get('/messages', route(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM messages ORDER BY created_at DESC, id DESC');
  res.json(rows.map((m) => ({ ...m, is_read: Boolean(m.is_read) })));
}));

app.post('/messages', route(async (req, res) => {
  const b = req.body, errors = [];
  if (!wanted(b.name)) errors.push({ field: 'name', message: 'Name is required' });
  if (!/^\S+@\S+\.\S+$/.test(wanted(b.email))) errors.push({ field: 'email', message: 'Enter a valid email address' });
  if (!wanted(b.message)) errors.push({ field: 'message', message: 'Message is required' });
  else if (wanted(b.message).length > 2000) errors.push({ field: 'message', message: 'Message is too long (max 2000)' });
  if (errors.length) return fail(res, 400, 'Validation failed', errors);
  const [result] = await db.query('INSERT INTO messages (name, email, message) VALUES (?, ?, ?)', [b.name.trim(), b.email.trim(), b.message.trim()]);
  const [rows] = await db.query('SELECT * FROM messages WHERE id = ?', [result.insertId]);
  res.status(201).json({ ...rows[0], is_read: Boolean(rows[0].is_read) });
}));

// Mark as read (or unread): { "is_read": true }
app.patch('/messages/:id', route(async (req, res) => {
  const isRead = req.body.is_read === undefined ? true : req.body.is_read;
  if (typeof isRead !== 'boolean') return fail(res, 400, 'Validation failed', [{ field: 'is_read', message: 'is_read must be true or false' }]);
  const [result] = await db.query('UPDATE messages SET is_read = ? WHERE id = ?', [isRead ? 1 : 0, req.params.id]);
  if (!result.affectedRows) return fail(res, 404, 'Message not found');
  const [rows] = await db.query('SELECT * FROM messages WHERE id = ?', [req.params.id]);
  res.json({ ...rows[0], is_read: Boolean(rows[0].is_read) });
}));

app.delete('/messages/:id', route(async (req, res) => {
  const [result] = await db.query('DELETE FROM messages WHERE id = ?', [req.params.id]);
  if (!result.affectedRows) return fail(res, 404, 'Message not found');
  res.status(204).end();
}));

// ================================================================ STATISTICS
// GET /stats - numbers calculated with SQL COUNT and SUM
app.get('/stats', route(async (req, res) => {
  const [[items]] = await db.query('SELECT COUNT(*) AS n FROM menu_items');
  const [[tables]] = await db.query('SELECT COUNT(*) AS n FROM `tables`');
  const [[todays]] = await db.query("SELECT COUNT(*) AS n, COALESCE(SUM(guests), 0) AS guests FROM reservations WHERE date = CURDATE() AND status <> 'cancelled'");
  res.json({ menu_items: items.n, reservations_today: todays.n, guests_today: Number(todays.guests), tables: tables.n });
}));

// ================================================================ errors
app.use((req, res) => fail(res, 404, 'Route not found'));            // any unknown route

app.use((err, req, res, next) => {                                    // bad JSON in a request body, etc.
  if (err.type === 'entity.parse.failed') return fail(res, 400, 'Request body is not valid JSON');
  console.error(err);
  fail(res, 500, 'Server error');
});

if (require.main === module) {
  app.listen(PORT, () => console.log('LAVO is running on http://localhost:' + PORT));
}
module.exports = app;
