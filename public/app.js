/* ===== OCZ animated theme layer (visual only, no store logic touched) ===== */
(function () {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Background layers
    const bg = document.createElement('div');
    bg.innerHTML = '<div id="cursor-glow"></div>';
    while (bg.firstChild) document.body.prepend(bg.lastChild);

    // Logo ring + shimmer headline
    document.querySelector('nav .w-8.h-8')?.classList.add('logo-ring');
    document.querySelector('#shop-section h1')?.classList.add('shimmer-text');

    // Ticker
    const items = ['Free express shipping', 'Exclusive limited drops', 'New drops every week', 'bKash · Nagad · Rocket', 'Anime wall art & hoodies', 'Easy size help'];
    const row = items.concat(items).map(t => `<span>✦ ${t}</span>`).join('');
    const shop = document.getElementById('shop-section');
    if (shop) {
        const t = document.createElement('div');
        t.className = 'ticker';
        t.innerHTML = `<div class="ticker-track">${row}</div>`;
        shop.prepend(t);
    }

    // Cursor glow + card spotlight/tilt (event delegation survives re-renders)
    const glow = document.getElementById('cursor-glow');
    addEventListener('mousemove', e => {
        glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
        const card = e.target.closest?.('.glass-card');
        if (card) {
            const r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
            card.style.setProperty('--mx', x + 'px'); card.style.setProperty('--my', y + 'px');
            card.style.setProperty('--ry', ((x / r.width - .5) * 10).toFixed(2) + 'deg');
            card.style.setProperty('--rx', ((.5 - y / r.height) * 10).toFixed(2) + 'deg');
        }
    });

    // Scroll reveal for product cards (staggered), re-applied after filter re-render
    const io = new IntersectionObserver(es => es.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: .08 });
    function observeCards() {
        document.querySelectorAll('#product-grid > .glass-card').forEach((c, i) => {
            c.classList.add('reveal'); c.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(c);
        });
    }
    const grid = document.getElementById('product-grid');
    if (grid) new MutationObserver(observeCards).observe(grid, { childList: true });
    observeCards();

    // Active nav link + animated section switch (wraps existing function)
    const origSwitch = window.switchSection;
    window.switchSection = function (id) {
        origSwitch(id);
        const sec = document.getElementById(id + '-section');
        if (sec) { sec.classList.remove('section-enter'); void sec.offsetWidth; sec.classList.add('section-enter'); }
        document.querySelectorAll('.nav-link').forEach(l => l.classList.toggle('is-active', l.getAttribute('onclick')?.includes(`'${id}'`)));
        scrollTo({ top: 0, behavior: 'smooth' });
    };
    document.querySelector('.nav-link')?.classList.add('is-active');
})();

/* ===== Monthly promo bar ===== */
(function () {
    const bar = document.getElementById('promo-bar');
    if (!bar) return;
    const now = new Date();
    const month = now.toLocaleString('en', { month: 'long' });
    document.getElementById('promo-month').textContent = `· all of ${month}`;
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const timer = document.getElementById('promo-timer');
    function tick() {
        let d = end - new Date();
        if (d <= 0) { bar.remove(); return; }
        const dd = Math.floor(d / 864e5), hh = Math.floor(d % 864e5 / 36e5), mm = Math.floor(d % 36e5 / 6e4), ss = Math.floor(d % 6e4 / 1e3);
        timer.textContent = `Ends in ${dd}d ${String(hh).padStart(2, '0')}h ${String(mm).padStart(2, '0')}m ${String(ss).padStart(2, '0')}s`;
    }
    tick(); setInterval(tick, 1000);
    document.getElementById('promo-code').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText('Click20'); } catch (e) {
            const t = document.createElement('textarea'); t.value = 'Click20'; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
        }
        if (window.showGlassToast) showGlassToast('Promo code Click20 copied!');
    });
    document.getElementById('promo-close').addEventListener('click', () => {
        bar.classList.add('closing'); setTimeout(() => bar.remove(), 500);
    });
})();
