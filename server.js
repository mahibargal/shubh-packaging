/*
 * Shubh Enterprises - Wholesale Food Packaging App
 * Zero-dependency Node.js server (uses only built-in modules).
 * Run with:  node server.js
 */

const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const REVIEWS_FILE = path.join(DATA_DIR, 'reviews.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

async function readJson(file) {
  const raw = await fsp.readFile(file, 'utf-8');
  return JSON.parse(raw);
}

async function writeJsonAtomic(file, obj) {
  const tmp = file + '.tmp';
  await fsp.writeFile(tmp, JSON.stringify(obj, null, 2), 'utf-8');
  await fsp.rename(tmp, file);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    let tooLarge = false;
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 5 * 1024 * 1024) {
        tooLarge = true;
        req.destroy();
      }
    });
    req.on('end', () => {
      if (tooLarge) return reject(new Error('Payload too large'));
      resolve(data);
    });
    req.on('error', reject);
  });
}

async function isAuthorized(req) {
  const pass = req.headers['x-admin-password'];
  if (!pass) return false;
  try {
    const settings = await readJson(SETTINGS_FILE);
    return String(pass) === String(settings.adminPassword || '');
  } catch (e) {
    return false;
  }
}

function publicSettings(settings) {
  const clone = Object.assign({}, settings);
  delete clone.adminPassword;
  return clone;
}

async function handleApi(req, res, pathname) {
  const method = req.method.toUpperCase();

  // ---- Public: get products ----
  if (pathname === '/api/products' && method === 'GET') {
    const data = await readJson(PRODUCTS_FILE);
    return sendJson(res, 200, data);
  }

  // ---- Public: get settings (password stripped) ----
  if (pathname === '/api/settings' && method === 'GET') {
    const data = await readJson(SETTINGS_FILE);
    return sendJson(res, 200, publicSettings(data));
  }

  // ---- Admin: login check ----
  if (pathname === '/api/login' && method === 'POST') {
    const body = await readBody(req);
    let parsed = {};
    try { parsed = JSON.parse(body || '{}'); } catch (e) {}
    const settings = await readJson(SETTINGS_FILE);
    const ok = String(parsed.password || '') === String(settings.adminPassword || '');
    if (!ok) return sendJson(res, 401, { ok: false, error: 'Invalid password' });
    return sendJson(res, 200, { ok: true });
  }

  // ---- Admin: full settings (includes password) ----
  if (pathname === '/api/admin/settings' && method === 'GET') {
    if (!(await isAuthorized(req))) return sendJson(res, 401, { error: 'Unauthorized' });
    const data = await readJson(SETTINGS_FILE);
    return sendJson(res, 200, data);
  }

  // ---- Admin: save products ----
  if (pathname === '/api/products' && method === 'PUT') {
    if (!(await isAuthorized(req))) return sendJson(res, 401, { error: 'Unauthorized' });
    const body = await readBody(req);
    let parsed;
    try { parsed = JSON.parse(body); } catch (e) { return sendJson(res, 400, { error: 'Invalid JSON' }); }
    if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.categories)) {
      return sendJson(res, 400, { error: 'Expected { categories: [], products: [] }' });
    }
    await writeJsonAtomic(PRODUCTS_FILE, parsed);
    return sendJson(res, 200, { ok: true });
  }

  // ---- Public: get reviews ----
  if (pathname === '/api/reviews' && method === 'GET') {
    const data = await readJson(REVIEWS_FILE);
    const list = (data.reviews || []).filter(function (r) { return r.approved !== false; });
    return sendJson(res, 200, { reviews: list });
  }

  // ---- Public: submit a review ----
  if (pathname === '/api/reviews' && method === 'POST') {
    const body = await readBody(req);
    let parsed;
    try { parsed = JSON.parse(body); } catch (e) { return sendJson(res, 400, { error: 'Invalid JSON' }); }
    const name = String(parsed.name || '').trim().slice(0, 80);
    const text = String(parsed.text || '').trim().slice(0, 600);
    const role = String(parsed.role || '').trim().slice(0, 80);
    let rating = parseInt(parsed.rating, 10);
    if (!(rating >= 1 && rating <= 5)) rating = 5;
    if (!name || !text) return sendJson(res, 400, { error: 'Name and review text are required' });

    const data = await readJson(REVIEWS_FILE);
    if (!Array.isArray(data.reviews)) data.reviews = [];
    const review = {
      id: 'r' + Date.now().toString(36) + Math.floor(Math.random() * 1000).toString(36),
      name: name,
      role: role,
      rating: rating,
      text: text,
      date: new Date().toISOString(),
      approved: true
    };
    data.reviews.unshift(review);
    await writeJsonAtomic(REVIEWS_FILE, data);
    return sendJson(res, 200, { ok: true, review: review });
  }

  // ---- Admin: get all reviews (including hidden) ----
  if (pathname === '/api/admin/reviews' && method === 'GET') {
    if (!(await isAuthorized(req))) return sendJson(res, 401, { error: 'Unauthorized' });
    const data = await readJson(REVIEWS_FILE);
    return sendJson(res, 200, { reviews: data.reviews || [] });
  }

  // ---- Admin: replace reviews (moderation / delete) ----
  if (pathname === '/api/reviews' && method === 'PUT') {
    if (!(await isAuthorized(req))) return sendJson(res, 401, { error: 'Unauthorized' });
    const body = await readBody(req);
    let parsed;
    try { parsed = JSON.parse(body); } catch (e) { return sendJson(res, 400, { error: 'Invalid JSON' }); }
    if (!parsed || !Array.isArray(parsed.reviews)) {
      return sendJson(res, 400, { error: 'Expected { reviews: [] }' });
    }
    await writeJsonAtomic(REVIEWS_FILE, parsed);
    return sendJson(res, 200, { ok: true });
  }

  // ---- Admin: save settings ----
  if (pathname === '/api/settings' && method === 'PUT') {
    if (!(await isAuthorized(req))) return sendJson(res, 401, { error: 'Unauthorized' });
    const body = await readBody(req);
    let parsed;
    try { parsed = JSON.parse(body); } catch (e) { return sendJson(res, 400, { error: 'Invalid JSON' }); }
    const current = await readJson(SETTINGS_FILE);
    // Never let an empty password lock the admin out.
    if (!parsed.adminPassword) parsed.adminPassword = current.adminPassword;
    await writeJsonAtomic(SETTINGS_FILE, parsed);
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'Not found' });
}

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === '/' || rel === '') rel = '/index.html';
  // Prevent directory traversal.
  const safePath = path
    .normalize(rel)
    .replace(/^([.]{2}[\/\\])+/, '')
    .replace(/^[\/\\]+/, '');
  let filePath = path.join(PUBLIC_DIR, safePath);

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      // Fallback for clean routes like /admin -> admin.html
      const alt = path.join(PUBLIC_DIR, safePath + '.html');
      return fs.stat(alt, (e2, s2) => {
        if (e2 || !s2.isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
          return res.end('<h1>404 - Not Found</h1>');
        }
        streamFile(res, alt);
      });
    }
    streamFile(res, filePath);
  });
}

function streamFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    const parsed = url.parse(req.url);
    const pathname = parsed.pathname;

    if (pathname.startsWith('/api/')) {
      return await handleApi(req, res, pathname);
    }
    return serveStatic(req, res, pathname);
  } catch (err) {
    console.error('Server error:', err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: 'Internal server error' });
    } else {
      res.end();
    }
  }
});

server.listen(PORT, () => {
  console.log('\n  Shubh Enterprises app is running!');
  console.log('  -----------------------------------');
  console.log('  Website:      http://localhost:' + PORT + '/');
  console.log('  Admin panel:  http://localhost:' + PORT + '/admin');
  console.log('  (Stop the server anytime with Ctrl + C)\n');
});
