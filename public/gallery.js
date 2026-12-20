/* ===== Gallery: interactive categories for the new images + promo video ===== */
(function () {
    const VIDEO = 'images/' + encodeURIComponent('WhatsApp Video 2026-10-29 at 4.55.30 PM.mp4');
    const CATS = [
        { id: 'all', label: 'All' },
        { id: 'team', label: 'Team Cards' },
        { id: 'policy', label: 'Store Policies' },
        { id: 'brand', label: 'Brand' },
        { id: 'video', label: 'Video' }
    ];
    // file names are exactly the ones you uploaded
    const ITEMS = [
        { cat: 'team', src: 'images/card-1.png', title: 'Tahmid Faysal', sub: 'Chief Executive Officer · ID 261001', fit: 'contain' },
        { cat: 'team', src: 'images/card-2.png', title: 'Tanvir Hasan', sub: 'Product Designer · ID 261002', fit: 'contain' },
        { cat: 'team', src: 'images/card-3.png', title: 'Tahamid Zaman', sub: 'Sales Manager · ID 261003', fit: 'contain' },
        { cat: 'policy', src: 'images/profile-2.png', title: 'Store Policies & Rules', sub: 'Secure payments · Delivery timelines · Returns & exchanges', fit: 'contain', wide: true },
        { cat: 'brand', src: 'images/visiting-card.jpeg', title: 'OneClick Zone Visiting Card', sub: 'Our logo and brand identity', fit: 'cover' },
        { cat: 'brand', src: 'images/profile.png', title: 'Our CEO', sub: 'Tahmid Faysal, founder of OneClick Zone', fit: 'cover' },
        { cat: 'video', type: 'video', src: VIDEO, title: 'Product Showcase', sub: 'Hoodies, tees and new arrivals · 0:32', fit: 'cover' }
    ];

    const main = document.querySelector('main');
    const after = document.getElementById('staffs-section');
    if (!main) return;

    // ---------- Section markup ----------
    const sec = document.createElement('section');
    sec.id = 'gallery-section';
    sec.className = 'section-view hidden space-y-8';
    sec.innerHTML = `
        <div class="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-emerald-950/30">
            <div>
                <h1 class="text-3xl font-extrabold text-emerald-400">Gallery</h1>
                <p class="text-sm text-gray-400 mt-1">Meet the team, read our store policies and watch our latest drops. Tap anything to open it.</p>
            </div>
            <div id="gallery-pills" class="flex items-center space-x-2 overflow-x-auto pb-2 md:pb-0 custom-scrollbar" role="tablist" aria-label="Gallery categories"></div>
        </div>
        <div id="gallery-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"></div>`;
    (after && after.parentNode ? after.parentNode.insertBefore(sec, after.nextSibling) : main.appendChild(sec));

    const pills = sec.querySelector('#gallery-pills'), grid = sec.querySelector('#gallery-grid');
    let cat = 'all', list = [];
    const count = id => id === 'all' ? ITEMS.length : ITEMS.filter(i => i.cat === id).length;

    function renderPills() {
        pills.innerHTML = CATS.map(c => `<button type="button" role="tab" aria-selected="${c.id === cat}" data-cat="${c.id}" class="gal-pill category-pill px-5 py-2 rounded-full text-xs font-bold uppercase tracking-wider ${c.id === cat ? 'is-on' : ''}">${c.label}<span class="pill-count">${count(c.id)}</span></button>`).join('');
    }

    function renderGrid() {
        list = cat === 'all' ? ITEMS : ITEMS.filter(i => i.cat === cat);
        grid.innerHTML = list.map((it, i) => {
            const media = it.type === 'video'
                ? `<video src="${it.src}#t=1.5" muted loop playsinline preload="metadata" class="gal-media" style="object-fit:${it.fit}"></video><span class="gal-play" aria-hidden="true">▶</span>`
                : `<img src="${it.src}" alt="${it.title}" loading="lazy" class="gal-media" style="object-fit:${it.fit}">`;
            const tag = CATS.find(c => c.id === it.cat).label;
            return `<figure class="gal-item glass-card rounded-2xl overflow-hidden cursor-pointer ${it.wide ? 'sm:col-span-2' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="Open ${it.title}" style="animation-delay:${i * 70}ms">
                <div class="gal-frame ${it.fit === 'contain' ? 'gal-contain' : ''}">${media}<span class="gal-zoom">${it.type === 'video' ? 'Play video' : 'View'}</span></div>
                <figcaption class="p-4 space-y-1"><span class="text-[10px] font-extrabold uppercase tracking-widest text-emerald-500">${tag}</span>
                <h3 class="font-bold text-gray-100">${it.title}</h3><p class="text-xs text-gray-400">${it.sub}</p></figcaption></figure>`;
        }).join('');
    }

    pills.addEventListener('click', e => {
        const b = e.target.closest('.gal-pill'); if (!b || b.dataset.cat === cat) return;
        cat = b.dataset.cat; renderPills(); renderGrid();
    });

    // hover = muted preview of the video
    grid.addEventListener('mouseover', e => { const f = e.target.closest('.gal-item'); const v = f && f.querySelector('video'); if (v && !f.contains(e.relatedTarget)) v.play().catch(() => {}); });
    grid.addEventListener('mouseout', e => { const f = e.target.closest('.gal-item'); const v = f && f.querySelector('video'); if (v && !f.contains(e.relatedTarget)) { v.pause(); } });
    grid.addEventListener('click', e => { const f = e.target.closest('.gal-item'); if (f) open(+f.dataset.i); });
    grid.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('gal-item')) { e.preventDefault(); open(+e.target.dataset.i); } });

    // ---------- Lightbox ----------
    const lb = document.createElement('div');
    lb.id = 'gal-lightbox'; lb.className = 'gal-lb hidden';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Gallery viewer');
    lb.innerHTML = `<button type="button" class="gal-x" aria-label="Close">✕</button>
        <button type="button" class="gal-nav gal-prev" aria-label="Previous">‹</button>
        <div class="gal-stage"></div>
        <button type="button" class="gal-nav gal-next" aria-label="Next">›</button>
        <div class="gal-cap"><b></b><span></span><em></em></div>`;
    document.body.appendChild(lb);
    const stage = lb.querySelector('.gal-stage'), cap = lb.querySelector('.gal-cap');
    let idx = 0, closing = 0;

    function show(dir) {
        const it = list[idx]; if (!it) return;
        stage.querySelectorAll('video').forEach(v => v.pause());
        stage.innerHTML = it.type === 'video'
            ? `<video src="${it.src}" controls autoplay playsinline class="gal-big gal-in${dir < 0 ? '-l' : ''}"></video>`
            : `<img src="${it.src}" alt="${it.title}" class="gal-big gal-in${dir < 0 ? '-l' : ''}">`;
        cap.querySelector('b').textContent = it.title;
        cap.querySelector('span').textContent = it.sub;
        cap.querySelector('em').textContent = `${idx + 1} / ${list.length}`;
        lb.classList.toggle('single', list.length < 2);
    }
    function open(i) {
        clearTimeout(closing); idx = i; show(0);
        lb.classList.remove('hidden', 'leaving'); document.body.style.overflow = 'hidden';
    }
    function close() {
        if (lb.classList.contains('hidden') || lb.classList.contains('leaving')) return;
        stage.querySelectorAll('video').forEach(v => v.pause());
        lb.classList.add('leaving');
        closing = setTimeout(() => { lb.classList.add('hidden'); lb.classList.remove('leaving'); stage.innerHTML = ''; document.body.style.overflow = ''; }, 260);
    }
    const step = d => { idx = (idx + d + list.length) % list.length; show(d); };
    lb.querySelector('.gal-x').addEventListener('click', close);
    lb.querySelector('.gal-prev').addEventListener('click', () => step(-1));
    lb.querySelector('.gal-next').addEventListener('click', () => step(1));
    lb.addEventListener('click', e => { if (e.target === lb || e.target === stage) close(); });
    addEventListener('keydown', e => {
        if (lb.classList.contains('hidden')) return;
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') step(-1);
        else if (e.key === 'ArrowRight') step(1);
    });
    let tx = null;
    lb.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => {
        if (tx == null) return; const dx = e.changedTouches[0].clientX - tx; tx = null;
        if (Math.abs(dx) > 60 && list.length > 1) step(dx < 0 ? 1 : -1);
    });

    renderPills(); renderGrid();
})();
