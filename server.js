// OneClick Zone server: static site + orders API (data stored in ./data/db.json)
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const store = require('./store');

const app = express();
const PORT = process.env.PORT || 3000;
const fs = require('fs');
// Admin key: ADMIN_KEY env var, else a random key generated once and saved in data/admin-key.txt
function loadAdminKey() {
    if (process.env.ADMIN_KEY) return process.env.ADMIN_KEY.trim();
    const dir = process.env.DATA_DIR || path.join(__dirname, 'data'), file = path.join(dir, 'admin-key.txt');
    try { const k = fs.readFileSync(file, 'utf8').trim(); if (k) return k; } catch (e) { /* first run */ }
    const k = crypto.randomBytes(6).toString('hex');
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, k + '\n');
    return k;
}
const ADMIN_KEY = loadAdminKey();

// Allow the page to call this API when it is opened from another local port (e.g. VS Code Live Server)
app.use((req, res, next) => {
    const o = req.get('origin');
    if (o && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o)) {
        res.set({ 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'Content-Type, x-admin-key', 'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS', Vary: 'Origin' });
        if (req.method === 'OPTIONS') return res.sendStatus(204);
    }
    next();
});
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const isAdmin = req => {
    const a = Buffer.from(String(req.get('x-admin-key') || '')), b = Buffer.from(ADMIN_KEY);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const needAdmin = (req, res, next) => isAdmin(req) ? next() : res.status(401).json({ success: false, message: 'Admin key required' });
const wrap = fn => (req, res) => {
    try { res.json(fn(req, res)); }
    catch (e) { res.status(e.status || 500).json({ success: false, message: e.status ? e.message : 'Server error' }); if (!e.status) console.error(e); }
};

// Public: masked list of recent purchases (admins get full details)
app.get('/api/orders', wrap(req => {
    const admin = isAdmin(req);
    return { success: true, admin, stages: store.STAGES, orders: store.list().slice(0, 100).map(o => admin ? o : store.publicView(o)) };
}));

app.get('/api/orders/:id', wrap(req => {
    const o = store.get(req.params.id);
    if (!o) { const e = new Error('Order not found'); e.status = 404; throw e; }
    return { success: true, stages: store.STAGES, order: isAdmin(req) ? o : store.publicView(o) };
}));

app.post('/api/orders', wrap(req => {
    const o = store.createOrder(req.body);
    return { success: true, orderId: o.orderId, order: store.publicView(o) };
}));

// Admin only
app.patch('/api/orders/:id/status', needAdmin, wrap(req => ({ success: true, order: store.updateStatus(String(req.params.id).toUpperCase(), req.body.status, req.body.note) })));
app.get('/api/history', needAdmin, wrap(() => ({ success: true, history: store.history() })));
app.get('/api/admin/check', needAdmin, (req, res) => res.json({ success: true }));

app.listen(PORT, () => {
    console.log(`OneClick Zone running on http://localhost:${PORT}`);
    console.log(`\n>>> ADMIN KEY (type it in Orders page -> Admin login): ${ADMIN_KEY}\n`);
});
