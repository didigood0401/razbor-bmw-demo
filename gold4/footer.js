'use strict';

/* ---------- Подвал: окно с QR для оплаты и MAX по номеру ---------- */
(() => {
  const toast = text => {
    let t = document.querySelector('.v3-toast');
    if (!t) { t = document.createElement('div'); t.className = 'v3-toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = text; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 5200);
  };
  // MAX: у мессенджера нет ссылки «открыть чат по номеру», поэтому копируем номер и открываем MAX
  document.querySelectorAll('[data-max-phone]').forEach(a => a.addEventListener('click', () => {
    const phone = '+79167016393';
    (navigator.clipboard ? navigator.clipboard.writeText(phone) : Promise.reject()).catch(() => {}).finally(() => toast('Номер +7 916 701-63-93 скопирован. В MAX вставьте его в поиск и откройте чат.'));
  }));

  const open = document.querySelector('.pay-qr-open');
  if (!open) return;
  const dlg = document.createElement('dialog'); dlg.id = 'qr-dialog'; dlg.className = 'qr-dialog'; dlg.setAttribute('aria-labelledby', 'qr-title');
  dlg.innerHTML = '<div class="qr-card"><button type="button" class="qr-x" aria-label="Закрыть">×</button>'
    + '<span class="qr-eyebrow">Оплата по QR-коду</span><h2 id="qr-title">Наведите камеру на код</h2>'
    + '<div class="qr-frame"><img src="img/pay-qr.svg" width="248" height="248" alt="QR-код для оплаты"><i class="qr-corner a"></i><i class="qr-corner b"></i><i class="qr-corner c"></i><i class="qr-corner d"></i></div>'
    + '<ol class="qr-steps"><li>Откройте камеру или приложение банка</li><li>Наведите на QR-код и проверьте сумму</li><li>Подтвердите оплату</li></ol>'
    + '<p class="qr-note">Демо-версия: здесь будет QR-код вашего банка (СБП) для оплаты заказа.</p>'
    + '<div class="qr-actions"><a class="qr-save" href="img/pay-qr.svg" download="razbor-bmw-pay-qr.svg">Скачать QR</a><button type="button" class="qr-close">Закрыть</button></div></div>';
  document.body.append(dlg);
  open.addEventListener('click', () => { dlg.showModal(); document.body.classList.add('modal-open'); });
  dlg.querySelectorAll('.qr-x,.qr-close').forEach(b => b.addEventListener('click', () => dlg.close()));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { document.body.classList.remove('modal-open'); open.focus({ preventScroll: true }); });
})();
