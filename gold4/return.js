// return.js: главная запоминает, на каком блоке остановился посетитель, и при возврате
// с другой страницы сайта (ссылки «На главную», логотип, меню) открывается на этом же месте.
// Позиция хранится как «блок + смещение внутри блока», чтобы не сбиваться, если высота
// блоков выше изменилась (каталог, отзывы догружаются). Работает в пределах вкладки.
(() => {
  'use strict';
  const KEY = 'rb-home-pos';
  let store;
  try { store = window.sessionStorage; store.setItem(KEY + '-t', '1'); store.removeItem(KEY + '-t'); } catch (e) { return; }

  const sections = () => [...document.querySelectorAll('main > section')];
  const absTop = el => el.getBoundingClientRect().top + window.scrollY;

  function save() {
    const y = window.scrollY;
    const list = sections();
    let idx = -1, off = y;
    for (let i = 0; i < list.length; i++) {
      const top = absTop(list[i]);
      if (top <= y + 1) { idx = i; off = y - top; } else break;
    }
    try { store.setItem(KEY, JSON.stringify({ idx, off: Math.round(off), y: Math.round(y) })); } catch (e) {}
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; save(); });
  }, { passive: true });
  window.addEventListener('pagehide', save);

  // Восстанавливаем только при переходе по ссылке с другой страницы этого сайта.
  // Кнопки «назад/вперёд» и перезагрузку браузер обрабатывает сам; ссылки с якорем (#контакты) ведут к якорю.
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  const type = nav ? nav.type : 'navigate';
  let fromSite = false;
  const norm = p => p.replace(/index\.html$/, '');
  try { const r = new URL(document.referrer); fromSite = r.origin === location.origin && norm(r.pathname) !== norm(location.pathname); } catch (e) {}
  if (type !== 'navigate' || !fromSite || location.hash) return;

  let saved;
  try { saved = JSON.parse(store.getItem(KEY) || 'null'); } catch (e) {}
  if (!saved || saved.y < 40) return;

  let userMoved = false;
  const stop = () => { userMoved = true; };
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(ev => window.addEventListener(ev, stop, { once: true, passive: true }));

  function target() {
    const list = sections();
    if (saved.idx >= 0 && list[saved.idx]) return absTop(list[saved.idx]) + saved.off;
    return saved.y;
  }
  function apply() {
    if (userMoved) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: Math.max(0, Math.min(target(), max)), left: 0, behavior: 'instant' });
  }
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  window.addEventListener('load', () => { apply(); setTimeout(apply, 250); setTimeout(apply, 800); });
})();
