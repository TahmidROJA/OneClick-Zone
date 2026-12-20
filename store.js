// File-based storage (data/db.json): orders, per-order timelines and a full history log.
const fs = require('fs');
const path = require('path');

const DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const FILE = path.join(DIR, 'db.json');
const STAGES = ['Order Placed', 'Payment Received', 'Processing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'];
const CANCELLED = 'Cancelled';
const PAYMENTS = ['bKash', 'Nagad', 'Rocket', 'Card'];
const PROMO = { code: 'CLICK20', percent: 20, until: process.env.PROMO_END ? new Date(process.env.PROMO_END) : null };

fs.mkdirSync(DIR, { recursive: true });
let db;
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { db = { orders: [], history: [], counters: {} }; }

function save() {
    const tmp = FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, FILE); // atomic replace so a crash never leaves a half-written file
}
function log(type, orderId, detail) {
    db.history.push({ id: db.history.length + 1, at: new Date().toISOString(), type, orderId, detail });
}
function bad(msg) { const e = new Error(msg); e.status = 400; return e; }
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

function newOrderId() {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    db.counters[d] = (db.counters[d] || 0) + 1;
    return `OCZ-${d}-${String(db.counters[d]).padStart(4, '0')}`;
}

function createOrder(input = {}) {
    const c = input.customer || {};
    const customer = { name: clean(c.name, 80), phone: clean(c.phone, 20), address: clean(c.address, 300) };
    if (customer.name.length < 2) throw bad('Customer name is required');
    if (!/^[+\d][\d\s-]{6,18}$/.test(customer.phone)) throw bad('A valid phone number is required');
    if (customer.address.length < 5) throw bad('Delivery address is required');

    if (!Array.isArray(input.items) || !input.items.length || input.items.length > 100) throw bad('Cart is empty');
    const items = input.items.map(i => {
        const it = { id: Number(i.id), name: clean(i.name, 120), price: Number(i.price), qty: Math.floor(Number(i.qty)) };
        if (!it.name || !(it.price > 0) || !(it.qty >= 1 && it.qty <= 50)) throw bad('Invalid item in cart');
        return it;
    });

    const p = input.payment || {};
    if (!PAYMENTS.includes(p.method)) throw bad('Choose a payment method');
    const payment = { method: p.method };
    if (p.method !== 'Card') {
        payment.txnId = clean(p.txnId, 40).toUpperCase();
        payment.senderPhone = clean(p.senderPhone, 20);
        payment.last4 = clean(p.last4, 4);
        if (!payment.txnId || !payment.senderPhone) throw bad('Transaction ID and sender number are required');
    } else {
        payment.last4 = clean(p.last4, 4); // never store full card number / CVV
    }

    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    let promoCode = null, discount = 0;
    if (input.promoCode) {
        const code = clean(input.promoCode, 20).toUpperCase();
        if (code !== PROMO.code) throw bad('Invalid promo code');
        if (PROMO.until && new Date() > PROMO.until) throw bad('This promo code has expired');
        promoCode = PROMO.code; discount = Math.round(subtotal * PROMO.percent / 100);
    }

    const now = new Date().toISOString();
    const order = {
        orderId: newOrderId(), customer, items, payment, promoCode,
        subtotal, discount, total: subtotal - discount,
        status: STAGES[0], createdAt: now, updatedAt: now,
        timeline: [{ status: STAGES[0], at: now, note: 'Order received' }]
    };
    db.orders.push(order);
    log('order_created', order.orderId, { total: order.total, items: items.length, payment: payment.method, promoCode });
    save();
    return order;
}

function updateStatus(orderId, status, note) {
    const o = db.orders.find(x => x.orderId === orderId);
    if (!o) { const e = new Error('Order not found'); e.status = 404; throw e; }
    if (![...STAGES, CANCELLED].includes(status)) throw bad('Unknown status');
    if (o.status === 'Delivered' || o.status === CANCELLED) throw bad(`Order is already ${o.status.toLowerCase()}`);
    if (o.timeline.some(t => t.status === status)) throw bad('That status was already recorded');
    if (status !== CANCELLED && STAGES.indexOf(status) < STAGES.indexOf(o.status)) throw bad('Cannot move the parcel backwards');
    const at = new Date().toISOString(), n = clean(note, 200);
    o.timeline.push({ status, at, note: n });
    log('status_changed', orderId, { from: o.status, to: status, note: n });
    o.status = status; o.updatedAt = at;
    save();
    return o;
}

const maskName = n => { const p = n.split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0]; };
const publicView = o => ({
    orderId: o.orderId, buyer: maskName(o.customer.name),
    items: o.items.map(i => ({ name: i.name, qty: i.qty })), total: o.total, discount: o.discount,
    status: o.status, createdAt: o.createdAt, updatedAt: o.updatedAt, timeline: o.timeline
});
const list = () => [...db.orders].reverse();
const get = id => db.orders.find(o => o.orderId === String(id).toUpperCase());
const history = () => [...db.history].reverse();

module.exports = { STAGES, CANCELLED, createOrder, updateStatus, publicView, list, get, history };
