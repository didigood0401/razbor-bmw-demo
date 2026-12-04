'use strict';
(() => {
  // Ход ремонта: линия между этапами заполняется до активного шага
  const steps = [...document.querySelectorAll('.workflow-step')];
  const list = document.querySelector('.workflow-list');
  if (steps.length && list) {
    const sync = () => {
      let i = steps.findIndex(s => s.classList.contains('active'));
      if (i < 0) i = 0;
      list.style.setProperty('--prog', (i / Math.max(1, steps.length - 1) * 100).toFixed(1) + '%');
    };
    steps.forEach(s => new MutationObserver(sync).observe(s, {attributes: true, attributeFilter: ['class', 'open']}));
    sync();
  }
})();