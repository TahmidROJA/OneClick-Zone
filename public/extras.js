/* ===== Page backgrounds (one professional image per page) + transitions ===== */
(function () {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const BG = {
        shop: 'images/backgrounds/bg-shop.webp', staffs: 'images/backgrounds/bg-staffs.webp', gallery: 'images/backgrounds/bg-gallery.webp',
        profile: 'images/backgrounds/bg-profile.webp', rating: 'images/backgrounds/bg-rating.webp',
        orders: 'images/backgrounds/bg-orders.webp', contact: 'images/backgrounds/bg-contact.webp'
    };

    // two stacked layers so one image can crossfade into the next
    const root = document.createElement('div');
    root.id = 'page-bg'; root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '<div class="pbg"></div><div class="pbg"></div>';
    document.body.prepend(root);
    const layers = [...root.children]; let front = 0, current = '';
    function setBg(id) {
        if (!BG[id] || id === current) return;
        current = id;
        const next = layers[1 - front], prev = layers[front];
        next.style.backgroundImage = `url("${BG[id]}")`;
        next.classList.add('on'); prev.classList.remove('on'); front = 1 - front;
    }
    setBg('shop');
    // warm the cache so page changes never flash
    setTimeout(() => Object.values(BG).forEach(u => { const i = new Image(); i.src = u; }), 600);

    // animated page change: current page fades out, background crossfades, new page eases in (app.js)
    const prev = window.switchSection;
    let token = 0;
    window.switchSection = function (id) {
        const my = ++token;
        setBg(id);
        const cur = document.querySelector('.section-view:not(.hidden)');
        if (reduce || !cur || cur.id === id + '-section') { prev(id); return; }
        cur.classList.add('section-leave');
        setTimeout(() => { cur.classList.remove('section-leave'); if (my === token) prev(id); }, 220);
    };

    // smooth close for existing modals (opening is animated in CSS)
    function fadeClose(fnName, modalId) {
        const orig = window[fnName], m = document.getElementById(modalId);
        if (!orig || !m) return;
        window[fnName] = function () {
            if (reduce || m.classList.contains('hidden') || m.classList.contains('leaving')) { orig(); return; }
            m.classList.add('leaving');
            setTimeout(() => { m.classList.remove('leaving'); orig(); }, 240);
        };
    }
    fadeClose('closeReviewModal', 'review-modal');
    fadeClose('closeImagePreview', 'image-lightbox-modal');
})();
