'use strict';
(() => {
  // Шапка прозрачная вверху страницы, плотнее при прокрутке
  const bars = [document.querySelector('.topbar'), document.querySelector('.mast')].filter(Boolean);
  const onScroll = () => bars.forEach(b => b.classList.toggle('is-scrolled', scrollY > 40));
  addEventListener('scroll', onScroll, {passive: true}); onScroll();

  // Вкладки и пункты: открытая закрывает остальные
  document.querySelectorAll('.faq, .workflow-list').forEach(group => {
    const items = [...group.querySelectorAll('details')];
    items.forEach(d => d.addEventListener('toggle', () => {
      if (d.open) items.forEach(x => { if (x !== d && x.open) x.open = false; });
    }));
  });

  // Показатели в первом экране кликабельны
  const hrefs = {'benefit-experience': 'index.html#reviews', 'benefit-warranty': 'index.html#steps', 'benefit-delivery': 'index.html#contacts'};
  document.querySelectorAll('.benefit').forEach(el => {
    const key = Object.keys(hrefs).find(k => el.classList.contains(k));
    if (!key) return;
    el.dataset.href = hrefs[key]; el.tabIndex = 0; el.setAttribute('role', 'link');
    const go = () => { location.href = hrefs[key]; };
    el.addEventListener('click', go);
    el.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  });

  // Марки: BMW, Haval, Geely
  const eng = document.querySelector('#engine-picker');
  const codes = document.querySelector('#codes');
  if (!eng || !codes) return;
  const $ = s => document.querySelector(s);
  const tabs = [...eng.querySelectorAll('.brand-tabs button')];
  const cn = $('#cn-models');
  const data = {
    haval: {name: 'Haval', type: 'ремонт · подбор · выкуп', models: ['Jolion', 'F7', 'H6', 'Dargo', 'H9']},
    geely: {name: 'Geely', type: 'ремонт · подбор · выкуп', models: ['Coolray', 'Atlas', 'Monjaro', 'Tugella', 'Emgrand']}
  };
  let saved = 'N63';
  const pickCode = code => {
    const btns = [...codes.querySelectorAll('button[data-code]')];
    const target = btns.find(b => b.dataset.code === code);
    if (!target) return;
    const other = btns.find(b => b.dataset.code !== code);
    if (other) other.click();
    target.click();
  };
  const setBrand = brand => {
    const was = eng.dataset.brand;
    if (was === 'bmw' && brand !== 'bmw') saved = codes.dataset.selected || saved;
    eng.dataset.brand = brand;
    tabs.forEach(t => { const on = t.dataset.brand === brand; t.classList.toggle('on', on); t.setAttribute('aria-pressed', String(on)); });
    if (brand === 'bmw') { cn.hidden = true; if (was !== 'bmw') pickCode(saved); return; }
    const d = data[brand];
    pickCode('N20');
    $('#ecode').textContent = d.name;
    $('#etype').textContent = d.type;
    $('#engine-fit').textContent = '';
    $('#erep').textContent = 'по запросу';
    $('#ebuytitle').textContent = 'Запросить двигатель';
    $('#ebuy').textContent = 'подберём под ваш авто';
    for (const id of ['eask', 'ebrowse', 'eparts']) $('#' + id).href = 'chinese.html?brand=' + brand;
    cn.replaceChildren(...d.models.map(m => { const a = document.createElement('a'); a.href = 'chinese.html?brand=' + brand + '&model=' + encodeURIComponent(m); a.textContent = m; return a; }));
    cn.hidden = false;
  };
  tabs.forEach(t => t.addEventListener('click', () => setBrand(t.dataset.brand)));
})();