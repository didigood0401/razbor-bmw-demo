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

  // Ушли из блока вопросов - раскрытые ответы закрываются (на телефоне и на компьютере)
  document.querySelectorAll('.faq').forEach(group => {
    const closeIfLeft = () => {
      if (!group.querySelector('details[open]')) return;
      const r = group.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight) return; // блок ещё виден
      const above = r.bottom <= 0, h0 = group.offsetHeight;
      group.querySelectorAll('details[open]').forEach(d => { d.open = false; });
      if (above) scrollBy(0, group.offsetHeight - h0); // страница не «прыгает», если блок остался выше экрана
    };
    addEventListener('scroll', closeIfLeft, { passive: true });
    addEventListener('resize', closeIfLeft);
  });

  // Мессенджеры в контактах и подвале: только значки, всё кликабельно
  const callIcon = '<svg class="qi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#12b34f"/><path fill="#fff" d="M8 7.200c.3-.3.8-.3 1.100.1l1.300 1.800c.2.300.2.700-.1 1l-.7.700a8 8 0 0 0 3.500 3.500l.7-.7c.3-.3.7-.3 1-.1l1.800 1.300c.4.300.4.800.1 1.100l-.8.900c-.5.500-1.200.7-1.900.5C10.100 17.100 6.900 13.900 6.300 10c-.1-.7.100-1.400.6-1.900L8 7.200Z"/></svg>';
  const vkIcon = '<svg class="qi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#0077FF"/><path fill="#fff" d="M12.700 16.500c-4.300 0-6.800-3-6.900-7.900h2.200c.1 3.600 1.700 5.100 2.900 5.400V8.600h2.100v3.100c1.200-.1 2.500-1.500 2.900-3.100h2.100c-.3 1.900-1.800 3.300-2.900 3.900 1.100.5 2.800 1.700 3.500 4h-2.300c-.5-1.500-1.700-2.700-3.300-2.800v2.800Z"/></svg>';
  const iconOnly = el => {
    if (el.classList.contains('icon-only')) return;
    const label = el.textContent.trim();
    if (label) { el.setAttribute('aria-label', label); el.title = label; }
    if (el.matches('a[href^="tel:"]') && !el.querySelector('svg')) el.insertAdjacentHTML('afterbegin', callIcon);
    if (/vk\.(com|ru)/.test(el.getAttribute('href') || '') && !el.querySelector('svg')) el.insertAdjacentHTML('afterbegin', vkIcon);
    el.classList.add('icon-only');
  };
  document.querySelectorAll('.mini-links > a, .mini-links > button').forEach(iconOnly);
  document.querySelectorAll('footer a[href*="max.ru/"], footer a[href*="t.me/"], footer a[href*="wa.me/"], footer a[href*="vk.com"], footer a[href*="vk.ru"]').forEach(iconOnly);

  // Показатели в первом экране ведут на отдельные страницы
  const hrefs = {'benefit-experience': 'o-nas.html', 'benefit-warranty': 'garantiya.html', 'benefit-delivery': 'dostavka.html'};
  document.querySelectorAll('.benefit').forEach(el => {
    const key = Object.keys(hrefs).find(k => el.classList.contains(k));
    if (!key) return;
    el.dataset.href = hrefs[key]; el.tabIndex = 0; el.setAttribute('role', 'link');
    const go = () => { location.href = hrefs[key]; };
    el.addEventListener('click', go);
    el.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  });

  // Марки: BMW, Haval, Geely. Для каждой показываем только коды двигателей
  const eng = document.querySelector('#engine-picker');
  const codes = document.querySelector('#codes');
  if (!eng || !codes) return;
  const $ = s => document.querySelector(s);
  const tabs = [...eng.querySelectorAll('.brand-tabs button')];
  const cn = $('#cn-models');
  const data = {
    haval: [['GW4B15A', '1.5 бензин турбо'], ['GW4C20', '2.0 бензин турбо'], ['GW4D20', '2.0 дизель турбо']],
    geely: [['JLH-3G15TD', '1.5 бензин турбо'], ['JLH-4G20TDB', '2.0 бензин турбо'], ['JLB-4G18TD', '1.8 бензин турбо']]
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
  const showChinese = (brand, index) => {
    const [code, type] = data[brand][index];
    $('#ecode').textContent = code;
    $('#etype').textContent = type;
    $('#engine-fit').textContent = '';
    $('#erep').textContent = 'по запросу';
    $('#ebuytitle').textContent = 'Контрактный двигатель';
    $('#ebuy').textContent = 'по запросу';
    const url = 'chinese.html?brand=' + brand + '&engine=' + encodeURIComponent(code);
    for (const id of ['eask', 'ebrowse', 'erebuilt', 'eparts']) $('#' + id).href = url;
    [...cn.children].forEach((b, i) => b.classList.toggle('on', i === index));
  };
  const setBrand = brand => {
    const was = eng.dataset.brand;
    if (was === 'bmw' && brand !== 'bmw') saved = codes.dataset.selected || saved;
    eng.dataset.brand = brand;
    tabs.forEach(t => { const on = t.dataset.brand === brand; t.classList.toggle('on', on); t.setAttribute('aria-pressed', String(on)); });
    if (brand === 'bmw') { cn.hidden = true; if (was !== 'bmw') pickCode(saved); return; }
    pickCode('N20');
    cn.replaceChildren(...data[brand].map(([code], i) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = code;
      b.addEventListener('click', () => showChinese(brand, i)); return b;
    }));
    cn.hidden = false;
    showChinese(brand, 0);
  };
  tabs.forEach(t => t.addEventListener('click', () => setBrand(t.dataset.brand)));
})();
