// Световые эффекты в духе пиксельного шоу: Anime.js (волны по точкам, буквы) и Motion (прокрутка).
// Если библиотеки не загрузились или человек выключил анимацию в системе, сайт выглядит как раньше.
(() => {
  const A = window.anime, M = window.Motion;
  if (!A || !M || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('lfx');
  const PAL = ['#2fe6e0', '#a35bff', '#ff3d8b'];
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 1. заголовки зажигаются по буквам, как диоды на костюме
  // текстовый узел заголовка не пересоздаём, а потом возвращаем тот же самый, иначе сломается переключение языка
  const lightUp = (h) => {
    const node = h.firstChild;
    if (!node || node.nodeType !== 3 || h.childNodes.length !== 1) return;
    M.inView(h, () => {
      const color = getComputedStyle(h).color;
      const frag = document.createDocumentFragment(), chars = [];
      node.nodeValue.split(/(\s+)/).forEach((w) => {
        if (!w) return;
        if (/^\s+$/.test(w)) { frag.append(w); return; }
        const word = document.createElement('span');
        word.className = 'lw';
        for (const ch of w) { const c = document.createElement('span'); c.textContent = ch; word.append(c); chars.push(c); }
        frag.append(word);
      });
      h.setAttribute('aria-label', node.nodeValue);
      h.replaceChildren(frag);
      A.animate(chars, {
        opacity: [0.12, 1],
        color: ['#2fe6e0', '#e9fffe', color],
        textShadow: ['0 0 0px rgba(47,230,224,0)', '0 0 22px rgba(47,230,224,.9)', '0 0 0px rgba(47,230,224,0)'],
        duration: 900,
        delay: A.stagger(24),
        ease: 'outQuad',
        onComplete: () => { h.replaceChildren(node); h.removeAttribute('aria-label'); },
      });
    }, { margin: '0px 0px -12% 0px' });
  };
  document.querySelectorAll('.head h2, .lab-text h2, .contact h2').forEach(lightUp);

  // 2. светодиодная матрица по всему сайту: точки за содержимым всё время переливаются волнами,
  // от курсора и от нажатия бегут кольца, вокруг курсора точки светятся. Рисуем на canvas, это легче тысяч элементов.
  {
    const cv = document.createElement('canvas');
    cv.className = 'led-bg';
    cv.setAttribute('aria-hidden', 'true');
    document.body.prepend(cv);
    const ctx = cv.getContext('2d');
    const touch = !fine;
    const GAP = touch ? 24 : 26, FPS = touch ? 30 : 60;
    let W = 0, H = 0, cols = 0, rows = 0, colors = [], dpr = 1;
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
    const P = PAL.map(hex);
    const mixc = (t) => { const a = t < 1 ? P[0] : P[1], b = t < 1 ? P[1] : P[2], k = t < 1 ? t : t - 1; return a.map((v, i) => Math.round(v + (b[i] - v) * k)); };
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cols = Math.ceil(W / GAP) + 1; rows = Math.ceil(H / GAP) + 1;
      colors = Array.from({ length: cols }, (_, x) => 'rgb(' + mixc(x / Math.max(1, cols - 1) * 2).join(',') + ')');
    };
    size();
    addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 150); });

    const rings = [];
    let mx = -1e4, my = -1e4, lastSpawn = 0, lastX = 0, lastY = 0, halo = 0;
    const ring = (x, y, power) => { rings.push({ x, y, t0: performance.now(), p: power }); if (rings.length > 14) rings.shift(); };
    addEventListener('pointermove', (e) => {
      mx = e.clientX; my = e.clientY; halo = 1;
      const now = performance.now();
      if (Math.hypot(mx - lastX, my - lastY) > 90 && now - lastSpawn > 160) { ring(mx, my, 0.55); lastSpawn = now; lastX = mx; lastY = my; }
    }, { passive: true });
    addEventListener('pointerdown', (e) => ring(e.clientX, e.clientY, 1), { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { mx = my = -1e4; });
    // сама по себе раз в несколько секунд проходит большая волна из случайного места
    let nextAuto = performance.now() + 900;

    let last = 0, raf = 0;
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 1000 / FPS - 2) return;
      last = now;
      if (now > nextAuto) { ring(Math.random() * W, Math.random() * H, 0.8); nextAuto = now + 3800 + Math.random() * 2500; }
      halo *= 0.985;
      const t = now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const live = [];
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i], age = (now - r.t0) / 1000;
        if (age > 2.2) { rings.splice(i, 1); continue; }
        live.push([r.x, r.y, age * 520, r.p * (1 - age / 2.2)]);
      }
      for (let x = 0; x < cols; x++) {
        ctx.fillStyle = colors[x];
        const px = x * GAP + GAP / 2;
        for (let y = 0; y < rows; y++) {
          const py = y * GAP + GAP / 2;
          // спокойное переливание: диагональная волна и лёгкое мерцание
          let v = 0.08 + 0.17 * (0.5 + 0.5 * Math.sin(px * 0.009 + py * 0.006 - t * 1.1)) * (0.6 + 0.4 * Math.sin(py * 0.013 + t * 0.7 + px * 0.002));
          for (const [rx, ry, rad, p] of live) {
            const d = Math.abs(Math.hypot(px - rx, py - ry) - rad);
            if (d < 70) v += p * (1 - d / 70);
          }
          if (halo > 0.02) { const dd = (px - mx) ** 2 + (py - my) ** 2; if (dd < 40000) v += 0.55 * halo * Math.exp(-dd / 9000); }
          if (v > 1) v = 1;
          ctx.globalAlpha = v;
          const s = 1.6 + v * 2.6;
          ctx.fillRect(px - s / 2, py - s / 2, s, s);
        }
      }
    };
    const run = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(draw); };
    document.addEventListener('visibilitychange', run);
    run();
  }

  // 3. шаги заказа соединяются светящейся линией по мере прокрутки, номер шага загорается
  const order = document.querySelector('.order');
  if (order) {
    const steps = [...order.children];
    const bars = steps.map((li) => { const b = document.createElement('i'); b.className = 'step-fill'; li.append(b); return b; });
    M.scroll((p) => {
      const n = steps.length;
      bars.forEach((b, i) => {
        const v = Math.max(0, Math.min(1, p * n - i));
        b.style.transform = `scaleX(${v})`;
        steps[i].classList.toggle('lit', v > 0.97);
      });
    }, { target: order, offset: ['start 85%', 'end 55%'] });
  }

  // 4. фото шоу и лаборатории сдвигаются чуть медленнее страницы, появляется глубина
  document.querySelectorAll('.show picture, .lab-img').forEach((p) => {
    p.classList.add('plx');
    M.scroll((v) => p.style.setProperty('--py', ((v - 0.5) * 9).toFixed(2) + '%'), { target: p, offset: ['start end', 'end start'] });
  });

  // 5. пункты меню в кнопке выезжают по одному
  const nav = document.getElementById('nav');
  if (nav) {
    new MutationObserver(() => {
      if (!nav.classList.contains('open')) return;
      M.animate(nav.querySelectorAll('a'), { opacity: [0, 1], x: [-14, 0] }, { delay: M.stagger(0.04), type: 'spring', visualDuration: 0.3, bounce: 0.2 });
    }).observe(nav, { attributes: true, attributeFilter: ['class'] });
  }
})();
