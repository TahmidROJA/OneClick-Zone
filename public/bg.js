/* ===== Business-style live background: charts that animate with scroll ===== */
(function () {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.createElement('div'); root.id = 'biz-bg';
    const N = 14, BW = 40, GAP = 24, X0 = (1000 - (N * (BW + GAP) - GAP)) / 2;
    const bars = Array.from({ length: N }, (_, i) => {
        const h = 110 + i * 24 + Math.sin(i * 1.7) * 38, x = X0 + i * (BW + GAP);
        return { x, h, html: `<rect class="bar" x="${x}" y="${560 - h}" width="${BW}" height="${h}" rx="4" style="transform-origin:${x + BW / 2}px 560px"/>` };
    });
    const pts = Array.from({ length: 12 }, (_, i) => [60 + i * 80, 470 - i * 30 - Math.sin(i * 1.3) * 34]);
    const line = 'M' + pts.map(p => p.join(' ')).join(' L'), area = line + ' L940 560 L60 560 Z';
    const last = pts[pts.length - 1];
    const rings = [130, 200, 270].map((r, i) => `<g class="ring" data-i="${i}"><circle r="${r}" fill="none" stroke="rgba(52,211,153,.35)" stroke-width="1.2" stroke-dasharray="${i % 2 ? '3 14' : '60 22'}"/><circle cx="${r}" r="5" fill="#34d399"/></g>`).join('');
    root.innerHTML = `
      <div class="mb mb1"></div><div class="mb mb2"></div><div class="mb mb3"></div>
      <div class="biz-grid"></div>
      <svg viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="gBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34d399" stop-opacity=".5"/><stop offset="1" stop-color="#065f46" stop-opacity=".04"/></linearGradient>
          <linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2dd4bf" stop-opacity=".28"/><stop offset="1" stop-color="#2dd4bf" stop-opacity="0"/></linearGradient>
        </defs>
        <g stroke="rgba(167,243,208,.07)">${[140, 240, 340, 440, 540].map(y => `<line x1="0" x2="1000" y1="${y}" y2="${y}"/>`).join('')}</g>
        <g id="sc-bars" fill="url(#gBar)" stroke="rgba(52,211,153,.4)" stroke-width="1">${bars.map(b => b.html).join('')}</g>
        <g id="sc-line">
          <path id="ln-area" d="${area}" fill="url(#gArea)"/>
          <path id="ln" d="${line}" pathLength="1" fill="none" stroke="#5eead4" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1" stroke-dashoffset="1"/>
          ${pts.map(p => `<circle class="dot" cx="${p[0]}" cy="${p[1]}" r="4.5" fill="#021b13" stroke="#5eead4" stroke-width="2"/>`).join('')}
          <g id="ln-tag"><rect x="${last[0] - 36}" y="${last[1] - 46}" width="72" height="26" rx="13" fill="rgba(16,185,129,.2)" stroke="#34d399"/><text x="${last[0]}" y="${last[1] - 28}" text-anchor="middle" fill="#a7f3d0" font-size="14" font-weight="700" font-family="sans-serif">+24%</text></g>
        </g>
        <g id="sc-rings" transform="translate(500 300)">${rings}<circle r="6" fill="#a7f3d0"/></g>
      </svg>`;
    document.body.prepend(root);
    const prog = document.createElement('div'); prog.id = 'scroll-progress'; document.body.appendChild(prog);

    const $ = s => root.querySelector(s), barEls = [...root.querySelectorAll('.bar')], dots = [...root.querySelectorAll('.dot')], ringEls = [...root.querySelectorAll('.ring')];
    const mb = [$('.mb1'), $('.mb2'), $('.mb3')], grid = $('.biz-grid'), gBars = $('#sc-bars'), gLine = $('#sc-line'), gRings = $('#sc-rings'), ln = $('#ln'), areaEl = $('#ln-area'), tag = $('#ln-tag');
    // Each page starts on a different "scene"; on the long shop/orders pages scrolling plays all of them
    const BASE = { shop: [0, 1], staffs: [.5, 0], profile: [1, 0], rating: [.3, 0], orders: [.5, .5], contact: [.85, .15] };
    let section = 'shop', target = 0, cur = 0, scrollP = 0;
    const bell = (s, c, w) => Math.max(0, 1 - Math.abs(s - c) / w);

    function measure() {
        const max = document.documentElement.scrollHeight - innerHeight;
        scrollP = max > 60 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
        const [b, span] = BASE[section] || [0, 0];
        target = Math.min(1, b + scrollP * span);
        prog.style.transform = `scaleX(${scrollP})`;
    }
    function draw(now) {
        const t = now / 1000;
        cur += (target - cur) * (reduce ? 1 : .07);
        const s = cur, wb = bell(s, 0, .5), wl = bell(s, .5, .42), wr = bell(s, 1, .5);
        gBars.style.opacity = wb.toFixed(3);
        barEls.forEach((b, i) => { const k = Math.min(1, Math.max(0, wb * 1.7 - i * .035)); b.style.transform = `scaleY(${(k * (.97 + .03 * Math.sin(t * 1.1 + i))).toFixed(3)})`; });
        gLine.style.opacity = Math.min(1, wl * 1.4).toFixed(3);
        const k = Math.min(1, wl * 1.6);
        ln.style.strokeDashoffset = (1 - k).toFixed(3); areaEl.style.opacity = k.toFixed(3); tag.style.opacity = Math.max(0, k * 2 - 1).toFixed(3);
        dots.forEach((d, i) => d.style.opacity = Math.max(0, Math.min(1, k * 12 - i)).toFixed(2));
        gRings.style.opacity = Math.min(1, wr * 1.4).toFixed(3);
        ringEls.forEach((r, i) => r.setAttribute('transform', `rotate(${((i % 2 ? -1 : 1) * (s * 420 + t * (6 + i * 4))).toFixed(1)})`));
        mb[0].style.transform = `translate(${s * 22}vw, ${s * 14}vh)`;
        mb[1].style.transform = `translate(${-s * 18}vw, ${s * 22}vh) scale(${1 + s * .3})`;
        mb[2].style.transform = `translate(${s * 12}vw, ${-s * 24}vh)`;
        grid.style.backgroundPosition = `0 ${(scrollY * .25).toFixed(0)}px, 0 ${(scrollY * .25).toFixed(0)}px`;
        if (!reduce) requestAnimationFrame(draw);
    }
    addEventListener('scroll', measure, { passive: true }); addEventListener('resize', measure);
    const prev = window.switchSection;
    window.switchSection = function (id) { prev(id); section = id; setTimeout(measure, 50); measure(); if (reduce) requestAnimationFrame(draw); };
    new ResizeObserver(measure).observe(document.body);
    measure(); requestAnimationFrame(draw);
})();
