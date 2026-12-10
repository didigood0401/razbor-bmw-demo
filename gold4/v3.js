'use strict';

/* ---------- «Шесть шагов до гарантии»: умный аккордеон ---------- */
(() => {
  const list = document.querySelector('.repair-steps');
  if (!list) return;
  const steps = [...list.querySelectorAll('.repair-step')];
  const counter = document.querySelector('#process-current');
  const progress = document.querySelector('.process-progress');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const titles = steps.map(s => s.querySelector('h3').textContent.trim());
  let current = -1, furthest = -1, touched = false, timer = 0;

  steps.forEach((li, i) => {
    li.classList.remove('active');
    const kicker = li.querySelector('.step-kicker'), h3 = li.querySelector('h3');
    const rest = [...li.children].filter(n => n !== kicker && n !== h3);
    const head = document.createElement('div');
    head.className = 'rs-head'; head.setAttribute('role', 'button'); head.tabIndex = 0;
    head.setAttribute('aria-expanded', 'false'); head.id = 'rs-head-' + i;
    const body = document.createElement('div'); body.className = 'rs-body'; body.id = 'rs-body-' + i;
    body.setAttribute('role', 'region'); body.setAttribute('aria-labelledby', head.id);
    head.setAttribute('aria-controls', body.id);
    const clip = document.createElement('div'); clip.className = 'rs-clip';
    const pad = document.createElement('div'); pad.className = 'rs-pad';
    pad.append(...rest);
    const nav = document.createElement('div'); nav.className = 'rs-nav';
    if (i > 0) { const b = document.createElement('button'); b.type = 'button'; b.className = 'rs-prev'; b.textContent = '← ' + titles[i - 1]; b.onclick = () => show(i - 1, true); nav.append(b); }
    if (i < steps.length - 1) { const b = document.createElement('button'); b.type = 'button'; b.className = 'rs-next'; b.innerHTML = 'Далее: ' + titles[i + 1] + ' <span aria-hidden="true">→</span>'; b.onclick = () => show(i + 1, true); nav.append(b); }
    else { const b = document.createElement('button'); b.type = 'button'; b.className = 'rs-next rs-final'; b.dataset.intent = 'repair'; b.textContent = 'Оставить заявку'; nav.append(b); }
    pad.append(nav); clip.append(pad); body.append(clip);
    head.append(kicker, h3);
    li.append(head, body);
    head.addEventListener('click', () => show(current === i ? -1 : i, true));
    head.addEventListener('keydown', e => {
      const k = e.key;
      if (k === 'Enter' || k === ' ') { e.preventDefault(); show(current === i ? -1 : i, true); }
      else if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Home' || k === 'End') {
        e.preventDefault();
        const to = k === 'Home' ? 0 : k === 'End' ? steps.length - 1 : Math.max(0, Math.min(steps.length - 1, i + (k === 'ArrowDown' ? 1 : -1)));
        steps[to].querySelector('.rs-head').focus();
      }
    });
  });

  function paint() {
    steps.forEach((s, k) => {
      const on = k === current;
      s.classList.toggle('is-open', on);
      s.classList.toggle('is-done', !on && k <= furthest);
      s.querySelector('.rs-head').setAttribute('aria-expanded', String(on));
    });
    const n = Math.max(current, furthest, 0);
    if (counter) counter.textContent = String((current >= 0 ? current : n) + 1).padStart(2, '0');
    if (progress) progress.style.setProperty('--progress', ((furthest < 0 ? 0 : furthest) + 1) / steps.length);
  }
  // раскрывает шаг i (или закрывает все при -1); предыдущий закрывается синхронно
  function show(i, byUser) {
    if (byUser) touched = true;
    current = i;
    if (i >= 0) furthest = Math.max(furthest, i);
    paint();
    if (i >= 0) keepInView(i);
  }
  // после завершения анимации аккуратно доводим раскрытый шаг в область видимости
  function keepInView(i) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (current !== i) return;
      const r = steps[i].getBoundingClientRect();
      const top = (document.querySelector('.mast')?.offsetHeight || 80) + 16;
      const bottom = innerHeight - (innerWidth <= 700 ? 84 : 24);
      let dy = 0;
      if (r.top < top) dy = r.top - top;
      else if (r.bottom > bottom) dy = Math.min(r.bottom - bottom, r.top - top);
      if (Math.abs(dy) > 4) scrollBy({ top: dy, behavior: reduce ? 'auto' : 'smooth' });
    }, reduce ? 0 : 520);
  }
  // когда блок ушёл из поля зрения, все шаги закрываются и счётчик сбрасывается
  if ('IntersectionObserver' in window) {
    const sec = document.querySelector('#steps') || list;
    new IntersectionObserver(es => {
      if (es.some(e => !e.isIntersecting) && (current >= 0 || furthest >= 0)) {
        clearTimeout(timer); current = -1; furthest = -1; paint();
      }
    }, { threshold: 0 }).observe(sec);
  }
  // переход по ссылке вида #step-3
  const m = /^#step-([1-6])$/.exec(location.hash);
  if (m) { touched = true; show(Number(m[1]) - 1, true); }
})();

/* ---------- Новости: листание стрелками и ползунком ---------- */
(() => {
  const list = document.querySelector('#news-list');
  if (!list) return;
  // новые сверху: сортировка по дате по убыванию (устойчивая)
  const MON = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
  const key = c => { const t = (c.querySelector('time')?.textContent || '').trim().toLowerCase().split(/\s+/); const m = MON.findIndex(x => (t[1] || '').startsWith(x)); return m < 0 ? -1 : m * 40 + (parseInt(t[0], 10) || 0); };
  [...list.querySelectorAll('.news-card')].map((c, i) => [c, i]).sort((x, y) => key(y[0]) - key(x[0]) || x[1] - y[1]).forEach(([c]) => list.append(c));
  const box = document.createElement('div'); box.className = 'news-carousel';
  list.parentNode.insertBefore(box, list); box.append(list);
  const mk = (cls, label, txt) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('aria-label', label); b.innerHTML = txt; return b; };
  const prevSide = mk('news-arrow news-prev', 'Предыдущие новости', '‹'), nextSide = mk('news-arrow news-next', 'Следующие новости', '›');
  box.append(prevSide, nextSide);
  const bar = document.createElement('div'); bar.className = 'news-bar';
  const prevB = mk('news-step', 'Назад', '←'), nextB = mk('news-step', 'Вперёд', '→');
  const range = document.createElement('input'); range.type = 'range'; range.min = 0; range.max = 1000; range.value = 0; range.className = 'news-range'; range.setAttribute('aria-label', 'Быстрая прокрутка новостей');
  const count = document.createElement('span'); count.className = 'news-count'; count.setAttribute('aria-live', 'polite');
  bar.append(prevB, range, nextB, count); box.after(bar);
  const cards = () => [...list.querySelectorAll('.news-card')];
  const pageW = () => { const c = cards()[0]; if (!c) return list.clientWidth; const gap = parseFloat(getComputedStyle(list).columnGap) || 16; const per = Math.max(1, Math.round((list.clientWidth + gap) / (c.offsetWidth + gap))); return (c.offsetWidth + gap) * per; };
  const go = dir => list.scrollBy({ left: dir * pageW(), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  [prevSide, prevB].forEach(b => b.onclick = () => go(-1)); [nextSide, nextB].forEach(b => b.onclick = () => go(1));
  let dragging = false;
  range.addEventListener('input', () => { dragging = true; list.style.scrollBehavior = 'auto'; const max = list.scrollWidth - list.clientWidth; list.scrollTo({ left: max * range.value / 1000, behavior: 'auto' }); sync(true); });
  range.addEventListener('change', () => { dragging = false; list.style.scrollBehavior = ''; sync(false); });
  function sync(fromRange) {
    const max = Math.max(1, list.scrollWidth - list.clientWidth);
    if (!fromRange) range.value = Math.round(list.scrollLeft / max * 1000);
    range.style.setProperty('--fill', (range.value / 10) + '%');
    const all = cards(), L = list.getBoundingClientRect();
    const vis = all.map((c, i) => { const r = c.getBoundingClientRect(); const w = Math.min(r.right, L.right) - Math.max(r.left, L.left); return w > r.width * .5 ? i + 1 : 0; }).filter(Boolean);
    if (vis.length) count.textContent = (vis[0] === vis[vis.length - 1] ? vis[0] : vis[0] + '–' + vis[vis.length - 1]) + ' из ' + all.length;
    const atStart = list.scrollLeft < 4, atEnd = list.scrollLeft > max - 4;
    [prevSide, prevB].forEach(b => { b.disabled = atStart; }); [nextSide, nextB].forEach(b => { b.disabled = atEnd; });
  }
  list.addEventListener('scroll', () => { if (!dragging) sync(false); }, { passive: true });
  addEventListener('resize', () => sync(false));
  sync(false);
})();

/* ---------- Подвал: окно с QR для оплаты и MAX по номеру ---------- */
(() => {
  const toast = text => {
    let t = document.querySelector('.v3-toast');
    if (!t) { t = document.createElement('div'); t.className = 'v3-toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = text; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 5200);
  };
  // MAX: у мессенджера нет ссылки «открыть чат по номеру», поэтому копируем номер и открываем MAX
  document.querySelectorAll('[data-max-phone]').forEach(a => a.addEventListener('click', () => {
    const phone = '+79167016393';
    (navigator.clipboard ? navigator.clipboard.writeText(phone) : Promise.reject()).catch(() => {}).finally(() => toast('Номер +7 916 701-63-93 скопирован. В MAX вставьте его в поиск и откройте чат.'));
  }));

  const open = document.querySelector('.pay-qr-open');
  if (!open) return;
  const dlg = document.createElement('dialog'); dlg.id = 'qr-dialog'; dlg.className = 'qr-dialog'; dlg.setAttribute('aria-labelledby', 'qr-title');
  dlg.innerHTML = '<div class="qr-card"><button type="button" class="qr-x" aria-label="Закрыть">×</button>'
    + '<span class="qr-eyebrow">Оплата по QR-коду</span><h2 id="qr-title">Наведите камеру на код</h2>'
    + '<div class="qr-frame"><img src="img/pay-qr.svg" width="248" height="248" alt="QR-код для оплаты"><i class="qr-corner a"></i><i class="qr-corner b"></i><i class="qr-corner c"></i><i class="qr-corner d"></i></div>'
    + '<ol class="qr-steps"><li>Откройте камеру или приложение банка</li><li>Наведите на QR-код и проверьте сумму</li><li>Подтвердите оплату</li></ol>'
    + '<p class="qr-note">Демо-версия: здесь будет QR-код вашего банка (СБП) для оплаты заказа.</p>'
    + '<div class="qr-actions"><a class="qr-save" href="img/pay-qr.svg" download="razbor-bmw-pay-qr.svg">Скачать QR</a><button type="button" class="qr-close">Закрыть</button></div></div>';
  document.body.append(dlg);
  open.addEventListener('click', () => { dlg.showModal(); document.body.classList.add('modal-open'); });
  dlg.querySelectorAll('.qr-x,.qr-close').forEach(b => b.addEventListener('click', () => dlg.close()));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { document.body.classList.remove('modal-open'); open.focus({ preventScroll: true }); });
})();
// Круглая кнопка «Оставить отзыв»: жёлтый шар с белой звездой, подсказка с пятью звёздами
(() => {
  const btn = document.querySelector('.review-quick');
  if (!btn) return;
  btn.innerHTML = '<svg class="rq-ball" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="rq-g" cx="35%" cy="28%" r="80%"><stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#ffc629"/><stop offset="1" stop-color="#eb9f00"/></radialGradient></defs><circle cx="24" cy="24" r="23" fill="url(#rq-g)"/><circle cx="24" cy="24" r="22.2" fill="none" stroke="#fff" stroke-opacity=".55"/><path d="m24 9.500 4.300 9 9.700 1.200-7.100 6.800 1.800 9.700L24 31.300l-8.700 4.900 1.800-9.700L10 19.700l9.700-1.200Z" fill="#fff" stroke="#c98100" stroke-opacity=".5" stroke-width="1" stroke-linejoin="round"/></svg>'
    + '<b class="rq-tip"><span class="rq-long">Оставить отзыв</span><span class="rq-short">Отзыв</span><span class="rq-stars"><s>★</s><s>★</s><s>★</s><s>★</s><s>★</s></span></b>';
  btn.setAttribute('aria-label', 'Оставить отзыв: оценка от 1 до 5 звёзд');
  btn.title = 'Оставить отзыв: поставьте оценку от 1 до 5 звёзд';
})();