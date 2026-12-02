// Piston navigator: a small golden 3D robot that guides the visitor.
// Hints are text-only, shown rarely, once per session, and never block content.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mem = (st) => ({
  get(k) { try { return window[st].getItem(k); } catch (_) { return null; } },
  set(k, v) { try { window[st].setItem(k, v); } catch (_) { /* private mode */ } }
});
const local = mem('localStorage'), sess = mem('sessionStorage');
const page = location.pathname.split('/').pop() || 'index.html';
const isHome = page === 'index.html';

let uid = 0;
function glyph(cls, icon) {
  const id = 'pbg' + (++uid);
  return `<svg class="${cls}" viewBox="${icon ? '8 4 48 58' : '0 0 64 96'}" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#7a4d07"/><stop offset=".28" stop-color="#ffe493"/><stop offset=".55" stop-color="#f2b81c"/><stop offset="1" stop-color="#6a4206"/></linearGradient></defs><path d="M14 50 8 62M50 50l6 12" stroke="url(#${id})" stroke-width="4" stroke-linecap="round" fill="none"/><rect x="28" y="56" width="8" height="20" rx="3" fill="url(#${id})"/><circle cx="32" cy="84" r="8" fill="none" stroke="url(#${id})" stroke-width="4"/><circle cx="32" cy="84" r="3" fill="#ffc94a"/><rect x="14" y="8" width="36" height="50" rx="7" fill="url(#${id})"/><rect x="18" y="14" width="28" height="13" rx="6" fill="#0c0a07"/><circle cx="26.5" cy="20.5" r="2.6" fill="#ffc94a"/><circle cx="37.5" cy="20.5" r="2.6" fill="#ffc94a"/><path d="M14 33h36M14 38h36M14 43h36" stroke="#4d3004" stroke-width="1.6" opacity=".8"/></svg>`;
}

// ---------- shared control state (read by the 3D loop) ----------
const ctl = { lx: 0, ly: 0, point: null, hover: false, wave: 0, pumpP: 1 };
let api = null;

// ---------- 3D robot ----------
async function init3d(stage) {
  let THREE;
  try { THREE = await import('./three.module.min.js'); } catch (_) { return null; }
  let r;
  try { r = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (_) { return null; }
  r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.15;

  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x4a4036);
  for (const [x, y, z, w, h, c] of [[-4,3,4,3,8,0xffffff],[4,2,2,2,7,0xfff3d6],[0,5,-2,7,3,0xffe7a0],[0,0,-5,2,8,0x2a2a2a],[0,-4,3,8,2,0x7a5a22],[-5,0,-1,1,9,0xffffff],[5,-1,-2,1,9,0xffd98a],[0,.6,6,2.2,6,0xfff0c4],[-2.5,0,5,.8,7,0xffffff]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    p.position.set(x, y, z); p.lookAt(0, 0, 0); studio.add(p);
  }
  const pm = new THREE.PMREMGenerator(r);
  const env = pm.fromScene(studio, 0.04).texture;
  pm.dispose();
  studio.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });

  const M = (color, metalness, roughness, extra) => new THREE.MeshPhysicalMaterial(Object.assign({ color, metalness, roughness, envMap: env, envMapIntensity: 1.6, clearcoat: .3, clearcoatRoughness: .25 }, extra));
  const gold = M(0xf2b81c, .95, .2), edge = M(0xffdf7a, .95, .14, { envMapIntensity: 1.8 });
  const dark = M(0x8a5a08, .9, .34, { clearcoat: 0 }), steel = M(0x59616b, .88, .26);
  const glass = M(0x0b0906, .3, .05, { clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffc94a, toneMapped: false });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb830, toneMapped: false, transparent: true, opacity: .9 });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };

  const bot = new THREE.Group();
  // torso: piston skirt with ring grooves and oil slots
  const torso = new THREE.Group();
  torso.add(mesh(new THREE.CylinderGeometry(.5, .5, .9, 56), gold, 0, -.2, 0));
  for (const y of [.17, .08, -.01]) torso.add(mesh(new THREE.CylinderGeometry(.492, .492, .03, 56), dark, 0, y, 0));
  for (const y of [.2, .11, .02, -.07]) torso.add(mesh(new THREE.TorusGeometry(.5, .008, 6, 56).rotateX(Math.PI / 2), edge, 0, y, 0));
  torso.add(mesh(new THREE.TorusGeometry(.5, .014, 8, 56).rotateX(Math.PI / 2), edge, 0, -.65, 0));
  for (const x of [-.15, .15]) { const s = mesh(new THREE.BoxGeometry(.06, .24, .03), glass, x, -.36, Math.sqrt(.25 - x * x) - .004); torso.add(s); }
  torso.add(mesh(new THREE.CylinderGeometry(.47, .47, .05, 48), glass, 0, .26, 0));
  bot.add(torso);
  // head: piston crown with a glass visor and two glowing eyes
  const head = new THREE.Group(); head.position.y = .52;
  head.add(mesh(new THREE.CylinderGeometry(.46, .5, .5, 56), gold));
  head.add(mesh(new THREE.TorusGeometry(.46, .016, 8, 56).rotateX(Math.PI / 2), edge, 0, .25, 0));
  head.add(mesh(new THREE.CylinderGeometry(.33, .37, .02, 40), dark, 0, .255, 0));
  head.add(mesh(new THREE.CylinderGeometry(.509, .509, .25, 40, 1, true, -1.05, 2.1), glass, 0, .0, 0));
  const eyes = new THREE.Group();
  for (const a of [-.4, .4]) { const e = mesh(new THREE.SphereGeometry(.06, 16, 12), eyeMat, 0, 0, 0); e.scale.set(1, 1.15, .3); e.position.set(.512 * Math.sin(a), 0, .512 * Math.cos(a)); e.rotation.y = a; eyes.add(e); }
  head.add(eyes);
  bot.add(head);
  // wrist pin through the skirt, arms pivot on its ends
  const pin = mesh(new THREE.CylinderGeometry(.07, .07, 1.14, 20).rotateZ(Math.PI / 2), steel, 0, -.3, 0);
  bot.add(pin);
  const mkArm = (side) => {
    const g = new THREE.Group(); g.position.set(side * .6, -.3, 0);
    g.add(mesh(new THREE.CylinderGeometry(.11, .11, .07, 24).rotateZ(Math.PI / 2), edge, 0, 0, 0));
    g.add(mesh(new THREE.CylinderGeometry(.04, .045, .34, 16), dark, 0, -.19, 0));
    g.add(mesh(new THREE.SphereGeometry(.06, 16, 12), gold, 0, -.37, 0));
    g.add(mesh(new THREE.ConeGeometry(.045, .17, 16).rotateX(Math.PI), edge, 0, -.48, 0));
    bot.add(g); return g;
  };
  const armR = mkArm(1), armL = mkArm(-1);
  armR.rotation.z = .5; armL.rotation.z = -.5;
  // connecting rod and the glowing big end acting as a hover ring
  const rod = new THREE.Group(); rod.position.y = -.65;
  rod.add(mesh(new THREE.CylinderGeometry(.1, .07, .62, 24), steel, 0, -.31, 0));
  rod.add(mesh(new THREE.TorusGeometry(.105, .018, 8, 24).rotateX(Math.PI / 2), edge, 0, -.04, 0));
  rod.add(mesh(new THREE.TorusGeometry(.2, .07, 16, 40), gold, 0, -.73, 0));
  rod.add(mesh(new THREE.CircleGeometry(.13, 32), glowMat, 0, -.73, .005));
  bot.add(rod);
  bot.position.y = .45;

  const scene = new THREE.Scene();
  scene.add(bot);
  const key = new THREE.DirectionalLight(0xfff0cc, 1.1); key.position.set(2, 3, 4); scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, .25));
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 30);
  cam.position.set(0, .2, 6.4); cam.lookAt(0, -.05, 0);

  const canvas = r.domElement;
  const resize = () => {
    const w = stage.clientWidth || 96, h = stage.clientHeight || 112;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  };
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage); else addEventListener('resize', resize);

  const cur = { lx: 0, ly: 0 };
  let blinkAt = 3, blinkP = 1, eyeS = 1;
  const amber = new THREE.Color(0xffc94a), white = new THREE.Color(0xfff2c0);
  function step(dt, t) {
    const k = 1 - Math.exp(-dt * 7), still = reduce.matches;
    bot.position.y = .45 + (still ? 0 : Math.sin(t * 1.5) * .06);
    rod.rotation.z = still ? 0 : Math.sin(t * .9) * .05;
    const lx = ctl.lx, ly = ctl.ly;
    cur.lx += (lx - cur.lx) * k; cur.ly += (ly - cur.ly) * k;
    head.rotation.y = cur.lx * .6; head.rotation.x = -cur.ly * .25;
    bot.rotation.y = (still ? 0 : Math.sin(t * .5) * .16) + cur.lx * .28;
    let tr = .5 + (still ? 0 : Math.sin(t * 1.1) * .05), tl = -tr;
    if (ctl.wave > 0) { ctl.wave -= dt; tr = 2.4 + Math.sin(t * 10) * .25; }
    else if (ctl.point) { if (ctl.point.side > 0) tr = ctl.point.ang; else tl = -ctl.point.ang; }
    armR.rotation.z += (tr - armR.rotation.z) * k; armL.rotation.z += (tl - armL.rotation.z) * k;
    let p = 0;
    if (ctl.pumpP < 1) { ctl.pumpP = Math.min(1, ctl.pumpP + dt * 2.2); p = Math.sin(ctl.pumpP * Math.PI); }
    head.position.y = .52 + p * .11; torso.scale.y = 1 - p * .03;
    if (!still && t > blinkAt) { blinkP = 0; blinkAt = t + 3 + Math.random() * 3.5; }
    if (blinkP < 1) blinkP = Math.min(1, blinkP + dt * 7);
    const blink = blinkP < 1 ? Math.max(.08, Math.abs(blinkP * 2 - 1)) : 1;
    const eyeT = (ctl.hover || ctl.point ? 1.3 : 1) + p * .5;
    eyeS += (eyeT - eyeS) * k;
    eyes.scale.set(eyeS, eyeS * blink, 1);
    eyeMat.color.copy(amber).lerp(white, ctl.hover ? .6 : p);
    glowMat.opacity = .75 + (still ? 0 : Math.sin(t * 3) * .15) + p * .2;
  }
  let raf = 0, last = 0, activeUntil = 0;
  function frame(now) {
    raf = 0;
    if (document.hidden) return;
    const idle = now > activeUntil;
    if (idle && reduce.matches) { r.render(scene, cam); return; }
    const gap = idle ? 90 : 30;
    if (now - last >= gap) { step(Math.min(.1, (now - last) / 1000), now / 1000); r.render(scene, cam); last = now; }
    raf = requestAnimationFrame(frame);
  }
  const wake = (ms = 800) => { activeUntil = Math.max(activeUntil, performance.now() + ms); if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', () => wake(300));
  wake(1500);
  return { canvas, wake };
}

// ---------- DOM ----------
const root = document.createElement('aside');
root.className = 'pb';
root.setAttribute('aria-label', 'Навигатор по сайту');
root.innerHTML = `
<div class="pb-plate" id="pb-plate" role="status" aria-live="polite" hidden><span class="pb-pin" aria-hidden="true"></span><p class="pb-text"></p><div class="pb-actions"><a class="pb-act" href="#" hidden></a><button type="button" class="pb-skip">Понятно</button><button type="button" class="pb-mute" hidden>Отключить подсказки</button></div></div>
<div class="pb-panel" id="pb-panel" role="dialog" aria-label="Навигатор по разделам" hidden><span class="pb-pin" aria-hidden="true"></span><div class="pb-head"><span>Навигатор</span><button type="button" class="pb-x" aria-label="Закрыть">×</button></div><ul class="pb-list"></ul><button type="button" class="pb-ask" data-help>Задать вопрос мотористу</button><label class="pb-switch"><input type="checkbox" checked><span class="pb-track" aria-hidden="true"></span><span>Показывать подсказки</span></label></div>
<button type="button" class="pb-bot" aria-expanded="false" aria-controls="pb-panel" aria-label="Навигатор по сайту. Открыть разделы"><span class="pb-glow" aria-hidden="true"></span><span class="pb-stage">${glyph('pb-glyph')}</span></button>`;
document.body.append(root);

const beam = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
beam.setAttribute('class', 'pb-beam');
beam.setAttribute('aria-hidden', 'true');
beam.innerHTML = '<defs><linearGradient id="pbBeamG" x1="0" x2="1"><stop offset="0" stop-color="#ffe493" stop-opacity=".2"/><stop offset="1" stop-color="#ffd21c"/></linearGradient></defs><path class="line"/><circle class="node" r="3.5"/><circle class="node" r="3.5"/><circle class="node" r="6"/><circle class="end" r="2"/><path class="brk"/>';
document.body.append(beam);

const tip = document.createElement('div');
tip.className = 'pb-tip'; tip.id = 'pb-tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
document.body.append(tip);

const stage = $('.pb-stage', root), botBtn = $('.pb-bot', root);
const plate = $('#pb-plate', root), panel = $('#pb-panel', root);
const textEl = $('.pb-text', plate), actEl = $('.pb-act', plate), skipEl = $('.pb-skip', plate), muteEl = $('.pb-mute', plate);
const sw = $('input', panel);

// Replace the old gear icons with the piston mark.
$$('.q-ask .mechanism, .assistant-art .mechanism').forEach(el => {
  const t = document.createElement('template');
  t.innerHTML = glyph('mechanism pb-icon', true);
  el.replaceWith(t.content.firstChild);
});

// Fade helpers for plates
const timers = new WeakMap();
function showEl(el) {
  clearTimeout(timers.get(el)); el.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-on')));
}
function hideEl(el) {
  el.classList.remove('is-on');
  timers.set(el, setTimeout(() => { el.hidden = true; }, 260));
}

// ---------- navigation panel ----------
const here = (h) => (isHome ? h : 'index.html' + h);
const NAV = [
  ['Услуги', here('#dirs')], ['Каталог', here('#catalog')], ['Выкуп', 'buyout.html'],
  ['Заявка', $('#request') ? '#request' : here('#request')], ['Контакты', $('#contacts') ? '#contacts' : here('#contacts')]
];
$('.pb-list', panel).innerHTML = NAV.map(([t, h]) => `<li><a class="pb-link" href="${h}"${h === page ? ' aria-current="page"' : ''}>${t}</a></li>`).join('');

let panelOpen = false;
function openPanel() {
  dismiss(); panelOpen = true; showEl(panel);
  botBtn.setAttribute('aria-expanded', 'true');
  ctl.hover = true; api?.wake(1200);
}
function closePanel(focusBot) {
  if (!panelOpen) return;
  panelOpen = false; hideEl(panel);
  botBtn.setAttribute('aria-expanded', 'false');
  ctl.hover = false; api?.wake(600);
  if (focusBot) botBtn.focus({ preventScroll: true });
}
function pump() {
  if (api) { ctl.pumpP = 0; api.wake(900); }
  else { stage.classList.remove('pb-bump'); void stage.offsetWidth; stage.classList.add('pb-bump'); }
}
botBtn.addEventListener('click', () => { pump(); panelOpen ? closePanel() : openPanel(); });
botBtn.addEventListener('pointerenter', () => { if (finePointer.matches) { ctl.hover = true; api?.wake(900); } });
botBtn.addEventListener('pointerleave', () => { if (!panelOpen) ctl.hover = false; });
$('.pb-x', panel).addEventListener('click', () => closePanel(true));
panel.addEventListener('click', e => { if (e.target.closest('a,[data-help]')) closePanel(); });
addEventListener('keydown', e => { if (e.key === 'Escape') { if (panelOpen) closePanel(true); else if (active) dismiss(); hideTip(); } });
document.addEventListener('pointerdown', e => { if (panelOpen && !root.contains(e.target)) closePanel(); });

// hints on/off
let off = local.get('pb-off') === '1';
sw.checked = !off;
sw.addEventListener('change', () => { off = !sw.checked; local.set('pb-off', off ? '1' : '0'); if (off) dismiss(); });
muteEl.addEventListener('click', () => { off = true; sw.checked = false; local.set('pb-off', '1'); dismiss(); });

// ---------- pointer beam ----------
const $line = $('.line', beam), $nodes = $$('.node', beam), $end = $('.end', beam), $brk = $('.brk', beam);
const headerH = () => (($('.mast') || {}).offsetHeight || 64);
const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > headerH() + 8 && r.top < innerHeight - 8; };
const fully = (el) => { const r = el.getBoundingClientRect(); return r.top >= headerH() + 8 && r.bottom <= innerHeight - (innerWidth <= 660 ? 80 : 8); };
function botPoint() { const r = stage.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .32, w: r.width }; }

let active = null, rafBeam = 0;
function drawBeam() {
  rafBeam = 0;
  if (!active) return;
  const el = active.gEl;
  if (!visible(el)) { dismiss(); return; }
  const rc = el.getBoundingClientRect(), pad = 8;
  const L = rc.left - pad, T = rc.top - pad, R = rc.right + pad, B = rc.bottom + pad;
  const b = botPoint();
  const dx = (L + R) / 2 - b.x, dyUp = b.y - (T + B) / 2;
  const side = dx >= 0 ? 1 : -1;
  const sx = b.x + side * b.w * .3, sy = b.y + 4;
  const ex = clamp(sx, L, R), ey = clamp(sy, T, B);
  const inside = sx > L && sx < R && sy > T && sy < B;
  const len = Math.hypot(ex - sx, ey - sy);
  ctl.point = { side, ang: clamp(Math.atan2(Math.abs(dx), -dyUp), .55, 3) };
  ctl.lx = clamp(dx / (innerWidth * .45), -1, 1); ctl.ly = clamp(dyUp / (innerHeight * .5), -1, 1);
  api?.wake(400);
  if (inside || len < 24) { $line.setAttribute('d', ''); $nodes.forEach(n => n.setAttribute('r', 0)); }
  else {
    const mx = (sx + ex) / 2, my = (sy + ey) / 2 - len * .12;
    $line.setAttribute('d', `M${sx} ${sy}Q${mx} ${my} ${ex} ${ey}`);
    const q = (t) => [(1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * ex, (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * ey];
    [[.33, 0, 3.5], [.66, 1, 3.5]].forEach(([t, i, rr]) => { const [x, y] = q(t); $nodes[i].setAttribute('cx', x); $nodes[i].setAttribute('cy', y); $nodes[i].setAttribute('r', rr); });
    $nodes[2].setAttribute('cx', ex); $nodes[2].setAttribute('cy', ey); $nodes[2].setAttribute('r', 6);
    $end.setAttribute('cx', ex); $end.setAttribute('cy', ey);
    if (!beam.classList.contains('drawn')) $line.style.setProperty('--len', Math.ceil(len * 1.15));
  }
  const c = 13;
  $brk.setAttribute('d', `M${L} ${T + c}V${T}H${L + c}M${R - c} ${T}H${R}V${T + c}M${R} ${B - c}V${B}H${R - c}M${L + c} ${B}H${L}V${B - c}`);
}
const queueBeam = () => { if (active && !rafBeam) rafBeam = requestAnimationFrame(drawBeam); };
addEventListener('scroll', () => { lastScroll = performance.now(); queueBeam(); }, { passive: true });
addEventListener('resize', queueBeam);

// ---------- hints ----------
const E = '.request-form';
const HINTS = [
  { id: 'pick', trigger: '.hero-new', target: '#codes', dwell: 2200, text: 'Выберите код двигателя. Ниже появятся ориентировочные цены на ремонт и контрактный мотор.' },
  { id: 'vin', trigger: '.vin-request', target: '.vin-request', dwell: 1500, text: 'Не знаете код мотора? Мотористы подберут по VIN. Нажмите эту кнопку.' },
  { id: 'dirs', trigger: '#dirs', target: '#dirs .dcard', text: 'Направления работ. Откройте карточку нужной услуги.' },
  { id: 'steps', trigger: '#steps', target: '#steps .workflow-step', text: 'Порядок работы по шагам: от обращения до результата.' },
  { id: 'catalog', trigger: '#catalog', target: '#catalog .item', text: 'Запчасти и услуги. Откройте карточку, чтобы узнать подробности.' },
  { id: 'works', trigger: '#works', target: '#works h2', text: 'Выполненные работы цеха: видео и разбор случая.' },
  { id: 'hero', trigger: '.service-hero', target: '.service-hero .btn', dwell: 2200, text: 'Главное действие этого раздела находится здесь.' },
  { id: 'prices', trigger: '.prices-panel', target: '.prices-panel', text: 'Ориентировочные цены. Точную сумму назовёт моторист после диагностики.' },
  { id: 'buy', trigger: '.buy-choices', target: '.buy-choices', text: 'Выберите, что хотите продать: автомобиль или запчасти.' },
  { id: 'form', trigger: '#request', target: E, dwell: 1800, text: 'Достаточно двух полей: двигатель и задача. Текст можно проверить перед отправкой.' },
  { id: 'contacts', trigger: '#contacts', target: '.bigphone', text: 'Позвонить можно сразу. Приёмка в Кузовлево, д. 50, время лучше уточнить.' }
];
const hints = HINTS.map(h => ({ ...h, tEl: $(h.trigger), gEl: $(h.target), since: 0 })).filter(h => h.tEl && h.gEl);
const seen = new Set(JSON.parse(sess.get('pb-seen') || '[]'));
let shown = 0, lastEnd = performance.now() + 1500, lastScroll = 0, hideT = 0, hoverPlate = false;

if (hints.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    const ok = e.isIntersecting && (e.intersectionRatio >= .35 || e.intersectionRect.height > innerHeight * .45);
    hints.filter(h => h.tEl === e.target).forEach(h => { h.since = ok ? (h.since || performance.now()) : 0; });
  }), { threshold: [0, .35, .6] });
  new Set(hints.map(h => h.tEl)).forEach(el => io.observe(el));
}
plate.addEventListener('pointerenter', () => { hoverPlate = true; });
plate.addEventListener('pointerleave', () => { hoverPlate = false; armHide(); });

const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
const busy = () => panelOpen || active || typing() || $('dialog[open]') || $('.mast .menu-toggle[aria-expanded="true"]');

function showHint(h) {
  active = h; seen.add(h.id); sess.set('pb-seen', JSON.stringify([...seen])); shown++;
  textEl.textContent = h.text;
  const needGo = !fully(h.gEl);
  actEl.hidden = !needGo;
  if (needGo) { actEl.textContent = 'Показать'; actEl.href = '#'; }
  muteEl.hidden = shown < 3;
  beam.classList.remove('drawn'); beam.classList.add('draw');
  void beam.getBoundingClientRect();
  beam.classList.add('is-on');
  setTimeout(() => beam.classList.add('drawn'), 800);
  showEl(plate); drawBeam(); armHide();
}
function armHide() { clearTimeout(hideT); if (active) hideT = setTimeout(() => { if (hoverPlate) armHide(); else dismiss(); }, 8500); }
function dismiss() {
  if (!active) return;
  active = null; clearTimeout(hideT);
  hideEl(plate); beam.classList.remove('is-on', 'draw', 'drawn');
  ctl.point = null; ctl.lx = ctl.ly = 0; lastEnd = performance.now(); api?.wake(600);
}
actEl.addEventListener('click', e => { e.preventDefault(); const el = active?.gEl; if (el) el.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'auto' : 'smooth' }); actEl.hidden = true; armHide(); });
skipEl.addEventListener('click', dismiss);

function tick() {
  if (off || document.hidden) return;
  const now = performance.now();
  if (active || busy() || now - lastEnd < 4500 || now - lastScroll < 700 || shown >= 6) return;
  const h = hints.find(x => !seen.has(x.id) && x.since && now - x.since > (x.dwell || 1400) && visible(x.gEl));
  if (h) showHint(h);
}
setInterval(tick, 700);

// Reactions to clicks, and a follow-up hint after the engine is picked.
let followed = false;
document.addEventListener('click', e => {
  if (root.contains(e.target)) return;
  const t = e.target.closest('.btn,#codes button,#fam button,[data-help],.q-ask,.vin-request');
  if (t) pump();
  if (!followed && !off && e.target.closest('#codes button') && $('.engine-links') && !seen.has('after-pick')) {
    followed = true; dismiss();
    setTimeout(() => { if (!active && !panelOpen) showHint({ id: 'after-pick', gEl: $('.engine-links'), text: 'Двигатель выбран. Отсюда можно перейти к ремонту, контрактному ДВС или запчастям.' }); }, 700);
  }
}, true);
document.addEventListener('submit', () => { pump(); setTimeout(pump, 350); }, true);

// ---------- cursor look ----------
let px = 0, py = 0, pr = 0;
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' || active || !api) return;
  px = e.clientX; py = e.clientY;
  if (!pr) pr = requestAnimationFrame(() => {
    pr = 0;
    const b = botPoint(), dx = px - b.x, dy = b.y - py;
    if (Math.hypot(dx, dy) > 520) { ctl.lx = ctl.ly = 0; return; }
    ctl.lx = clamp(dx / 260, -1, 1); ctl.ly = clamp(dy / 260, -1, 1); api.wake(500);
  });
}, { passive: true });

// ---------- tooltips in the same style ----------
const TIPS = [
  ['#main-nav a[href$="#dirs"]', 'Направления работ цеха'], ['#main-nav a[href$="#catalog"]', 'Запчасти и услуги'],
  ['#main-nav a[href$="buyout.html"]', 'Выкуп BMW и запчастей'], ['#main-nav a[href$="#reviews"]', 'Отзывы клиентов'],
  ['#main-nav a[href$="#contacts"]', 'Адрес и способы связи'], ['.head-phone', 'Позвонить мотористу'],
  ['.hero-question', 'Задать вопрос мотористу'], ['.vin-request', 'Подбор мотора по VIN'],
  ['.hero-rating', 'Оценка на Авито'], ['.hero-yandex', 'Отзывы на Яндекс Картах'], ['#fam button[data-f="m"]', 'Моторы серии M'],
  ['.q-ask', 'Вопрос мотористу']
];
for (const [sel, txt] of TIPS) $$(sel).forEach(el => { if (!el.dataset.pbtip) el.dataset.pbtip = txt; });
let tipFor = null, tipT = 0;
function placeTip(el) {
  tip.textContent = el.dataset.pbtip; tip.hidden = false;
  const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
  const below = r.top < h + 28;
  const x = clamp(r.left + r.width / 2 - w / 2, 8, innerWidth - w - 8);
  tip.style.transform = `translate(${Math.round(x)}px,${Math.round(below ? r.bottom + 12 : r.top - h - 12)}px)`;
  tip.style.setProperty('--px', Math.round(r.left + r.width / 2 - x) + 'px');
  tip.classList.toggle('below', below);
  requestAnimationFrame(() => tip.classList.add('is-on'));
}
function showTip(el, delay) {
  clearTimeout(tipT); tipFor = el;
  tipT = setTimeout(() => { if (tipFor !== el) return; placeTip(el); el.setAttribute('aria-describedby', 'pb-tip'); }, delay);
}
function hideTip() {
  clearTimeout(tipT);
  if (tipFor) tipFor.removeAttribute('aria-describedby');
  tipFor = null; tip.classList.remove('is-on');
  tipT = setTimeout(() => { if (!tipFor) tip.hidden = true; }, 200);
}
document.addEventListener('pointerover', e => { if (!finePointer.matches || e.pointerType === 'touch') return; const el = e.target.closest?.('[data-pbtip]'); if (el && el !== tipFor) showTip(el, 350); else if (!el && tipFor) hideTip(); });
document.addEventListener('focusin', e => { const el = e.target.closest?.('[data-pbtip]'); if (el && el.matches(':focus-visible')) showTip(el, 0); });
document.addEventListener('focusout', hideTip);
document.addEventListener('pointerdown', hideTip, true);
addEventListener('scroll', () => { if (tipFor) hideTip(); }, { passive: true });

// ---------- start ----------
setTimeout(() => root.classList.add('pb-in'), 900);
const start3d = () => init3d(stage).then(a => {
  if (!a) return;
  api = a; stage.prepend(a.canvas); stage.classList.add('is-3d');
  if (!sess.get('pb-greeted')) { sess.set('pb-greeted', '1'); setTimeout(() => { ctl.wave = 1.6; api.wake(2200); }, 1300); }
});
if ('requestIdleCallback' in window) requestIdleCallback(start3d, { timeout: 2500 }); else setTimeout(start3d, 1200);