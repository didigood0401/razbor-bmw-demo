'use strict';
// Cookie-баннер (152-ФЗ) и список всех новостей.
(() => {
  const KEY = 'cookieConsent';
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (!saved) {
    const bar = document.createElement('div');
    bar.className = 'cookie-bar'; bar.setAttribute('role', 'dialog'); bar.setAttribute('aria-label', 'Согласие на использование cookie');
    bar.innerHTML = '<p>Мы используем файлы cookie, чтобы сайт работал корректно, а также для статистики посещений. Продолжая пользоваться сайтом, вы соглашаетесь с обработкой cookie и персональных данных в соответствии с законодательством РФ (ФЗ-152). Подробнее – в <a href="privacy.html">политике обработки персональных данных</a>.</p><div class="cookie-actions"><button type="button" class="cookie-ok">Принять</button><button type="button" class="cookie-necessary">Только необходимые</button></div>';
    const close = value => { try { localStorage.setItem(KEY, value); } catch (e) {} document.documentElement.dataset.cookies = value; bar.remove(); };
    bar.querySelector('.cookie-ok').onclick = () => close('all');
    bar.querySelector('.cookie-necessary').onclick = () => close('necessary');
    document.body.append(bar);
  } else document.documentElement.dataset.cookies = saved;

  const all = document.querySelector('#news-all');
  if (all) {
    fetch('news.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject()).then(items => {
      all.replaceChildren(...items.map((n,index) => {
        const a = document.createElement('article'); a.className = 'news-card'; a.id='news-'+(index+1);
        const t = document.createElement('time'); t.textContent = n.date || '';
        const b = document.createElement('b'); b.textContent = n.title || '';
        a.append(t, b);
        if (n.text) { const s = document.createElement('span'); s.textContent = n.text; a.append(s); }
        const source=document.createElement('a');source.className='news-source';source.textContent='Открыть канал';source.href=n.url||'https://t.me/MRZclub_engine';source.target='_blank';source.rel='noopener';a.append(source);
        return a;
      }));
    }).catch(() => { all.textContent = 'Не удалось загрузить новости. Все публикации – в нашем канале Telegram и MAX.'; });
  }
})();
