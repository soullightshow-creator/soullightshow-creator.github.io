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

  // 2. светодиодная матрица за блоком контактов: волна от центра, от курсора и от нажатия
  const contact = document.getElementById('contact');
  if (contact) {
    const box = document.createElement('div');
    box.className = 'led-grid';
    box.setAttribute('aria-hidden', 'true');
    contact.prepend(box);
    let dots = [], cols = 0, rows = 0, gap = 26, busy = 0, visible = false, idle = 0, lastW = 0;
    const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('');
    const build = () => {
      const r = contact.getBoundingClientRect();
      if (Math.abs(r.width - lastW) < 2 && dots.length) return;
      lastW = r.width;
      gap = r.width < 760 ? 22 : 26;
      cols = Math.min(64, Math.ceil(r.width / gap)); rows = Math.min(30, Math.ceil(r.height / gap));
      box.style.gridTemplateColumns = `repeat(${cols}, ${gap}px)`;
      box.style.gridAutoRows = gap + 'px';
      dots = [];
      const frag = document.createDocumentFragment();
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const d = document.createElement('i');
        const t = x / Math.max(1, cols - 1) * 2;
        d.style.background = t < 1 ? mix(PAL[0], PAL[1], t) : mix(PAL[1], PAL[2], t - 1);
        frag.append(d); dots.push(d);
      }
      box.replaceChildren(frag);
    };
    const wave = (from) => {
      const now = performance.now();
      if (now - busy < 700) return;
      busy = now;
      A.animate(dots, {
        opacity: [{ to: 1, duration: 220 }, { to: 0.12, duration: 1100 }],
        scale: [{ to: 2.1, duration: 220 }, { to: 1, duration: 1100 }],
        delay: A.stagger(42, { grid: [cols, rows], from }),
        ease: 'outQuad',
      });
    };
    const indexAt = (e) => {
      const r = box.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left - (r.width - cols * gap) / 2) / gap), y = Math.floor((e.clientY - r.top - (r.height - rows * gap) / 2) / gap);
      return Math.max(0, Math.min(rows - 1, y)) * cols + Math.max(0, Math.min(cols - 1, x));
    };
    build();
    addEventListener('resize', () => { clearTimeout(build.t); build.t = setTimeout(build, 200); });
    M.inView(contact, () => {
      visible = true;
      wave('center');
      idle = setInterval(() => wave(Math.floor(Math.random() * dots.length)), 6500);
      return () => { visible = false; clearInterval(idle); };
    }, { amount: 0.3 });
    contact.addEventListener('pointerdown', (e) => { if (!e.target.closest('a, button')) { busy = 0; wave(indexAt(e)); } });
    if (fine) contact.addEventListener('pointermove', (e) => { if (visible && !e.target.closest('a, button')) wave(indexAt(e)); });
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
