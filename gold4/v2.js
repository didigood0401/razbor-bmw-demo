'use strict';
(() => {
  // Карусели: стрелки и свайп
  document.querySelectorAll('[data-carousel]').forEach(box => {
    const track = box.querySelector('[data-track]');
    if (!track) return;
    const mk = (cls, label, txt) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'car-nav ' + cls; b.setAttribute('aria-label', label); b.textContent = txt; return b; };
    const prev = mk('prev', 'Назад', '‹'), next = mk('next', 'Вперёд', '›');
    box.append(prev, next);
    const step = () => Math.max(260, track.clientWidth * .8);
    prev.onclick = () => track.scrollBy({left: -step(), behavior: 'smooth'});
    next.onclick = () => track.scrollBy({left: step(), behavior: 'smooth'});
    const update = () => { prev.disabled = track.scrollLeft < 4; next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; };
    track.addEventListener('scroll', update, {passive: true});
    addEventListener('resize', update);
    new MutationObserver(update).observe(track, {childList: true});
    update(); setTimeout(update, 500);
  });

  // Новости из канала: news.json (обновляется из канала), запасной список внутри
  const list = document.querySelector('#news-list');
  if (list) {
    const fallback = [
      {date: '2 декабря', title: 'Замена цепи ГРМ на N20B20', text: 'Видеоразбор работы: дефектовка, замена цепи и натяжителя.', url: 'https://max.ru/channel_MRZclub_engine'},
      {date: '28 ноября', title: 'Гильзовка блока N63', text: 'Этапы мехобработки и проверка после сборки.', url: 'https://max.ru/channel_MRZclub_engine'},
      {date: '25 ноября', title: 'Приняли двигатель из региона', text: 'Как мы организуем приём и отправку снятых моторов.', url: 'https://t.me/MRZclub_engine'},
      {date: '20 ноября', title: 'Стук в моторе N20B20A', text: 'Разбор случая: причина, ремонт, результат.', url: 'https://t.me/MRZclub_engine'},
      {date: '15 ноября', title: 'Новое поступление запчастей', text: 'ГБЦ, блоки и детали моторной группы с разборки.', url: 'https://t.me/MRZclub_engine'}
    ];
    const render = items => list.replaceChildren(...items.slice(0, 12).map(n => {
      const a = document.createElement('a'); a.className = 'news-card'; a.href = n.url || 'https://t.me/MRZclub_engine'; a.target = '_blank'; a.rel = 'noopener';
      const t = document.createElement('time'); t.textContent = n.date || '';
      const b = document.createElement('b'); b.textContent = n.title || '';
      a.append(t, b);
      if (n.text) { const s = document.createElement('span'); s.textContent = n.text; a.append(s); }
      return a;
    }));
    render(fallback);
    fetch('news.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : Promise.reject()).then(j => { if (Array.isArray(j) && j.length) render(j); }).catch(() => {});
  }

  // Страница запроса по VIN: добавляем пометку VIN в обращение
  if (document.body.dataset.page === 'vin') {
    const f = document.querySelector('.request-form');
    f && f.addEventListener('submit', () => {
      const v = f.elements.engine;
      if (v && v.value.trim() && !/^VIN/i.test(v.value.trim())) v.value = 'VIN ' + v.value.trim().toUpperCase();
    }, true);
  }
})();