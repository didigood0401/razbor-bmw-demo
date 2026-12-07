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

})();
