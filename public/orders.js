/* ===== Orders, checkout and parcel timeline (talks to /api) ===== */
(function () {
    const $ = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = iso => new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    let seen = null, adminKey = sessionStorage.getItem('ocz_admin') || '', stages = [], promoApplied = false, poll = null;

    // If the page is opened from another local port (Live Server) or as a file, talk to the Node server on :3000
    const BASE = (location.protocol === 'file:' || ['5500', '5501', '5173', '8080', '8000'].includes(location.port)) ? 'http://localhost:3000' : '';
    async function api(path, opts = {}) {
        const headers = { 'Content-Type': 'application/json' };
        if (adminKey) headers['x-admin-key'] = adminKey;
        let r;
        try { r = await fetch(BASE + '/api' + path, { ...opts, headers }); }
        catch (e) { throw new Error('Cannot reach the server. Start it with "node server.js" and open http://localhost:3000'); }
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j && j.message ? j.message : `Server problem (HTTP ${r.status}). Stop the old server, run "node server.js" from the newest project folder, then open http://localhost:3000`);
        return j;
    }
    const toast = (m, t) => window.showGlassToast && showGlassToast(m, t || 'warning');

    // ---------- Timeline + cards ----------
    function timeline(o) {
        const got = {}; o.timeline.forEach(t => got[t.status] = t);
        const cancelled = o.status === 'Cancelled';
        const li = (title, t, cls) => `<li class="tl-item ${cls}"><span class="tl-dot"></span><div><p class="tl-title">${esc(title)}</p>` +
            (t ? `<p class="tl-time">${fmt(t.at)}</p>${t.note ? `<p class="tl-note">${esc(t.note)}</p>` : ''}` : '<p class="tl-time">Pending</p>') + '</div></li>';
        return '<ol class="tl">' + stages.map(s => li(s, got[s], (got[s] ? 'done ' : '') + (o.status === s ? 'current' : ''))).join('') +
            (cancelled ? li('Cancelled', got['Cancelled'], 'done cancelled') : '') + '</ol>';
    }

    function card(o, admin, open) {
        const idx = stages.indexOf(o.status), pct = o.status === 'Cancelled' ? 100 : Math.round(Math.max(idx, 0) / (stages.length - 1) * 100);
        const slug = o.status.toLowerCase().replace(/\s+/g, '-');
        const items = o.items.map(i => `${esc(i.name)} ×${i.qty}`).join(', ');
        const who = admin && o.customer ? esc(o.customer.name) : esc(o.buyer);
        let extra = '', ctrl = '';
        if (admin && o.customer) {
            extra = `<div class="order-admin"><p><b>Phone:</b> ${esc(o.customer.phone)}</p><p><b>Address:</b> ${esc(o.customer.address)}</p>` +
                `<p><b>Payment:</b> ${esc(o.payment.method)}${o.payment.txnId ? ' · TxnID ' + esc(o.payment.txnId) : ''}${o.payment.senderPhone ? ' · from ' + esc(o.payment.senderPhone) : ''}</p>` +
                `<p><b>Subtotal:</b> ${o.subtotal} ৳${o.promoCode ? ` · <b>${esc(o.promoCode)}</b> −${o.discount} ৳` : ''}</p></div>`;
            if (o.status !== 'Delivered' && o.status !== 'Cancelled') {
                const next = stages.slice(idx + 1).concat('Cancelled');
                ctrl = `<div class="order-ctrl"><select class="ctrl-status">${next.map(s => `<option>${esc(s)}</option>`).join('')}</select>` +
                    `<input class="ctrl-note" maxlength="200" placeholder="Note (courier, tracking no...)"><button class="btn-update" data-id="${esc(o.orderId)}">Update</button></div>`;
            }
        }
        return `<details class="order-card glass-panel${admin && o.status === 'Order Placed' ? ' needs-action' : ''}" data-id="${esc(o.orderId)}"${open ? ' open' : ''}><summary>` +
            `<div class="o-top"><span class="o-id">${esc(o.orderId)}</span><span class="o-pill st-${slug}">${esc(o.status)}</span>${admin && o.status === 'Order Placed' ? '<span class="o-new">NEEDS ACTION</span>' : ''}</div>` +
            `<div class="o-who"><b>${who}</b> bought ${items}</div>` +
            `<div class="o-bar"><i style="width:${pct}%"></i></div>` +
            `<div class="o-meta"><span>${fmt(o.createdAt)}</span><span>${o.total} ৳${o.discount ? ' (20% off)' : ''}</span></div></summary>` +
            `<div class="o-body">${extra}${timeline(o)}${ctrl}</div></details>`;
    }

    async function loadOrders(opts = {}) {
        const list = $('orders-list');
        try {
            const open = new Set([...list.querySelectorAll('details[open]')].map(d => d.dataset.id));
            if (opts.openId) open.add(opts.openId);
            const j = await api('/orders');
            stages = j.stages;
            const fresh = j.admin ? j.orders.filter(o => o.status === 'Order Placed') : [];
            if (j.admin) {
                const ids = new Set(j.orders.map(o => o.orderId));
                if (seen) j.orders.filter(o => !seen.has(o.orderId)).forEach(o => toast(`New order ${o.orderId} from ${o.customer.name}!`, 'success'));
                seen = ids;
            } else seen = null;
            const banner = fresh.length ? `<div class="admin-banner">🔔 ${fresh.length} new order${fresh.length > 1 ? 's' : ''} waiting. Open it, check the payment TxnID in your bKash/Nagad/Rocket app, then update the status to <b>Payment Received</b>.</div>` : '';
            list.innerHTML = banner + (j.orders.length ? j.orders.map(o => card(o, j.admin, open.has(o.orderId))).join('')
                : '<div class="glass-panel rounded-2xl p-10 text-center text-sm text-gray-400">No orders yet. Be the first to order! 🛍️</div>');
            $('admin-state').textContent = j.admin ? 'Admin mode ✓' : '';
            $('admin-btn').textContent = j.admin ? 'Log out' : 'Admin login';
            $('history-wrap').classList.toggle('hidden', !j.admin);
            if (j.admin) loadHistory();
        } catch (e) { if (!opts.silent) list.innerHTML = `<div class="glass-panel rounded-2xl p-8 text-center text-sm text-amber-400">${esc(e.message)}</div>`; }
    }

    async function loadHistory() {
        try {
            const j = await api('/history');
            $('history-list').innerHTML = j.history.slice(0, 200).map(h => {
                const d = h.detail || {};
                const txt = h.type === 'order_created' ? `Order placed · ${d.total} ৳ · ${d.items} item(s) · ${esc(d.payment)}`
                    : `Status ${esc(d.from)} → <b>${esc(d.to)}</b>${d.note ? ' · ' + esc(d.note) : ''}`;
                return `<div class="p-3 text-xs flex flex-wrap gap-x-4 gap-y-1"><span class="text-gray-500">${fmt(h.at)}</span><span class="font-mono text-emerald-400">${esc(h.orderId)}</span><span class="text-gray-300">${txt}</span></div>`;
            }).join('') || '<p class="p-4 text-xs text-gray-500">No history yet.</p>';
        } catch (e) { /* ignore */ }
    }

    // ---------- Events ----------
    $('track-form').addEventListener('submit', async e => {
        e.preventDefault();
        const id = $('track-id').value.trim();
        if (!id) return;
        try {
            const j = await api('/orders/' + encodeURIComponent(id)); stages = j.stages;
            $('track-result').innerHTML = card(j.order, !!j.order.customer, true);
        } catch (err) { $('track-result').innerHTML = `<div class="glass-panel rounded-2xl p-5 text-sm text-amber-400">${esc(err.message)}</div>`; }
    });

    $('admin-form').addEventListener('submit', async e => {
        e.preventDefault();
        if (adminKey) { adminKey = ''; sessionStorage.removeItem('ocz_admin'); return loadOrders(); }
        const k = $('admin-key').value.trim(); if (!k) return;
        adminKey = k;
        try { await api('/admin/check'); sessionStorage.setItem('ocz_admin', k); $('admin-key').value = ''; toast('Admin mode enabled', 'success'); }
        catch (err) { adminKey = ''; toast('Wrong admin key'); $('admin-state').textContent = 'Wrong key. Copy it from the server terminal (or data/admin-key.txt).'; $('admin-state').style.color = '#fbbf24'; return; }
        $('admin-state').style.color = ''; loadOrders();
    });

    $('orders-list').addEventListener('click', async e => {
        const b = e.target.closest('.btn-update'); if (!b) return;
        const box = b.closest('.order-ctrl');
        try {
            await api(`/orders/${encodeURIComponent(b.dataset.id)}/status`, { method: 'PATCH', body: JSON.stringify({ status: box.querySelector('.ctrl-status').value, note: box.querySelector('.ctrl-note').value }) });
            toast('Parcel status updated', 'success'); loadOrders({ openId: b.dataset.id });
        } catch (err) { toast(err.message); }
    });

    // ---------- Promo preview + totals ----------
    $('promo-apply').addEventListener('click', () => {
        const ok = $('promo-input').value.trim().toLowerCase() === 'click20';
        promoApplied = ok; window.updateCartDetails();
        toast(ok ? 'Promo Click20 applied: 20% off!' : 'Invalid promo code', ok ? 'success' : 'warning');
    });
    const origUpdate = window.updateCartDetails;
    window.updateCartDetails = function () {
        origUpdate();
        const sub = cart.reduce((a, p) => a + p.price, 0), disc = promoApplied ? Math.round(sub * .2) : 0, total = sub - disc;
        $('checkout-discount-row').classList.toggle('hidden', !disc);
        $('checkout-discount').textContent = `-${disc} ৳`;
        $('checkout-total').innerText = `${total} ৳`;
        ['mfs-amount', 'card-amount'].forEach(id => { if ($(id)) $(id).value = total; });
    };

    // ---------- Checkout -> backend ----------
    window.executeVirtualOrder = async function () {
        if (!cart.length) return toast('Your shopping cart is currently empty!');
        if (!selectedPaymentMethod) return toast('Please select a payment channel first.');
        const v = id => $(id).value.trim();
        const name = v('ck-name'), phone = v('ck-phone'), address = v('ck-address');
        if (!name || !phone || !address) return toast('Please fill in your delivery name, phone and address.');
        const payment = { method: selectedPaymentMethod };
        if (['bKash', 'Nagad', 'Rocket'].includes(selectedPaymentMethod)) {
            if (!v('mfs-sender') || !v('mfs-txnid') || !v('mfs-digits')) return toast('Please fill in all transaction fields.');
            if (!/^\d{4}$/.test(v('mfs-digits'))) return toast('Enter exactly the last 4 digits of your account.');
            Object.assign(payment, { senderPhone: v('mfs-sender'), txnId: v('mfs-txnid'), last4: v('mfs-digits') });
        } else {
            if (!v('card-name') || !v('card-number') || !v('card-expiry') || !v('card-cvv') || !v('card-billing')) return toast('Please enter all card details.');
            if (!/^\d{3}$/.test(v('card-cvv'))) return toast('Invalid CVV format entered.');
            payment.last4 = v('card-number').replace(/\D/g, '').slice(-4); // only last 4 leave the browser
        }
        const grouped = new Map();
        cart.forEach(p => grouped.has(p.id) ? grouped.get(p.id).qty++ : grouped.set(p.id, { id: p.id, name: p.name, price: p.price, qty: 1 }));
        try {
            const j = await api('/orders', { method: 'POST', body: JSON.stringify({ customer: { name, phone, address }, items: [...grouped.values()], payment, promoCode: promoApplied ? 'Click20' : '' }) });
            toast(`Order ${j.orderId} placed successfully!`, 'success');
            cart = []; promoApplied = false; window.updateCartDetails();
            ['ck-name', 'ck-phone', 'ck-address', 'promo-input', 'mfs-sender', 'mfs-txnid', 'mfs-digits', 'card-name', 'card-number', 'card-expiry', 'card-cvv', 'card-billing'].forEach(id => $(id).value = '');
            $('mfs-payment-fields').classList.add('hidden'); $('card-payment-fields').classList.add('hidden');
            selectedPaymentMethod = '';
            document.querySelectorAll('.payment-method-btn').forEach(b => { b.classList.remove('border-emerald-500', 'text-emerald-400'); b.classList.add('border-emerald-900/20', 'text-gray-400'); });
            loadOrders({ openId: j.orderId, silent: true });
            window.showOrderGift(j.orderId, () => { window.switchSection('orders'); loadOrders({ openId: j.orderId }); });
        } catch (e) { toast(e.message); }
    };

    // ---------- Load / auto-refresh when the Orders tab is open ----------
    const prevSwitch = window.switchSection;
    window.switchSection = function (id) {
        prevSwitch(id);
        clearInterval(poll);
        if (id === 'orders') { loadOrders(); poll = setInterval(() => loadOrders({ silent: true }), 15000); }
    };
})();
