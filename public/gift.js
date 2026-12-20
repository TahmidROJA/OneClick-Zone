/* ===== Thank-you card with gift-opening animation (shown after an order) ===== */
(function () {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = document.createElement('div');
    el.id = 'gift-modal'; el.className = 'gift-modal hidden';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Order confirmed');
    el.innerHTML = `<div class="gift-backdrop"></div><canvas id="gift-confetti"></canvas>
      <div class="gift-wrap">
        <div class="gift-stage">
          <div class="gift-box"><div class="gift-lid"><i class="bow bow-l"></i><i class="bow bow-r"></i><i class="bow-knot"></i></div><div class="gift-body"></div></div>
          <div class="gift-card"><img src="images/thank-you-card.png" alt="Thank you for your order"><div class="gift-oid"><small>ORDER ID</small><b id="gift-oid"></b></div></div>
        </div>
        <div class="gift-actions"><button id="gift-track" class="g-primary" type="button">Track my parcel</button><button id="gift-save" type="button">Save card</button><button id="gift-copy" type="button">Copy order ID</button></div>
      </div>`;
    document.body.appendChild(el);
    const $ = id => document.getElementById(id), cv = $('gift-confetti'), ctx = cv.getContext('2d');
    let orderId = '', after = null, parts = [], raf = 0, timers = [];

    function burst(n, ox, oy) {
        const cols = ['#10b981', '#34d399', '#fbbf24', '#fde68a', '#f43f5e', '#a7f3d0', '#ffffff'];
        for (let i = 0; i < n; i++) {
            const a = Math.random() * 6.283, sp = 5 + Math.random() * 10;
            parts.push({ x: ox, y: oy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 9, w: 6 + Math.random() * 7, h: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .45, c: cols[i % cols.length], life: 0 });
        }
        if (!raf) raf = requestAnimationFrame(loop);
    }
    function loop() {
        ctx.clearRect(0, 0, innerWidth, innerHeight);
        parts = parts.filter(p => p.life < 240 && p.y < innerHeight + 30);
        parts.forEach(p => {
            p.vy += .27; p.vx *= .991; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life++;
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.min(1, (240 - p.life) / 60);
            ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
        });
        raf = parts.length ? requestAnimationFrame(loop) : 0;
        if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
    }
    function close() {
        timers.forEach(clearTimeout); timers = []; parts = [];
        el.classList.add('hidden'); el.classList.remove('play'); document.body.style.overflow = '';
        const cb = after; after = null; if (cb) cb();
    }

    window.showOrderGift = function (id, cb) {
        orderId = id; after = cb || null;
        $('gift-oid').textContent = id;
        const d = Math.min(devicePixelRatio || 1, 2);
        cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0);
        el.classList.toggle('reduced', reduce);
        el.classList.remove('hidden', 'play'); void el.offsetWidth; el.classList.add('play');
        document.body.style.overflow = 'hidden';
        if (!reduce) {
            const r = el.querySelector('.gift-box').getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + 40;
            timers.push(setTimeout(() => burst(110, ox, oy), 1500), setTimeout(() => burst(60, ox, oy), 1900), setTimeout(() => burst(40, innerWidth / 2, -10), 2700));
        }
    };

    $('gift-track').addEventListener('click', close);
    $('gift-copy').addEventListener('click', async e => {
        try { await navigator.clipboard.writeText(orderId); e.target.textContent = 'Copied ✓'; setTimeout(() => e.target.textContent = 'Copy order ID', 1800); } catch (err) { e.target.textContent = orderId; }
    });
    $('gift-save').addEventListener('click', () => {
        const img = el.querySelector('.gift-card img'), c = document.createElement('canvas');
        c.width = img.naturalWidth || 1748; c.height = img.naturalHeight || 1240;
        const x = c.getContext('2d'), k = c.width / 1748, font = '"Google Sans", Poppins, sans-serif';
        x.drawImage(img, 0, 0, c.width, c.height);
        x.textAlign = 'center'; x.fillStyle = '#5f4361';
        if ('letterSpacing' in x) x.letterSpacing = `${5 * k}px`;
        x.font = `600 ${33 * k}px ${font}`; x.fillText('ORDER ID', c.width / 2, 828 * k);
        x.font = `700 ${64 * k}px ${font}`; x.fillText(orderId, c.width / 2, 898 * k);
        c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${orderId}-thank-you.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !el.classList.contains('hidden')) close(); });
})();
