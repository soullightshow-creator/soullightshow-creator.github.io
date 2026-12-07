(() => {
  const { getJSON, src, t, el, translate, productCard, menu } = window.SL;
  const $ = (id) => document.getElementById(id);
  menu();

  const params = new URLSearchParams(location.search);
  const soft = params.get('soft');

  getJSON(soft ? 'content/software.json' : 'content/products.json').then((data) => {
    const list = (data.items || data).filter((x) => !x.hidden);
    const id = soft || params.get('id');
    const raw = list.find((x, i) => String(x.id || i) === id) || list[0];
    if (!raw) return;
    // программа приводится к виду товара
    const p = soft ? Object.assign({}, raw, { short: raw.tagline, short_en: raw.tagline_en, price: [raw.platform, raw.version && 'v' + raw.version].filter(Boolean).join(' · ') }) : raw;
    if (soft) {
      $('pd').classList.add('pd-soft');
      $('crumbUp').textContent = 'Программы';
      $('crumbUp').href = 'index.html#software';
      $('pdCta').textContent = 'Спросить о программе';
      $('pdTrust').hidden = true;
      $('pdMoreTitle').textContent = 'Другие программы';
    }

    const name = t(p.name, p.name_en);
    if (window.I18N) window.I18N.setTitle(name + '. SOUL LIGHT', (p.name_en || name) + '. SOUL LIGHT');
    else document.title = name + '. SOUL LIGHT';
    $('crumb').textContent = name;
    $('pdName').textContent = name;
    $('pdText').textContent = t(p.text, p.text_en) || t(p.short, p.short_en);
    $('pdPrice').textContent = p.price || 'Цена по запросу';
    if (p.badge) { $('pdBadge').textContent = p.badge; $('pdBadge').hidden = false; }

    // у программы свои наборы кадров и роликов для русского и английского интерфейса
    const ruUi = () => document.documentElement.lang === 'ru';
    const byLang = (en, ru) => (ruUi() && ru && ru.length ? ru : en) || [];
    const shotList = () => (soft ? byLang(raw.shots, raw.shots_ru) : (p.images || []).map((image) => ({ image })));

    // галерея
    const main = $('pdMain'), thumbs = $('pdThumbs');
    let shots = [], cur = 0;
    // стрелки у ленты миниатюр, появляются только с той стороны, где за краем есть ещё фото
    const strip = el('div', 'pd-strip');
    thumbs.before(strip); strip.append(thumbs);
    const arrows = [-1, 1].map((d) => {
      const b = el('button', 'pd-arr ' + (d < 0 ? 'prev' : 'next'), d < 0 ? '‹' : '›');
      b.type = 'button';
      b.setAttribute('aria-label', d < 0 ? 'Назад' : 'Дальше');
      b.addEventListener('click', () => thumbs.scrollBy({ left: d * thumbs.clientWidth * 0.8, behavior: 'smooth' }));
      strip.append(b);
      return b;
    });
    const edges = () => {
      const max = thumbs.scrollWidth - thumbs.clientWidth - 2;
      arrows[0].hidden = thumbs.hidden || thumbs.scrollLeft <= 2;
      arrows[1].hidden = thumbs.hidden || thumbs.scrollLeft >= max;
      strip.classList.toggle('more-l', !arrows[0].hidden);
      strip.classList.toggle('more-r', !arrows[1].hidden);
    };
    thumbs.addEventListener('scroll', edges, { passive: true });
    addEventListener('resize', edges);
    const pick = (i) => {
      cur = i;
      const s = shots[i];
      main.src = src(s.image);
      main.onload = () => main.parentElement.classList.toggle('tall', main.naturalHeight > main.naturalWidth);
      main.alt = name;
      $('pdCaption').hidden = !s.caption;
      if (s.caption) { $('pdCaption').textContent = t(s.caption, s.caption_en); translate(); }
      [...thumbs.children].forEach((b, k) => b.classList.toggle('on', k === i));
      // выбранная миниатюра встаёт в середину ленты, так соседние фото сами подъезжают
      const b = thumbs.children[i];
      if (b && thumbs.scrollWidth > thumbs.clientWidth) thumbs.scrollTo({ left: b.offsetLeft - (thumbs.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    };
    const gallery = () => {
      shots = shotList();
      thumbs.replaceChildren(...shots.map((s, i) => {
        const b = el('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Фото ' + (i + 1));
        const img = el('img');
        img.src = src(s.image); img.alt = ''; img.loading = 'lazy';
        b.append(img);
        b.addEventListener('click', () => pick(i));
        return b;
      }));
      thumbs.hidden = shots.length < 2;
      $('pdMain').parentElement.hidden = !shots.length;
      if (shots.length) pick(0);
      requestAnimationFrame(edges);
    };
    gallery();

    // короткие ролики без звука, играют по кругу как гифки
    const clips = () => {
      const rows = soft ? byLang(raw.clips, raw.clips_ru) : [];
      $('pdClipsBox').hidden = !rows.length;
      $('pdClips').replaceChildren(...rows.map((c) => {
        const v = el('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'none';
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        if (c.poster) v.poster = src(c.poster);
        v.src = src(c.src);
        SL.autoplay(v);
        return v;
      }));
    };
    clips();

    // фото открывается на весь экран и листается стрелками, клавишами или пальцем
    main.style.cursor = 'zoom-in';
    main.addEventListener('click', () => SL.view(shots.map((s) => ({
      src: src(s.image), alt: name, caption: (ruUi() ? s.caption : s.caption_en || s.caption) || '',
    })), cur));
    if (soft) {
      let shown = ruUi();
      new MutationObserver(() => { if (ruUi() !== shown) { shown = ruUi(); gallery(); clips(); translate(); } })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    // блоки показываются только если заполнены
    const pairs = (arr) => (arr || []).filter((x) => x && x.ru);
    const fill = (arr, listId, boxId) => {
      const rows = pairs(arr);
      if (!rows.length) { $(boxId).hidden = true; return; }
      rows.forEach((x) => $(listId).append(el('li', '', t(x.ru, x.en))));
    };
    fill(p.features, 'pdFeatures', 'pdFeaturesBox');
    fill(p.kit, 'pdKit', 'pdKitBox');
    const specs = (p.specs || []).filter((x) => x && x.name);
    if (specs.length) {
      specs.forEach((x) => $('pdSpecs').append(el('dt', '', t(x.name, x.name_en)), el('dd', '', t(x.value, x.value_en))));
      $('pdSpecsBox').hidden = false;
    }
    if (p.video) {
      // файл с сайта показываем плеером, ссылку с YouTube и других площадок встраиваем
      if (/\.(mp4|webm)(\?.*)?$/i.test(p.video)) {
        const v = $('pdClip');
        v.src = src(p.video);
        if (shots.length) v.poster = src(shots[0].image);
        v.hidden = false;
        $('pdVideo').remove();
      } else $('pdVideo').src = p.video;
      $('pdVideoBox').hidden = false;
    }

    // остальные товары или программы
    const others = list.filter((x) => x !== raw);
    if (others.length) $('pdMore').replaceChildren(...others.map((x) => (soft ? SL.softCard(x) : productCard(x, list.indexOf(x)))));
    else $('pdMore').closest('section').hidden = true;

    translate();
  }).catch(console.error);
})();
