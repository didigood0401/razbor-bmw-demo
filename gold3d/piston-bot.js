// Piston navigator: a golden 3D object that guides the visitor.
// It never speaks. Hints are short text labels, shown rarely and only once per session.
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
const mobileMQ = matchMedia('(max-width:660px)');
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
  return `<svg class="${cls}" viewBox="${icon ? '8 4 48 58' : '0 0 64 96'}" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#7a4d07"/><stop offset=".28" stop-color="#ffe493"/><stop offset=".55" stop-color="#f2b81c"/><stop offset="1" stop-color="#6a4206"/></linearGradient></defs><path d="M14 50 8 62M50 50l6 12" stroke="url(#${id})" stroke-width="3" stroke-linecap="round" fill="none"/><rect x="28" y="56" width="8" height="20" rx="3" fill="url(#${id})"/><circle cx="32" cy="84" r="8" fill="none" stroke="url(#${id})" stroke-width="4"/><circle cx="32" cy="84" r="3" fill="#ffc94a"/><rect x="14" y="8" width="36" height="50" rx="7" fill="url(#${id})"/><rect x="18" y="14" width="28" height="13" rx="6" fill="#0c0a07"/><rect x="21" y="19.5" width="22" height="2.4" rx="1.2" fill="#ffc94a"/><path d="M14 33h36M14 38h36M14 43h36" stroke="#4d3004" stroke-width="1.6" opacity=".8"/></svg>`;
}

// shared control state, read by the 3D loop
const ctl = { skip: null, sv: 0, lx: 0, ly: 0, point: null, hover: false, boot: 0, pumpP: 1 };
let api = null;

// ---------- 3D object ----------
async function init3d(stage) {
  let THREE;
  try { THREE = await import('./three.module.min.js'); } catch (_) { return null; }
  let r;
  try { r = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' }); } catch (_) { return null; }
  r.setClearColor(0x000000, 0);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.12;

  // Studio environment: soft boxes and strip lights for long, believable reflections.
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0x3a322a);
  for (const [x, y, z, w, h, c] of [[-4,3,4,3,8,0xffffff],[4,2,2,2,7,0xfff3d6],[0,5,-2,7,3,0xffe7a0],[0,0,-5,2,8,0x2a2a2a],[0,-4,3,8,2,0x7a5a22],[-5,0,-1,1,9,0xffffff],[5,-1,-2,1,9,0xffd98a],[0,.6,6,2.2,6,0xfff0c4],[-2.5,0,5,.8,7,0xffffff],[2.6,1,5,.6,7,0xffe6b0]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    p.position.set(x, y, z); p.lookAt(0, 0, 0); studio.add(p);
  }
  const pm = new THREE.PMREMGenerator(r);
  const env = pm.fromScene(studio, 0.03).texture;
  pm.dispose();
  studio.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });

  // Lathe-turned finish: fine grooves run around the circumference (constant along u).
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const turned = (lo, hi) => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 512;
    const g = c.getContext('2d');
    if (!g) return null;
    for (let y = 0; y < 512; y++) { const v = Math.round(lo + rnd() * (hi - lo)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, 4, 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  };
  const bump = turned(90, 170), rough = turned(185, 255);
  const M = (color, metalness, roughness, extra) => new THREE.MeshPhysicalMaterial(Object.assign({
    color, metalness, roughness, envMap: env, envMapIntensity: 1.7, bumpMap: bump, bumpScale: .5, roughnessMap: rough, clearcoat: .12, clearcoatRoughness: .3
  }, extra));
  const gold = M(0xf0b524, 1, .24);
  const polished = M(0xffe08a, 1, .1, { bumpScale: 0, roughnessMap: null, envMapIntensity: 1.9 });
  const bronze = M(0x7a4e0a, .95, .42, { clearcoat: 0, envMapIntensity: 1.2 });
  const steel = M(0x6b737d, 1, .28, { envMapIntensity: 1.5 });
  const glass = M(0x0a0806, .15, .035, { bumpMap: null, roughnessMap: null, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.4 });
  const slitMat = new THREE.MeshBasicMaterial({ color: 0xffc94a, toneMapped: false });
  const scanMat = new THREE.MeshBasicMaterial({ color: 0xfff4cf, toneMapped: false, transparent: true, opacity: .9 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb830, toneMapped: false, transparent: true, opacity: .85 });
  const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
  const lathe = (pts, m) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 72), m);

  const bot = new THREE.Group();
  // Torso: skirt with a real ring pack (three lands, turned grooves) and oil slots
  const torso = new THREE.Group();
  torso.add(lathe([[.46,-.66],[.49,-.656],[.5,-.64],[.5,.05],[.466,.052],[.466,.072],[.5,.074],[.5,.11],[.466,.112],[.466,.132],[.5,.134],[.5,.17],[.466,.172],[.466,.192],[.5,.194],[.5,.222],[.47,.226],[0,.226]], gold));
  for (const y of [.073, .133, .193]) torso.add(mesh(new THREE.TorusGeometry(.5, .006, 6, 72).rotateX(Math.PI / 2), polished, 0, y, 0));
  torso.add(mesh(new THREE.TorusGeometry(.5, .01, 8, 72).rotateX(Math.PI / 2), polished, 0, -.64, 0));
  for (const x of [-.17, 0, .17]) torso.add(mesh(new THREE.BoxGeometry(.055, .26, .03), glass, x, -.36, Math.sqrt(.25 - x * x) - .006));
  torso.add(mesh(new THREE.CylinderGeometry(.455, .455, .06, 48), glass, 0, .245, 0));
  bot.add(torso);
  // Head: piston crown, glass visor and one LED slit with a scanning highlight
  const head = new THREE.Group(); head.position.y = .5;
  head.add(lathe([[0,-.25],[.47,-.25],[.5,-.23],[.5,.2],[.485,.235],[.46,.25],[.36,.25],[.35,.232],[0,.226]], gold));
  head.add(mesh(new THREE.TorusGeometry(.4, .008, 6, 64).rotateX(Math.PI / 2), polished, 0, .252, 0));
  head.add(mesh(new THREE.CylinderGeometry(.29, .32, .014, 48), bronze, 0, .248, 0));
  head.add(mesh(new THREE.TorusGeometry(.5, .007, 6, 72).rotateX(Math.PI / 2), polished, 0, .13, 0));
  head.add(mesh(new THREE.TorusGeometry(.5, .007, 6, 72).rotateX(Math.PI / 2), polished, 0, -.12, 0));
  head.add(mesh(new THREE.CylinderGeometry(.508, .508, .22, 56, 1, true, -1.15, 2.3), glass, 0, .005, 0));
  const slit = mesh(new THREE.CylinderGeometry(.512, .512, .03, 48, 1, true, -.8, 1.6), slitMat, 0, .005, 0);
  const scanner = new THREE.Group();
  scanner.add(mesh(new THREE.CylinderGeometry(.514, .514, .03, 16, 1, true, -.12, .24), scanMat, 0, .005, 0));
  head.add(slit, scanner);
  bot.add(head);
  // Wrist pin through the skirt; slim articulated pointer arms hang from its ends
  bot.add(mesh(new THREE.CylinderGeometry(.06, .06, 1.16, 24).rotateZ(Math.PI / 2), steel, 0, -.3, 0));
  const mkArm = (side) => {
    const sh = new THREE.Group(); sh.position.set(side * .6, -.3, 0);
    sh.add(mesh(new THREE.CylinderGeometry(.1, .1, .05, 32).rotateZ(Math.PI / 2), steel, 0, 0, 0));
    sh.add(mesh(new THREE.CylinderGeometry(.065, .065, .06, 32).rotateZ(Math.PI / 2), polished, side * .02, 0, 0));
    sh.add(mesh(new THREE.CylinderGeometry(.026, .03, .3, 16), steel, 0, -.16, 0));
    const el = new THREE.Group(); el.position.y = -.31;
    el.add(mesh(new THREE.CylinderGeometry(.046, .046, .06, 24).rotateZ(Math.PI / 2), gold, 0, 0, 0));
    el.add(mesh(new THREE.CylinderGeometry(.026, .01, .26, 16), steel, 0, -.14, 0));
    const dot = mesh(new THREE.SphereGeometry(.022, 12, 8), slitMat, 0, -.28, 0);
    el.add(dot); sh.add(el); bot.add(sh);
    return { sh, el, dot, ang: .14, bend: .55 };
  };
  const armR = mkArm(1), armL = mkArm(-1);
  // Connecting rod and the big end acting as the base ring
  const rod = new THREE.Group(); rod.position.y = -.66;
  rod.add(mesh(new THREE.CylinderGeometry(.095, .065, .6, 32), steel, 0, -.3, 0));
  for (const y of [-.03, -.16]) rod.add(mesh(new THREE.TorusGeometry(.098 - (y < -.1 ? .012 : 0), .012, 8, 32).rotateX(Math.PI / 2), polished, 0, y, 0));
  rod.add(mesh(new THREE.TorusGeometry(.2, .068, 20, 56), gold, 0, -.74, 0));
  rod.add(mesh(new THREE.CircleGeometry(.132, 40), glowMat, 0, -.74, .004));
  for (const x of [-.2, .2]) rod.add(mesh(new THREE.CylinderGeometry(.034, .034, .03, 6).rotateX(Math.PI / 2), steel, x, -.74, .07));
  bot.add(rod);
  bot.position.y = .45;

  const scene = new THREE.Scene();
  scene.add(bot);
  const key = new THREE.DirectionalLight(0xfff0cc, 1.0); key.position.set(2, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd9a0, .7); rim.position.set(-3, 1, -3); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffffff, .2));
  const cam = new THREE.PerspectiveCamera(30, 1, .1, 30);
  cam.position.set(0, .2, 6.4); cam.lookAt(0, -.05, 0);

  const canvas = r.domElement;
  const resize = () => {
    const w = stage.clientWidth || 108, h = stage.clientHeight || 124;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    api?.wake(300);
  };
  resize();
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage); else addEventListener('resize', resize);

  const cur = { lx: 0, ly: 0 };
  let slitS = 1;
  const amber = new THREE.Color(0xffc94a), hot = new THREE.Color(0xfff0b8), dim = new THREE.Color(0x4a3410);
  function step(dt, t) {
    const k = 1 - Math.exp(-dt * 7), still = reduce.matches;
    ctl.boot = Math.min(1, ctl.boot + dt * .9);
    bot.position.y = .45 + (still ? 0 : Math.sin(t * 1.5) * .05);
    rod.rotation.z = still ? 0 : Math.sin(t * .9) * .04;
    cur.lx += (ctl.lx - cur.lx) * k; cur.ly += (ctl.ly - cur.ly) * k;
    head.rotation.y = cur.lx * .6; head.rotation.x = -cur.ly * .22;
    // scrolling: the head follows the direction of travel, the rod lags slightly
    ctl.sv *= Math.exp(-dt * 2.5);
    if (!still) { head.rotation.x += ctl.sv * .28; rod.rotation.z += ctl.sv * .1; bot.position.y -= ctl.sv * .05; }
    bot.rotation.y = (still ? 0 : Math.sin(t * .5) * .14) + cur.lx * .26;
    // arms: folded at rest, the pointer arm extends toward the target
    for (const [a, side] of [[armR, 1], [armL, -1]]) {
      const on = ctl.point && ctl.point.side === side;
      const tAng = on ? ctl.point.ang : .14, tBend = on ? 0 : .55;
      a.ang += (tAng - a.ang) * k; a.bend += (tBend - a.bend) * k;
      a.sh.rotation.z = side * a.ang; a.el.rotation.z = -side * a.bend;
      const s = on ? 1 : .001; a.dot.scale.setScalar(a.dot.scale.x + (s - a.dot.scale.x) * k);
    }
    let p = 0;
    if (ctl.pumpP < 1) { ctl.pumpP = Math.min(1, ctl.pumpP + dt * 2.2); p = Math.sin(ctl.pumpP * Math.PI); }
    head.position.y = .5 + p * .1; torso.scale.y = 1 - p * .03;
    // visor slit: power-up on first appearance, brighter on hover / pointing
    const lit = ctl.hover || ctl.point ? 1 : 0;
    slitS += ((1 + lit * .45 + p * .8) - slitS) * k;
    slit.scale.y = slitS;
    slitMat.color.copy(dim).lerp(amber, ctl.boot).lerp(hot, clamp(lit * .55 + p, 0, 1));
    scanner.rotation.y = still ? 0 : Math.sin(t * 1.1) * .55;
    scanMat.opacity = ctl.boot * (.35 + lit * .5 + p * .4);
    glowMat.opacity = ctl.boot * (.72 + (still ? 0 : Math.sin(t * 2.4) * .1) + p * .25);
  }
  let raf = 0, last = 0, activeUntil = 0;
  function frame(now) {
    raf = 0;
    if (document.hidden || (ctl.skip && ctl.skip())) return;
    const idle = now > activeUntil;
    if (idle && reduce.matches) { step(.05, now / 1000); r.render(scene, cam); return; }
    const gap = idle ? 90 : 30;
    if (now - last >= gap) { step(Math.min(.1, (now - last) / 1000), now / 1000); r.render(scene, cam); last = now; }
    raf = requestAnimationFrame(frame);
  }
  const wake = (ms = 800) => { activeUntil = Math.max(activeUntil, performance.now() + ms); if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } };
  document.addEventListener('visibilitychange', () => wake(300));
  wake(1800);
  return { canvas, wake };
}

// ---------- DOM ----------
const root = document.createElement('aside');
root.className = 'pb';
root.setAttribute('aria-label', 'Навигатор по сайту');
root.innerHTML = `
<div class="pb-plate" id="pb-plate" role="status" aria-live="polite" hidden><span class="pb-pin" aria-hidden="true"></span><p class="pb-text"><b></b><small></small></p><div class="pb-actions"><a class="pb-act" href="#" hidden></a><button type="button" class="pb-skip">Скрыть</button><button type="button" class="pb-mute" hidden>Отключить подсказки</button></div></div>
<div class="pb-panel" id="pb-panel" role="dialog" aria-label="Навигатор по разделам" hidden><span class="pb-pin" aria-hidden="true"></span><div class="pb-head"><span>Навигатор</span><button type="button" class="pb-x" aria-label="Закрыть">×</button></div><ul class="pb-list"></ul><button type="button" class="pb-ask" data-help>Задать вопрос мотористу</button><label class="pb-switch"><input type="checkbox" checked><span class="pb-track" aria-hidden="true"></span><span>Показывать подсказки</span></label></div>
<button type="button" class="pb-bot" aria-expanded="false" aria-controls="pb-panel" aria-label="Навигатор по сайту. Открыть разделы"><span class="pb-shadow" aria-hidden="true"></span><span class="pb-stage">${glyph('pb-glyph')}</span></button>`;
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
const titleEl = $('.pb-text b', plate), subEl = $('.pb-text small', plate);
const actEl = $('.pb-act', plate), skipEl = $('.pb-skip', plate), muteEl = $('.pb-mute', plate);
const sw = $('input', panel);
root.prepend(botBtn); // keyboard order: robot first, then its panel
$('.pb-switch', panel).insertAdjacentHTML('afterend', '<button type="button" class="pb-hide">Скрыть помощника</button>');

// Replace the old gear icons with the piston mark.
$$('.q-ask .mechanism, .assistant-art .mechanism').forEach(el => {
  const t = document.createElement('template');
  t.innerHTML = glyph('mechanism pb-icon', true);
  el.replaceWith(t.content.firstChild);
});

const timers = new WeakMap();
function showEl(el) {
  clearTimeout(timers.get(el)); el.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-on')));
}
function hideEl(el) {
  el.classList.remove('is-on');
  timers.set(el, setTimeout(() => { el.hidden = true; }, 260));
}

// ---------- docking: keep clear of buttons, links and fields ----------
const INTERACTIVE = 'a[href],button,input,select,textarea,summary,[role="button"],img,video,iframe,p,h1,h2,h3,h4,li,label';
const TEXTY = /^(P|H1|H2|H3|H4|LI|LABEL)$/;
let dock = 'left', peek = false, dockT = 0;
function measureBar() {
  const q = $('.quick-contact');
  let bar = 0;
  if (q) { const cs = getComputedStyle(q); if (cs.position === 'fixed' && q.offsetWidth > innerWidth * .9) bar = q.offsetHeight; }
  const v = bar ? (bar + 8) + 'px' : '';
  root.style.setProperty('--pb-bottom', v); restore.style.setProperty('--pb-bottom', v);
}
function hits(rc) {
  const m = 6, L = rc.left + m, R = rc.right - m, T = rc.top + m, B = rc.bottom - m;
  for (const el of $$(INTERACTIVE)) {
    if (root.contains(el) || el.closest('.quick-contact,.mast')) continue;
    const e = el.getBoundingClientRect();
    if (e.width < 2 || e.height < 2 || e.bottom < 0 || e.top > innerHeight) continue;
    if (/^(IMG|VIDEO|IFRAME)$/.test(el.tagName) && e.width > innerWidth * .8) continue; // full-bleed backdrops
    if (!(e.right > L && e.left < R && e.bottom > T && e.top < B)) continue;
    if (!TEXTY.test(el.tagName)) return true;
    const rg = document.createRange(); rg.selectNodeContents(el);
    for (const l of rg.getClientRects()) if (l.width > 1 && l.right > L && l.left < R && l.bottom > T && l.top < B) return true;
  }
  return false;
}
function applyDock(side, pk) {
  dock = side; peek = pk;
  root.classList.toggle('pb--right', side === 'right');
  root.classList.toggle('pb--peek', pk);
}
function reDock() {
  if (panelOpen || active) return;
  measureBar();
  const was = dock;
  root.classList.remove('pb--right', 'pb--peek');
  const left = root.getBoundingClientRect();
  const right = { left: innerWidth - left.right, right: innerWidth - left.left, top: left.top, bottom: left.bottom };
  const sides = mobileMQ.matches ? [['left', left], ['right', right]] : [['left', left]];
  for (const [s, rc] of sides) if (!hits(rc)) { applyDock(s, false); return; }
  applyDock('left', true);
}
const scheduleDock = (ms = 600) => { clearTimeout(dockT); dockT = setTimeout(reDock, ms); };

// ---------- navigation panel ----------
const here = (h) => (isHome ? h : 'index.html' + h);
const NAV = [
  ['Услуги', here('#dirs')], ['Каталог', here('#catalog')], ['Выкуп', 'buyout.html'],
  ['Заявка', $('#request') ? '#request' : here('#request')], ['Контакты', $('#contacts') ? '#contacts' : here('#contacts')]
];
$('.pb-list', panel).innerHTML = NAV.map(([t, h]) => `<li><a class="pb-link" href="${h}"${h === page ? ' aria-current="page"' : ''}>${t}</a></li>`).join('');

let panelOpen = false;
function openPanel() {
  dismiss(); root.classList.remove('pb--peek'); panelOpen = true; showEl(panel);
  botBtn.setAttribute('aria-expanded', 'true');
  ctl.hover = true; api?.wake(1200);
}
function closePanel(focusBot) {
  if (!panelOpen) return;
  panelOpen = false; hideEl(panel);
  botBtn.setAttribute('aria-expanded', 'false');
  ctl.hover = false; api?.wake(600); scheduleDock(400);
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

let off = local.get('pb-off') === '1';
sw.checked = !off;
sw.addEventListener('change', () => {
  off = !sw.checked; local.set('pb-off', off ? '1' : '0');
  if (off) dismiss();
  else { for (const k in seenMap) delete seenMap[k]; local.set('pb-seen2', '{}'); sess.set('pb-n', '0'); lastEnd = performance.now(); }
});
muteEl.addEventListener('click', () => { off = true; sw.checked = false; local.set('pb-off', '1'); dismiss(); });

// ---------- pointer beam ----------
const $line = $('.line', beam), $nodes = $$('.node', beam), $end = $('.end', beam), $brk = $('.brk', beam);
const headerH = () => (($('.mast') || {}).offsetHeight || 64);
const barH = () => (parseFloat(root.style.getPropertyValue('--pb-bottom')) || 8);
const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > headerH() + 8 && r.top < innerHeight - 8; };
const fully = (el) => { const r = el.getBoundingClientRect(); return r.top >= headerH() + 8 && r.bottom <= innerHeight - (mobileMQ.matches ? barH() + 8 : 8); };
function botPoint() { const r = stage.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .32, w: r.width }; }

let active = null, rafBeam = 0, lastScroll = 0;
function drawBeam() {
  rafBeam = 0;
  if (!active) return;
  const el = active.gEl;
  if (!el) return;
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
    [[.33, 0], [.66, 1]].forEach(([t, i]) => { const [x, y] = q(t); $nodes[i].setAttribute('cx', x); $nodes[i].setAttribute('cy', y); $nodes[i].setAttribute('r', 3.5); });
    $nodes[2].setAttribute('cx', ex); $nodes[2].setAttribute('cy', ey); $nodes[2].setAttribute('r', 6);
    $end.setAttribute('cx', ex); $end.setAttribute('cy', ey);
    if (!beam.classList.contains('drawn')) $line.style.setProperty('--len', Math.ceil(len * 1.15));
  }
  const c = 13;
  $brk.setAttribute('d', `M${L} ${T + c}V${T}H${L + c}M${R - c} ${T}H${R}V${T + c}M${R} ${B - c}V${B}H${R - c}M${L + c} ${B}H${L}V${B - c}`);
}
const queueBeam = () => { if (active && !rafBeam) rafBeam = requestAnimationFrame(drawBeam); };
let scrollT = 0;
let lastY = scrollY;
addEventListener('scroll', () => {
  lastScroll = performance.now(); queueBeam();
  ctl.sv = clamp(ctl.sv * .5 + (scrollY - lastY) / 50, -1, 1); lastY = scrollY;
  if (!mobileMQ.matches) api?.wake(500);
  root.classList.add('pb--scroll'); clearTimeout(scrollT);
  scrollT = setTimeout(() => { root.classList.remove('pb--scroll'); api?.wake(800); }, 380);
  scheduleDock(600);
}, { passive: true });
addEventListener('resize', () => { queueBeam(); scheduleDock(150); });

// ---------- hints: short labels, impersonal tone ----------
const HINTS = [
  { id: 'pick', trigger: '.hero-new', target: '#codes', dwell: 2200, title: 'Выберите код двигателя', sub: 'Ниже появятся цены на ремонт и контрактный мотор.' },
  { id: 'vin', trigger: '.vin-request', target: '.vin-request', dwell: 1500, title: 'Код неизвестен', sub: 'Подбор двигателя по VIN.' },
  { id: 'dirs', trigger: '#dirs', target: '#dirs .dcard', title: 'Направления работ', sub: 'Откройте карточку нужной услуги.' },
  { id: 'steps', trigger: '#steps', target: '#steps .workflow-step', title: 'Порядок работы', sub: 'От обращения до результата.' },
  { id: 'catalog', trigger: '#catalog', target: '#catalog .item', title: 'Запчасти и услуги', sub: 'Откройте карточку для подробностей.' },
  { id: 'reviews', trigger: '#reviews', target: '#reviews h2', title: 'Отзывы клиентов', sub: 'Оценки Авито и Яндекс Карт.' },
  { id: 'faq', trigger: '.faq', target: '.faq h2', title: 'Частые вопросы', sub: 'Ответы на типовые вопросы.' },
  { id: 'other', trigger: '.other-engines', target: '.other-engines h2', title: 'Китайские двигатели', sub: 'Отдельное направление работ.' },
  { id: 'works', trigger: '#works', target: '#works h2', title: 'Выполненные работы', sub: 'Видео и разбор случая.' },
  { id: 'hero', trigger: '.service-hero', target: '.service-hero .btn', dwell: 2200, title: 'Основное действие раздела' },
  { id: 'prices', trigger: '.prices-panel', target: '.prices-panel', title: 'Ориентировочные цены', sub: 'Точную сумму называет моторист после диагностики.' },
  { id: 'buy', trigger: '.buy-choices', target: '.buy-choices', title: 'Что вы продаёте', sub: 'Выберите вариант.' },
  { id: 'form', trigger: '#request', target: '.request-form', dwell: 1800, title: 'Заявка', sub: 'Двигатель и задача. Текст можно проверить перед отправкой.' },
  { id: 'contacts', trigger: '#contacts', target: '.bigphone', title: 'Позвонить в цех', sub: 'Кузовлево, д. 50. Время приёмки лучше уточнить.' }
];
const hints = HINTS.map(h => ({ ...h, tEl: $(h.trigger), gEl: $(h.target), since: 0 })).filter(h => h.tEl && h.gEl);
const TTL = 14 * 864e5;
const seenMap = (() => { try { return JSON.parse(local.get('pb-seen2') || '{}'); } catch (_) { return {}; } })();
const seen = { has: id => !!seenMap[id] && Date.now() - seenMap[id] < TTL, add(id) { seenMap[id] = Date.now(); local.set('pb-seen2', JSON.stringify(seenMap)); } };
const sessN = () => +(sess.get('pb-n') || 0);
let shown = 0, lastEnd = performance.now() + 1500, hideT = 0, hoverPlate = false;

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
  active = h; seen.add(h.id); shown++; sess.set('pb-n', String(sessN() + 1));
  titleEl.textContent = h.title; subEl.textContent = h.sub || ''; subEl.hidden = !h.sub;
  root.classList.remove('pb--peek'); measureBar();
  const needGo = !!h.gEl && !fully(h.gEl);
  actEl.hidden = !(needGo || h.cta); actEl.href = '#';
  actEl.textContent = h.cta ? h.cta.label : 'Показать';
  muteEl.hidden = sessN() < 3;
  if (h.gEl) {
    beam.classList.remove('drawn'); beam.classList.add('draw');
    void beam.getBoundingClientRect();
    beam.classList.add('is-on');
    setTimeout(() => beam.classList.add('drawn'), 800);
  }
  showEl(plate); drawBeam(); setTimeout(queueBeam, 420); armHide();
}
function armHide() { clearTimeout(hideT); if (active) hideT = setTimeout(() => { if (hoverPlate) armHide(); else dismiss(); }, 8000); }
function dismiss() {
  if (!active) return;
  const wasWelcome = active.id === 'welcome';
  active = null; clearTimeout(hideT);
  hideEl(plate); beam.classList.remove('is-on', 'draw', 'drawn');
  ctl.point = null; ctl.lx = ctl.ly = 0; lastEnd = performance.now() - (wasWelcome ? 4500 : 0); api?.wake(600); scheduleDock(500);
}
actEl.addEventListener('click', e => {
  e.preventDefault();
  const h = active; if (!h) return;
  if (h.cta) { dismiss(); h.cta.run(); return; }
  if (h.gEl) h.gEl.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'auto' : 'smooth' });
  actEl.hidden = true; armHide();
});
skipEl.addEventListener('click', dismiss);

let welcomed = local.get('pb-welcome') === '1';
function welcome() {
  welcomed = true; local.set('pb-welcome', '1');
  root.classList.add('pb--invite'); setTimeout(() => root.classList.remove('pb--invite'), 6500);
  showHint({ id: 'welcome', title: 'Навигатор по сайту', sub: 'Разделы, подбор по коду двигателя и заявка.', cta: { label: 'Открыть', run: openPanel } });
}
function tick() {
  if (off || gone || document.hidden) return;
  const now = performance.now();
  if (active || busy() || now - lastScroll < 700 || sessN() >= 6) return;
  if (!welcomed && now > 3500) { welcome(); return; }
  if (now - lastEnd < 7000) return;
  const h = hints.find(x => !seen.has(x.id) && x.since && now - x.since > (x.dwell || 1400) && visible(x.gEl));
  if (h) showHint(h);
}
setInterval(tick, 700);

// Reactions to clicks, plus a follow-up label once an engine is picked.
let followed = false;
document.addEventListener('click', e => {
  if (root.contains(e.target)) return;
  if (e.target.closest('.btn,#codes button,#fam button,[data-help],.q-ask,.vin-request')) pump();
  if (!followed && !off && e.target.closest('#codes button') && $('.engine-links') && !seen.has('after-pick')) {
    followed = true; dismiss();
    setTimeout(() => { if (!active && !panelOpen) showHint({ id: 'after-pick', gEl: $('.engine-links'), title: 'Двигатель выбран', sub: 'Дальше: ремонт, контрактный ДВС или запчасти.' }); }, 700);
  }
}, true);
document.addEventListener('submit', () => { pump(); setTimeout(pump, 350); }, true);
document.addEventListener('focusin', e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !root.contains(e.target)) root.classList.add('pb--typing'); });
document.addEventListener('focusout', () => root.classList.remove('pb--typing'));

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

// ---------- full hide and restore ----------
const restore = document.createElement('button');
restore.type = 'button'; restore.className = 'pb-restore'; restore.hidden = true;
restore.setAttribute('aria-label', 'Показать навигатор по сайту');
restore.innerHTML = glyph('pb-restore-i', true);
document.body.append(restore);
let gone = local.get('pb-gone') === '1';
ctl.skip = () => gone || (mobileMQ.matches && root.classList.contains('pb--scroll'));
function setGone(v) {
  gone = v; local.set('pb-gone', v ? '1' : '0');
  if (v) { closePanel(); dismiss(); }
  root.classList.toggle('pb--gone', v); restore.hidden = !v;
  if (!v) { scheduleDock(100); api?.wake(800); }
}
$('.pb-hide', panel).addEventListener('click', () => setGone(true));
restore.addEventListener('click', () => { setGone(false); botBtn.focus({ preventScroll: true }); });

// ---------- start ----------
measureBar();
if (gone) setGone(true);
setTimeout(() => { root.classList.add('pb-in'); scheduleDock(1000); }, 900);
const start3d = () => init3d(stage).then(a => {
  if (!a) return;
  api = a; stage.prepend(a.canvas); stage.classList.add('is-3d'); scheduleDock(100);
});
if ('requestIdleCallback' in window) requestIdleCallback(start3d, { timeout: 2500 }); else setTimeout(start3d, 1200);