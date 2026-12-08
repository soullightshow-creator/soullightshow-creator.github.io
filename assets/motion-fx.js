// Движение на библиотеке Motion (motion.dev): пружины вместо обычных переходов.
// Если библиотека не загрузилась или человек выключил анимацию в системе, сайт работает как раньше.
window.SLFX = (() => {
  const M = window.Motion;
  if (!M || matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const { animate, scroll, inView, press } = M;
  document.documentElement.classList.add('mfx');
  const soft = { type: 'spring', visualDuration: 0.45, bounce: 0.22 };

  // 1. просмотр фото: снимок вырастает из миниатюры, по которой нажали
  let fromEl = null;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a.g, #pdMain');
    fromEl = a ? (a.querySelector('img') || a) : null;
  }, true);

  const open = async (img) => {
    const from = fromEl;
    fromEl = null;
    img.style.opacity = '0';
    try { await img.decode(); } catch (e) { /* фото ещё грузится, покажем как есть */ }
    img.style.opacity = '';
    const to = img.getBoundingClientRect();
    const f = from && from.getBoundingClientRect();
    if (f && f.width && to.width) {
      animate(img, {
        x: [f.left + f.width / 2 - (to.left + to.width / 2), 0],
        y: [f.top + f.height / 2 - (to.top + to.height / 2), 0],
        scale: [f.width / to.width, 1],
      }, soft);
    } else {
      animate(img, { scale: [0.9, 1], opacity: [0, 1] }, soft);
    }
  };
  // листание: новое фото въезжает с той стороны, куда листают
  const step = (img, d) => animate(img, { x: [d * 70, 0], opacity: [0, 1] }, { type: 'spring', visualDuration: 0.35, bounce: 0.15 });
  // закрытие: фото чуть уменьшается и гаснет вместе с фоном
  const close = (lb, img, done) => {
    Promise.all([
      animate(img, { scale: 0.94, opacity: 0 }, { duration: 0.16, ease: [0.23, 1, 0.32, 1] }),
      animate(lb, { opacity: 0 }, { duration: 0.18 }),
    ]).then(() => { done(); lb.style.opacity = ''; img.style.opacity = ''; img.style.transform = ''; });
  };

  // 2. блоки и карточки выходят на пружине, по очереди
  const reveal = (els, stagger) => {
    els.forEach((n, k) => {
      n.classList.add('rv');
      const i = stagger ? k % 4 : 0;
      inView(n, () => {
        n.classList.add('rv-m');
        animate(n, { opacity: [0, 1], y: [28, 0], scale: [0.96, 1] }, { ...soft, bounce: 0.25, delay: i * 0.07 })
          .then(() => {
            // после выхода снимаем свои стили, чтобы снова работало наведение
            n.classList.add('in');
            n.classList.remove('rv-m');
            n.style.transform = ''; n.style.opacity = '';
          });
      }, { margin: '0px 0px -8% 0px' });
    });
  };

  // 3. полоска прогресса прокрутки под меню
  const header = document.getElementById('top');
  if (header) {
    const bar = document.createElement('div');
    bar.className = 'scroll-bar';
    header.append(bar);
    scroll(animate(bar, { scaleX: [0, 1] }, { ease: 'linear' }));
  }

  // 4. кнопки пружинят: сжимаются при нажатии и отскакивают при отпускании
  press('.btn', (el) => {
    animate(el, { scale: 0.95 }, { type: 'spring', stiffness: 900, damping: 35 });
    return () => {
      const a = animate(el, { scale: 1 }, { type: 'spring', stiffness: 600, damping: 12 });
      a.then(() => { if (!el.matches(':active')) el.style.transform = ''; });
    };
  });

  return { open, step, close, reveal };
})();
