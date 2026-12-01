const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PHONE='79167016393',MAXURL='https://max.ru/channel_MRZclub_engine',TGURL='https://t.me/+'+PHONE,AVITO='https://www.avito.ru/user/81631be4df98262c27509e972acbbbc2/profile';
requestAnimationFrame(()=>document.documentElement.classList.add('ready'));

/* плашка «демо» закрывается */
const demo=$('.demo');
if(demo){if(sessionStorage.getItem('demoX'))demo.remove();else{const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','Скрыть плашку');x.onclick=()=>{demo.remove();sessionStorage.setItem('demoX','1')};demo.append(x)}}

/* шапка всегда светлая, прячется при прокрутке вниз; прогресс чтения */
const hd=$('header');hd.classList.add('solid');
const spb=document.createElement('div');spb.className='spb';document.body.prepend(spb);
let lastY=0,tick=false;
function onScroll(){tick=false;const y=scrollY,max=document.documentElement.scrollHeight-innerHeight;
 hd.classList.toggle('hide',y>lastY+4&&y>300&&!hd.classList.contains('menu-open'));
 if(y<lastY-4||y<300)hd.classList.remove('hide');
 hd.classList.toggle('scrolled',y>8);lastY=y;spb.style.transform='scaleX('+(max>0?Math.min(1,y/max):0)+')'}
addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(onScroll)}},{passive:true});onScroll();

/* появление блоков */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;e.target.classList.add('in');io.unobserve(e.target)}),{threshold:.1,rootMargin:'0px 0px -30px 0px'});
$$('.rv,.dr,.s4,.fc').forEach(el=>{const i=[...el.parentElement.children].indexOf(el);el.style.transitionDelay=Math.min(i,5)*70+'ms';io.observe(el)});

/* ---------- помощник: шестерёнки, крупные кнопки, простая форма ---------- */
const ov=$('.ov'),dlg=$('.dlg');
const TOPICS=[
 ['Подобрать мотор','Подберём двигатель по коду, модели или VIN.','index.html#engines','Выбрать двигатель по коду','Подбор двигателя'],
 ['Нужна запчасть','Каталог с Авито: запчасти и услуги вместе, есть поиск.','index.html#offers','Открыть каталог','Запчасть'],
 ['Рассчитать ремонт','Ориентировочная цена и прайс по вашему двигателю.','index.html#process','Цена и этапы ремонта','Ремонт двигателя'],
 ['Продать авто или мотор','Оценка по фото за 15 минут, оплата сразу.','vykup.html','Страница выкупа','Выкуп']
];
const VIA=['Перезвонить','Telegram','WhatsApp','MAX','Авито'];
const HELLO='Привет! Чем помочь? Подберём мотор или запчасти?';
let ctxBase='',topic='',via='Перезвонить',lastFocus=null,rating=0,review=false,typeT=0;
if(dlg){
 dlg.setAttribute('role','dialog');dlg.setAttribute('aria-modal','true');dlg.setAttribute('aria-hidden','true');dlg.setAttribute('aria-labelledby','dt');
 dlg.innerHTML=`<button class="x" aria-label="Закрыть" type="button">×</button>
 <div class="pst"><span class="av" aria-hidden="true"><svg class="gi"><use href="#gp"/></svg></span><div class="say" aria-live="polite"><span class="tx"></span></div></div>
 <h3 id="dt" class="sr">Помощник</h3>
 <div class="ctx"></div>
 <div class="tp">${TOPICS.map((t,i)=>`<button type="button" data-i="${i}">${t[0]}</button>`).join('')}</div>
 <div class="hint" role="status"></div>
 <form class="cb" novalidate>
  <label class="mdl">Двигатель или модель<input name="m" maxlength="80" autocomplete="off" placeholder="Например: N55, X5 F15"></label>
  <label>Ваш вопрос<textarea name="t" maxlength="500" placeholder="Что случилось или что нужно"></textarea></label>
  <label class="rate-l"><span>Ваша оценка</span><div class="rate">${[1,2,3,4,5].map(n=>`<button type="button" data-r="${n}">${n}</button>`).join('')}</div><span class="rnote rate">На сайте публикуем отзывы от 4 звёзд. Остальные читает руководитель и связывается с вами.</span></label>
  <label class="vi">Как ответить<div class="via">${VIA.map((v,i)=>`<button type="button" data-v="${v}"${i?'':' class="on"'}>${v}</button>`).join('')}</div></label>
  <label class="ph">Телефон<input name="p" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 (___) ___-__-__"></label>
  <button class="btn btn-d" type="submit">Отправить</button>
 </form>
 <div class="done" role="status"></div>
 <p class="src">Демо: заявка соберётся в текст со ссылкой на страницу.</p>`;
}
const F=()=>$('form.cb',dlg);
function setVia(v){via=v;$$('.via button',dlg).forEach(b=>b.classList.toggle('on',b.dataset.v===v));const ph=$('.ph',dlg);ph.hidden=v!=='Перезвонить'}
function sayText(text){const box=$('.say',dlg),tx=$('.tx',box),av=$('.av',dlg);clearTimeout(typeT);tx.textContent='';
 if(reduced){tx.textContent=text;return}
 box.classList.add('typing','talking');av.classList.add('talk');let i=0;
 (function step(){tx.textContent=text.slice(0,++i);if(i<text.length)typeT=setTimeout(step,28);else{box.classList.remove('typing');typeT=setTimeout(()=>{box.classList.remove('talking');av.classList.remove('talk')},400)}})()}
function ask(ctx,model){
 if(!dlg)return;lastFocus=document.activeElement;ctxBase=ctx||'';topic='';rating=0;review=/^Оставить отзыв/.test(ctxBase);
 const f=F();f.reset();f.classList.toggle('rev',review);$$('.rate button',dlg).forEach(b=>b.classList.remove('on'));
 $('.ctx',dlg).textContent=review?'':ctxBase;$('.hint',dlg).classList.remove('on');$('.done',dlg).style.display='none';f.style.display='';
 $$('.tp button',dlg).forEach(b=>b.classList.remove('on'));$('.tp',dlg).style.display=review?'none':'';
 setVia('Перезвонить');if(model)f.m.value=model;
 ov.classList.add('on');dlg.classList.add('on');dlg.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';
 setTimeout(()=>$(review?'.rate button':'.tp button',dlg).focus({preventScroll:true}),60);
 sayText(review?'Оцените нашу работу и напишите пару слов.':HELLO)}
function closeDlg(){if(!dlg||!dlg.classList.contains('on'))return;clearTimeout(typeT);ov.classList.remove('on');dlg.classList.remove('on');dlg.setAttribute('aria-hidden','true');document.body.style.overflow='';if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true})}
function draft(){const f=F();return ['Здравствуйте!',review?'Отзыв о работе. Оценка: '+rating+' из 5':(topic||ctxBase),!review&&f.m.value.trim()&&'Двигатель/модель: '+f.m.value.trim(),f.t.value.trim()&&(review?'Отзыв: ':'Вопрос: ')+f.t.value.trim(),!review&&via==='Перезвонить'&&'Перезвоните: '+f.p.value.trim(),'Страница: '+location.href.split('#')[0]].filter(Boolean).join('\n')}
if(dlg){
 ov.onclick=closeDlg;$('.x',dlg).onclick=closeDlg;
 dlg.addEventListener('click',e=>{
  const t=e.target.closest('.tp button');
  if(t){const T=TOPICS[+t.dataset.i];topic=T[4];$$('.tp button',dlg).forEach(b=>b.classList.toggle('on',b===t));const h=$('.hint',dlg);h.innerHTML=`${T[1]}<br><a class="btn btn-d" href="${T[2]}">${T[3]}</a>`;h.classList.remove('on');void h.offsetWidth;h.classList.add('on')}
  const v=e.target.closest('.via button');if(v){setVia(v.dataset.v);if(v.dataset.v==='Авито')window.open(AVITO,'_blank','noopener')}
  const r=e.target.closest('.rate button[data-r]');if(r){rating=+r.dataset.r;$$('.rate button[data-r]',dlg).forEach(b=>b.classList.toggle('on',+b.dataset.r===rating))}
  if(e.target.closest('.hint a'))closeDlg();
  if(e.target.closest('[data-copy]')&&navigator.clipboard)navigator.clipboard.writeText(draft()).then(()=>{e.target.textContent='Скопировано'})});
 dlg.addEventListener('submit',e=>{e.preventDefault();const f=F(),d=$('.done',dlg),p=f.p.value.replace(/\D/g,'');
  if(review){if(!rating){$('.hint',dlg).textContent='Выберите оценку от 1 до 5';$('.hint',dlg).classList.add('on');return}
   d.innerHTML=rating>=4?'<b>Спасибо за отзыв!</b>Он уйдёт на модерацию и появится на сайте.':'<b>Спасибо за обратную связь.</b>Мы передали её руководителю. На сайте такие отзывы не публикуются, мы свяжемся с вами.';
   d.style.display='block';f.style.display='none';document.dispatchEvent(new CustomEvent('bmw:goal',{detail:{goal:'review',rating}}));return}
  if(via==='Перезвонить'&&p.length<10){f.p.setCustomValidity('Введите номер полностью');f.p.reportValidity();f.p.oninput=()=>f.p.setCustomValidity('');return}
  const text=draft(),enc=encodeURIComponent(text);let go='';
  if(via==='WhatsApp')go=`https://wa.me/${PHONE}?text=${enc}`;else if(via==='Telegram')go=TGURL;else if(via==='MAX')go=MAXURL;else if(via==='Авито')go=AVITO;
  d.innerHTML=`<b>${via==='Перезвонить'?'Спасибо! Перезвоним в течение 15 минут в рабочее время.':'Обращение собрано'}</b><pre></pre>`+(go?`<a class="btn btn-d" data-ch="${via}" href="${go}" target="_blank" rel="noopener">Открыть ${via}</a> `:'')+`<button class="btn btn-l" type="button" data-copy>Скопировать текст</button>`;
  $('pre',d).textContent=text;d.style.display='block';f.style.display='none';
  document.dispatchEvent(new CustomEvent('bmw:goal',{detail:{goal:'request_prepared',via}}))});
 document.addEventListener('click',e=>{const a=e.target.closest('[data-ask]');if(a){e.preventDefault();ask(a.dataset.ask,a.dataset.model)}});
 addEventListener('keydown',e=>{if(!dlg.classList.contains('on'))return;
  if(e.key==='Escape')closeDlg();
  if(e.key==='Tab'){const f=$$('button,a[href],input,textarea,select',dlg).filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;const a=f[0],z=f[f.length-1];
   if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}})}

/* подсказка у кнопки помощника: один раз через 5 секунд */
const pis=$('.pis');
if(pis&&dlg&&!sessionStorage.getItem('pbub')){const b=document.createElement('div');b.className='pbub';b.setAttribute('aria-hidden','true');b.innerHTML='<span class="tx"></span>';pis.parentElement.append(b);
 setTimeout(()=>{if(dlg.classList.contains('on'))return;sessionStorage.setItem('pbub','1');b.classList.add('on');const t=b.querySelector('.tx'),txt='Привет! Чем помочь?';let i=0;pis.classList.add('talk');
  (function s(){t.textContent=txt.slice(0,++i);if(i<txt.length)setTimeout(s,40);else{pis.classList.remove('talk');setTimeout(()=>b.classList.remove('on'),4500)}})()},5000)}

/* бургер-меню */
const burger=$('.burger');
function toggleMenu(open){hd.classList.toggle('menu-open',open);hd.classList.remove('hide');burger.setAttribute('aria-expanded',String(open))}
burger.onclick=()=>toggleMenu(burger.getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{if(!hd.contains(e.target)||e.target.closest('a,[data-ask]'))toggleMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&hd.classList.contains('menu-open')){toggleMenu(false);burger.focus()}});
matchMedia('(max-width:1100px)').addEventListener('change',()=>toggleMenu(false));