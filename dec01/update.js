'use strict';
(() => {
  const steps = [...document.querySelectorAll('[data-workflow]')];
  const counter = document.querySelector('#workflow-index');
  const setActive = step => {
    steps.forEach(el => el.classList.toggle('active', el === step));
    if (counter) counter.textContent = String(Number(step.dataset.workflow) + 1).padStart(2, '0') + ' / 06';
  };
  for (const step of steps) {
    step.addEventListener('toggle', () => { if (step.open) setActive(step); });
    step.querySelector('summary').addEventListener('click', () => setActive(step));
  }
  let scheduled = false;
  function followScroll() {
    scheduled = false;
    if (!steps.length) return;
    const midpoint = innerHeight * .55;
    const nearest = steps.reduce((a, b) => {
      const distance = el => Math.abs(el.getBoundingClientRect().top + el.querySelector('summary').offsetHeight / 2 - midpoint);
      return distance(a) < distance(b) ? a : b;
    });
    setActive(nearest);
  }
  if (steps.length) addEventListener('scroll', () => {
    if (!scheduled) { scheduled = true; requestAnimationFrame(followScroll); }
  }, { passive: true });
  const mast = document.querySelector('.mast');
  const toggle = document.querySelector('.menu-toggle');
  new MutationObserver(() => toggle.setAttribute('aria-label', mast.classList.contains('is-open') ? 'Закрыть меню' : 'Открыть меню')).observe(mast, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && mast.classList.contains('is-open')) {
      mast.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus();
    }
  });
  const nav = [...document.querySelectorAll('#main-nav a')];
  const sections = nav.map(a => document.getElementById(a.hash.slice(1))).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const observer = new IntersectionObserver(entries => {
      const entry = entries.find(e => e.isIntersecting);
      if (!entry) return;
      nav.forEach(a => { const active = a.hash === '#' + entry.target.id; a.classList.toggle('current', active); if(active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current'); });
    }, { rootMargin: '-15% 0px -45% 0px' });
    sections.forEach(s => observer.observe(s));
  }
})();
