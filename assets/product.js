(() => {
  const { getJSON, src, t, el, translate, productCard, menu } = window.SL;
  const $ = (id) => document.getElementById(id);
  menu();

  const params = new URLSearchParams(location.search);
  const soft = params.get('soft');

  getJSON(soft ? 'content/software.json' : 'content/products.json').then((data) => {
    const list = data.items || data;
    const id = soft || params.get('id');
    const raw = list.find((x, i) => String(x.id || i) === id) || list[0];
    if (!raw) return;
    // программа приводится к виду товара, кадры с подписями остаются в shots
    const shots = soft ? (raw.shots || []) : [];
    const p = soft ? Object.assign({}, raw, { short: raw.tagline, short_en: raw.tagline_en, images: shots.map((x) => x.image), price: [raw.platform, raw.version && 'v' + raw.version].filter(Boolean).join(' · ') }) : raw;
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

    // галерея
    const images = (p.images || []).map(src);
    const main = $('pdMain'), thumbs = $('pdThumbs');
    let cur = 0;
    const ruUi = () => document.documentElement.lang === 'ru';
    // у кадра программы может быть вариант с русским интерфейсом
    const shotSrc = (i) => (shots[i] && shots[i].image_ru && ruUi() ? src(shots[i].image_ru) : images[i]);
    const pick = (i) => {
      cur = i;
      main.src = shotSrc(i);
      main.onload = () => main.parentElement.classList.toggle('tall', main.naturalHeight > main.naturalWidth);
      main.alt = name;
      if (shots[i] && shots[i].caption) { $('pdCaption').textContent = t(shots[i].caption, shots[i].caption_en); $('pdCaption').hidden = false; translate(); }
      [...thumbs.children].forEach((b, k) => b.classList.toggle('on', k === i));
    };
    images.forEach((path, i) => {
      const b = el('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Фото ' + (i + 1));
      const img = el('img');
      img.src = path; img.alt = ''; img.loading = 'lazy';
      b.append(img);
      b.addEventListener('click', () => pick(i));
      thumbs.append(b);
    });
    if (images.length) pick(0);
    if (soft) {
      main.style.cursor = 'zoom-in';
      main.addEventListener('click', () => window.open(main.src, '_blank', 'noopener'));
      new MutationObserver(() => { if (shots[cur] && shots[cur].image_ru) main.src = shotSrc(cur); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }
    if (images.length < 2) thumbs.hidden = true;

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
        if (images.length) v.poster = images[0];
        v.hidden = false;
        $('pdVideo').remove();
      } else $('pdVideo').src = p.video;
      $('pdVideoBox').hidden = false;
    }

    // остальные товары
    const others = list.filter((x) => x !== p);
    if (others.length) $('pdMore').replaceChildren(...others.map((x) => (soft ? SL.softCard(x) : productCard(x, list.indexOf(x)))));
    else $('pdMore').closest('section').hidden = true;

    translate();
  }).catch(console.error);
})();
