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

  // Страница запроса по VIN: добавляем пометку VIN в обращение
  if (document.body.dataset.page === 'vin') {
    const f = document.querySelector('.request-form');
    f && f.addEventListener('submit', () => {
      const v = f.elements.engine;
      if (v && v.value.trim() && !/^VIN/i.test(v.value.trim())) v.value = 'VIN ' + v.value.trim().toUpperCase();
    }, true);
  }
})();