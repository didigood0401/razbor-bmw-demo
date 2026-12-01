'use strict';
// Reveal blocks as they enter the viewport. Without JS or IntersectionObserver
// nothing is hidden, so content never depends on this script.
(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = [...document.querySelectorAll('main>section .wrap>*, main>section .grid>*, .dcard, .item, .post, .service-list a, .workflow-step')];
  const seen = new Set();
  const list = targets.filter(el => !seen.has(el) && seen.add(el) && el.getBoundingClientRect().top > innerHeight * .9);
  if (!list.length) return;
  document.documentElement.classList.add('pl-on');
  const parentIndex = new Map();
  for (const el of list) {
    const p = el.parentElement, i = parentIndex.get(p) || 0;
    parentIndex.set(p, i + 1);
    el.style.setProperty('--pl-i', Math.min(i, 5));
    el.classList.add('pl-rv');
  }
  const io = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('pl-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: .05 });
  list.forEach(el => io.observe(el));
  // Safety net: never leave content hidden.
  setTimeout(() => list.forEach(el => el.classList.add('pl-in')), 8000);
})();