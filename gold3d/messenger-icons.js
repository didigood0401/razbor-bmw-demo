'use strict';
// Colour brand icons for every Telegram / WhatsApp / MAX link or button,
// including controls the assistant builds later. Text and behaviour stay as is.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const ICONS = {
    tg: '<circle cx="12" cy="12" r="11" fill="#2AABEE"/><path fill="#fff" d="M17.9 7.1 15.7 17c-.2.7-.6.8-1.2.5l-3.3-2.4-1.6 1.5c-.2.2-.3.3-.7.3l.2-3.4 6.2-5.6c.3-.2-.1-.4-.4-.2l-7.7 4.8-3.3-1c-.7-.2-.7-.7.2-1l12.9-5c.6-.2 1.1.1.9 1Z"/>',
    wa: '<circle cx="12" cy="12" r="11" fill="#25D366"/><path fill="#fff" d="M12 5.2a6.8 6.8 0 0 0-5.8 10.3l-.9 3.2 3.3-.9A6.8 6.8 0 1 0 12 5.2Z"/><path fill="#25D366" d="M9.6 9c.2-.4.4-.4.6-.4h.4c.1 0 .3 0 .4.3l.6 1.4c0 .2 0 .3-.1.4l-.3.4c-.1.1-.1.2 0 .4.4.7 1.100 1.300 1.900 1.600.2.1.3 0 .4-.1l.5-.6c.1-.1.2-.2.4-.1l1.300.6c.2.1.3.2.3.3 0 .5-.2 1-.6 1.200-.4.3-1 .4-1.600.2-2.200-.7-3.800-2.300-4.500-4-.2-.5 0-1 .3-1.400Z"/>',
    max: '<rect x="1" y="1" width="22" height="22" rx="6.5" fill="url(#msg-max-g)"/><path fill="#fff" d="M12 5.4c-3.700 0-6.400 2.600-6.400 6.100 0 1.500.5 2.800 1.400 3.800l-.4 2.700 2.800-1c.8.3 1.700.4 2.600.4 3.700 0 6.400-2.600 6.400-6S15.700 5.400 12 5.400Z"/><circle cx="9.200" cy="11.600" r="1.050" fill="#5B3CFF"/><circle cx="12" cy="11.600" r="1.050" fill="#5B3CFF"/><circle cx="14.800" cy="11.600" r="1.050" fill="#5B3CFF"/>'
  };
  const defs = document.createElementNS(NS, 'svg');
  defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.setAttribute('aria-hidden', 'true');
  defs.style.cssText = 'position:absolute;width:0;height:0';
  defs.innerHTML = '<defs><linearGradient id="msg-max-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#00B2FF"/><stop offset=".55" stop-color="#5B3CFF"/><stop offset="1" stop-color="#B02BD6"/></linearGradient></defs>';
  const kind = el => {
    const href = (el.getAttribute('href') || '').toLowerCase();
    const text = (el.textContent || '').trim();
    const ch = el.dataset && el.dataset.channel;
    if (/^https:\/\/(t\.me|telegram\.me)\//.test(href)) return 'tg';
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href)) return 'wa';
    if (/^https:\/\/(web\.)?max\.ru\//.test(href) && /max/i.test(text) && text.length < 40) return 'max';
    if (text.length > 40) return null;
    const name = ch || text.replace(/^Открыть\s+/i, '').split(/[\s·]/)[0];
    return { telegram: 'tg', whatsapp: 'wa', max: 'max' }[String(name).toLowerCase()] || null;
  };
  const decorate = el => {
    if (el.querySelector(':scope > .msg-ico') || el.closest('select')) return;
    const k = kind(el); if (!k) return;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', 'msg-ico msg-' + k); svg.innerHTML = ICONS[k];
    const glyph = el.querySelector(':scope > span[aria-hidden="true"]');
    if (glyph && !glyph.textContent.trim().match(/[A-Za-zА-Яа-я]/)) glyph.replaceWith(svg); else el.prepend(svg);
    el.classList.add('has-msg-ico');
  };
  const scan = () => { if (!defs.isConnected) document.body.append(defs); document.querySelectorAll('a,button').forEach(decorate); };
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; scan(); }); } };
  scan();
  new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
})();