'use strict';
// «Как мы работаем»: шаги-аккордеон. В закрытом виде – «Шаг 01 · Название», по клику раскрывается текст,
// ранее открытый шаг плавно закрывается.
(() => {
  const list = document.querySelector('.repair-steps');
  if (!list) return;
  const steps = [...list.querySelectorAll('.repair-step')];
  const counter = document.querySelector('#process-current');
  const progress = document.querySelector('.process-progress');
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
    pad.append(...rest); clip.append(pad); body.append(clip);
    head.append(kicker, h3);
    li.append(head, body);
    const toggle = () => {
      const willOpen = !li.classList.contains('is-open');
      steps.forEach(s => { s.classList.remove('is-open'); s.querySelector('.rs-head').setAttribute('aria-expanded', 'false'); });
      if (willOpen) {
        li.classList.add('is-open'); head.setAttribute('aria-expanded', 'true');
        if (counter) counter.textContent = String(i + 1).padStart(2, '0');
        if (progress) progress.style.setProperty('--progress', (i + 1) / steps.length);
      }
    };
    head.addEventListener('click', toggle);
    head.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  });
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