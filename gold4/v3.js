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