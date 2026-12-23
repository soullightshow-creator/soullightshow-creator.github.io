// Широкий экран: переключение программ, ленты галереи, своя кнопка у ролика шоу.
(() => {
  if (!matchMedia('(min-width: 1001px)').matches) return;
  const watch = (el, fn) => { const run = () => { if (fn()) mo.disconnect(); }; const mo = new MutationObserver(run); mo.observe(el, { childList: true }); run(); };

  const soft = document.getElementById('softCards');
  if (soft) watch(soft, () => {
    const cards = [...soft.children]; if (!cards.length) return false;
    const on = (c) => cards.forEach((x) => x.classList.toggle('on', x === c));
    cards.forEach((c) => { c.addEventListener('pointerenter', () => on(c)); c.addEventListener('focus', () => on(c)); });
    on(cards[0]); return true;
  });

  const grid = document.getElementById('grid');
  if (grid) watch(grid, () => {
    const g = [...grid.querySelectorAll('.g')]; if (!g.length) return false;
    const rows = [0, 1].map((r) => { const d = document.createElement('div'); d.className = 'rib'; d.append(...g.filter((_, i) => i % 2 === r)); return d; });
    g.forEach((a) => { a.querySelector('img').loading = 'eager'; });
    grid.classList.add('ribs'); grid.replaceChildren(...rows); return true;
  });

  const reel = document.querySelector('.reel'), v = reel && reel.querySelector('video');
  if (v) {
    v.controls = false;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'reel-play'; const h = reel.querySelector('h3'); h.id = h.id || 'reelTitle'; b.setAttribute('aria-labelledby', h.id); // имя кнопки меняется вместе с языком
    b.innerHTML = '<svg viewBox="0 0 24 28" fill="currentColor" aria-hidden="true"><path d="M1 1.5v25L23 14z"/></svg>';
    b.addEventListener('click', () => { v.controls = true; v.play(); v.focus(); reel.classList.add('playing'); });
    v.addEventListener('ended', () => { v.controls = false; reel.classList.remove('playing'); v.load(); });
    reel.append(b);
  }
})();
