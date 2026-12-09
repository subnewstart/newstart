require('dotenv').config();

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const fs = require('fs');
const path = require('path');

const app = express();
// Берем порт, который дает Amvera. Если его нет (локально), используем 3000.
const PORT = process.env.PORT || 3000;

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Svetlana2026';
const SESSION_SECRET = process.env.SESSION_SECRET || 'change-this-secret-in-production';

// ===== 1. ЛОГИРОВАНИЕ =====
function log(message) {
  const time = new Date().toISOString();
  const line = `[${time}] ${message}`;
  console.log(line);
  try {
    fs.appendFileSync(path.join(__dirname, 'access.log'), line + '\n');
  } catch (e) {}
}

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    log(`${req.method} ${req.url} — ${res.statusCode} — ${duration}ms — IP: ${req.ip}`);
  });
  next();
});

// ===== 2. ЗАЩИТА ФАЙЛОВ =====
app.use((req, res, next) => {
  const forbidden = ['.sqlite', '.sqlite3', '.log', '.env', '.git', '.data'];
  if (forbidden.some(ext => req.path.toLowerCase().includes(ext))) {
    log(`[SECURITY] Попытка доступа к запрещённому файлу: ${req.path} — IP: ${req.ip}`);
    return res.status(404).send('Not found');
  }
  next();
});

// ===== 3. HELMET + CSP =====
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com", "https://www.googletagmanager.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      imgSrc: ["'self'", "data:"],
      connectSrc: ["'self'", "https://www.google-analytics.com"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"]
    }
  },
  crossOriginEmbedderPolicy: false
}));

app.use(bodyParser.json({ limit: '10kb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10kb' }));
app.use(cors({ origin: true, credentials: true }));

// ===== 4. СЕССИИ =====
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  name: 'sid',
  cookie: {
    httpOnly: true,
    sameSite: 'strict',
    secure: false, // Оставляем false, так как Amvera работает за прокси
    maxAge: 60 * 60 * 1000 // 1 час
  }
}));

// ===== 5. RATE LIMITING =====
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Слишком много сообщений. Попробуйте позже.' }
});

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Слишком много попыток. Попробуйте позже.' }
});

// ===== 6. СТАТИКА =====
app.use(express.static(__dirname, {
  maxAge: '1d',
  etag: true,
  index: 'index.html'
}));

// ===== 7. БАЗА ДАННЫХ =====
const dbDir = '/data';
if (!fs.existsSync(dbDir)) {
  try {
    fs.mkdirSync(dbDir, { recursive: true });
  } catch (e) {
    console.log("Не удалось создать папку /data, используем локальную.");
  }
}

// Если папка /data существует (на Amvera), используем её, иначе локальный файл
const dbPath = fs.existsSync(dbDir) ? path.join(dbDir, 'database.sqlite') : path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

db.run(`
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`, (err) => {
  if (err) log(`[ERROR] Ошибка создания таблицы messages: ${err.message}`);
});

db.run(`
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    date TEXT NOT NULL,
    time TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`, (err) => {
  if (err) log(`[ERROR] Ошибка создания таблицы bookings: ${err.message}`);
  else log(`База данных готова: ${dbPath}`);
});

// ===== 8. ВСПОМОГАТЕЛЬНЫЕ =====
function sanitizeText(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .trim();
}

function dbRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function dbAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function dbGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  res.status(401).json({ error: 'Требуется авторизация' });
}

// ===== 9. HEALTH =====
app.get('/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString() });
});

// ===== 10. ВХОД/ВЫХОД =====
app.post('/api/admin/login', adminLimiter, (req, res) => {
  const { password } = req.body;
  if (typeof password !== 'string' || password !== ADMIN_PASSWORD) {
    log(`[SECURITY] Неудачная попытка входа — IP: ${req.ip}`);
    return res.status(401).json({ error: 'Неверный пароль' });
  }
  req.session.isAdmin = true;
  log(`Успешный вход в админку — IP: ${req.ip}`);
  res.json({ success: true });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy(() => res.json({ success: true }));
});

// ===== 11. ПРИЁМ СООБЩЕНИЯ =====
app.post('/api/contact', contactLimiter, async (req, res) => {
  try {
    let { name, email, message } = req.body;
    if (typeof name !== 'string' || typeof email !== 'string' || typeof message !== 'string') {
      return res.status(400).json({ error: 'Некорректный формат данных' });
    }

    name = sanitizeText(name);
    email = sanitizeText(email);
    message = sanitizeText(message);

    if (name.length < 2 || name.length > 100) return res.status(400).json({ error: 'Имя должно быть от 2 до 100 символов' });
    if (email.length < 5 || email.length > 254 || !email.includes('@')) return res.status(400).json({ error: 'Некорректный email' });
    if (message.length < 10 || message.length > 5000) return res.status(400).json({ error: 'Сообщение должно быть от 10 до 5000 символов' });

    await dbRun(`INSERT INTO messages (name, email, message) VALUES (?, ?, ?)`, [name, email, message]);
    log(`Новое сообщение от ${name} (${email})`);
    res.json({ success: true });
  } catch (err) {
    log(`[ERROR] Ошибка при сохранении: ${err.message}`);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ===== 12. СПИСОК СООБЩЕНИЙ С ПОИСКОМ =====
app.get('/api/messages', adminLimiter, requireAdmin, async (req, res) => {
  try {
    const search = (req.query.search || '').toString().trim();
    let rows;
    if (search) {
      const like = `%${search}%`;
      rows = await dbAll(
        `SELECT * FROM messages WHERE name LIKE ? OR email LIKE ? OR message LIKE ? ORDER BY created_at DESC`,
        [like, like, like]
      );
    } else {
      rows = await dbAll(`SELECT * FROM messages ORDER BY created_at DESC`);
    }
    res.json(rows);
  } catch (err) {
    log(`[ERROR] Ошибка при получении: ${err.message}`);
    res.status(500).json({ error: 'Ошибка базы данных' });
  }
});

// ===== 13. СТАТИСТИКА =====
app.get('/api/stats', adminLimiter, requireAdmin, async (req, res) => {
  try {
    const total = await dbGet(`SELECT COUNT(*) as c FROM messages`);
    const today = await dbGet(`SELECT COUNT(*) as c FROM messages WHERE DATE(created_at) = DATE('now')`);
    const unread = await dbGet(`SELECT COUNT(*) as c FROM messages WHERE is_read = 0`);
    res.json({ total: total.c, today: today.c, unread: unread.c });
  } catch (err) {
    log(`[ERROR] Ошибка статистики: ${err.message}`);
    res.status(500).json({ error: 'Ошибка' });
  }
});

// ===== 14. ПОМЕТИТЬ КАК ПРОЧИТАННОЕ =====
app.put('/api/messages/:id/read', adminLimiter, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    await dbRun(`UPDATE messages SET is_read = 1 WHERE id = ?`, [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка' });
  }
});

// ===== 15. УДАЛЕНИЕ =====
app.delete('/api/messages/:id', adminLimiter, requireAdmin, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: 'Некорректный ID' });
    await dbRun(`DELETE FROM messages WHERE id = ?`, [id]);
    log(`Сообщение #${id} удалено`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка удаления' });
  }
});

// ===== 16. ЭКСПОРТ В CSV =====
app.get('/api/export/csv', adminLimiter, requireAdmin, async (req, res) => {
  try {
    const rows = await dbAll(`SELECT * FROM messages ORDER BY created_at DESC`);
    let csv = 'ID;Дата;ФИО;Email;Сообщение;Прочитано\n';
    rows.forEach(r => {
      const date = new Date(r.created_at).toLocaleString('ru-RU');
      const msg = (r.message || '').replace(/"/g, '""').replace(/\n/g, ' ');
      csv += `${r.id};"${date}";"${r.name}";"${r.email}";"${msg}";${r.is_read ? 'Да' : 'Нет'}\n`;
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="messages.csv"');
    res.send('\uFEFF' + csv);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка экспорта' });
  }
});

// ===== 17. API: ЗАПИСЬ НА КОНСУЛЬТАЦИЮ =====
app.post('/api/book', contactLimiter, async (req, res) => {
  try {
    let { name, email, date } = req.body;
    if (!name || !email || !date) return res.status(400).json({ error: 'Заполните все поля' });

    name = sanitizeText(name);
    email = sanitizeText(email);
    date = sanitizeText(date);

    await dbRun(
      `INSERT INTO bookings (name, email, date, time) VALUES (?, ?, ?, ?)`, 
      [name, email, date, "00:00"]
    );
    log(`Новая запись: ${name} (${email}), Дата: ${date}`);
    res.json({ success: true });
  } catch (err) {
    log(`[ERROR] Ошибка записи: ${err.message}`);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ===== 18. 404 ДЛЯ API =====
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Метод API не найден' });
});

// ===== 19. СТРАНИЦА 404 =====
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, '404.html'));
});

// ===== 20. ОБРАБОТЧИК ОШИБОК =====
app.use((err, req, res, next) => {
  log(`[ERROR] ${err.stack}`);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

// ===== 21. GRACEFUL SHUTDOWN =====
process.on('SIGINT', () => {
  log('Завершение...');
  db.close(() => process.exit(0));
});

// ===== 22. ЗАПУСК (ВАЖНО ДЛЯ AMVERA) =====
app.listen(PORT, '0.0.0.0', () => {
  log(`✅ Сервер запущен на порту ${PORT}`);
  log(`🔑 Админка доступна по пути /admin.html`);
});