/* код, полное обозначение, тип (b/d/m), описание, модели, ремонт от, ДВС от (0 - нет в наличии), типичные работы */
const E=[
 ['N13','N13B16','b','1.6 турбо','F20 116i/118i · F30 316i',60000,170000,'Цепь ГРМ, натяжитель, ванос'],
 ['N20','N20B20','b','2.0 турбо','F30 320i/328i · F10 520i/528i · X3 F25',60000,160000,'Цепь ГРМ, ванос, маслосъёмные колпачки'],
 ['N52','N52B30','b','3.0','E90 325i/330i · E60 525i/530i · X3 E83',0,0,'Гидрокомпенсаторы, ванос, масложор'],
 ['N54','N54B30','b','3.0 битурбо','E92 335i · F07 535i · Z4 E89',0,0,'Турбины, ТНВД, форсунки'],
 ['N55','N55B30','b','3.0 турбо','F10 535i · F30 335i · X5 F15 35i',100000,230000,'Ванос, колпачки, течи масла'],
 ['B58','B58B30','b','3.0 турбо','G30 540i · G11 740i · X5 G05',0,0,'Помпа, сепаратор картерных газов'],
 ['N63','N63B44','b','V8 4.4 битурбо','F10 550i · X5 F15 50i · X6 F16',160000,200000,'Гильзовка, колпачки, цепи ГРМ'],
 ['N47','N47D20','d','2.0 дизель','F30 320d · F10 520d · X3 F25 20d',170000,170000,'Цепь ГРМ сзади - со снятием ДВС'],
 ['B47','B47D20','d','2.0 дизель','G20 320d · G30 520d · X3 G01',0,0,'Цепь ГРМ, EGR, сажевый фильтр'],
 ['N57','N57D30','d','3.0 дизель','F10 530d · X5 F15 30d · X6 30d',200000,200000,'Цепь ГРМ, вкладыши, турбины'],
 ['B57','B57D30','d','3.0 дизель','G30 530d · X5 G05 30d · X6 G06',0,0,'Цепь ГРМ, турбины, EGR'],
 ['S55','S55B30','m','3.0 битурбо','M3 F80 · M4 F82',0,0,'Ступица коленвала, вкладыши'],
 ['S58','S58B30','m','3.0 битурбо','M3 G80 · M4 G82 · X3 M',0,0,'Диагностика цилиндров и привода ГРМ'],
 ['S63','S63B44','m','V8 4.4 битурбо','M5 F10/F90 · X5 M · X6 M',180000,300000,'Вкладыши, гильзовка, ГБЦ']
];
const rub=n=>n?'от '+n.toLocaleString('ru-RU')+' ₽':'по запросу';
const LAB={b:'Бензин',d:'Дизель',m:'M'};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const smooth=reduced?'auto':'smooth';
/* кнопка «Купить ДВС» только если двигатель есть; иначе - запрос на подбор */
const card=(e,i)=>`<article class="eng" data-code="${e[0]}" style="--i:${i}"><div class="ty"><span>${LAB[e[2]]}</span>${e[2]==='m'?'<i>M</i>':''}</div><b>${e[0]}</b><div class="full">${e[1]} · ${e[3]}</div><div class="md">${e[4]}</div><div class="pp"><span>Ремонт: <b>${rub(e[5])}</b></span><span>${e[6]?'ДВС: <b>'+rub(e[6])+'</b>':'ДВС: <b>под заказ</b>'}</span></div><div class="ea"><button data-open="${e[0]}" data-tab="repair">Ремонт</button><button${e[6]?'':' class="rq"'} data-open="${e[0]}" data-tab="engines">${e[6]?'Купить ДВС':'Запросить'}</button><button data-open="${e[0]}" data-tab="ads">Объявления</button></div></article>`;
const et=$('#etrack');
function eprog(){const m=et.scrollWidth-et.clientWidth,w=et.scrollWidth?et.clientWidth/et.scrollWidth*100:100;$('#eprog').style.width=Math.min(100,w)+'%';$('#eprog').style.left=(m>0?et.scrollLeft/m*(100-w):0)+'%'}
function dropNF(){const n=$('#nf');if(n)n.parentNode.removeChild(n)}
function engines(t){const L=E.filter(e=>t==='all'||e[2]===t);et.innerHTML=L.map(card).join('');et.scrollLeft=0;eprog()}
function pick(code){const c=String(code||'').trim().toUpperCase();if(!c)return;dropNF();
 const hit=E.filter(e=>e[0].startsWith(c)||e[1].startsWith(c));
 $$('#etabs button').forEach(b=>b.classList.toggle('on',b.dataset.t==='all'));engines('all');
 $('#engines').scrollIntoView({behavior:smooth});
 if(!hit.length){et.insertAdjacentHTML('beforebegin','<p class="eng-empty" id="nf">Кода «'+esc(c)+'» пока нет в списке - <a class="lnk bl" href="#" data-ask="Двигатель '+esc(c)+'">спросите нас</a>, подберём.</p>');return}
 const el=$('.eng[data-code="'+hit[0][0]+'"]',et);el.classList.add('hl');
 setTimeout(()=>et.scrollTo({left:el.offsetLeft-et.offsetLeft-8,behavior:smooth}),reduced?0:450);
 openEngine(hit[0][0],'repair',{scroll:false})}
et.addEventListener('scroll',eprog,{passive:true});addEventListener('resize',eprog);
$('#etabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;dropNF();$$('#etabs button').forEach(x=>x.classList.toggle('on',x===b));engines(b.dataset.t)};
function toCatalog(q){$('#oq').value=q;OA='all';$$('#oacc button').forEach(x=>x.classList.toggle('on',x.dataset.a==='all'));offers();$('#offers').scrollIntoView({behavior:smooth})}
et.onclick=e=>{const b=e.target.closest('[data-open]');if(b){openEngine(b.dataset.open,b.dataset.tab);return}const c=e.target.closest('.eng');if(c)openEngine(c.dataset.code,'repair')};
const epx=()=>(et.firstElementChild?et.firstElementChild.offsetWidth+16:300);
$('#enx').onclick=()=>et.scrollBy({left:epx(),behavior:'smooth'});$('#epv').onclick=()=>et.scrollBy({left:-epx(),behavior:'smooth'});
engines('all');

/* поиск по коду на первом экране */
$('#dl').innerHTML=E.map(e=>`<option value="${e[0]}">${e[1]}</option>`).join('');
$('#chs').innerHTML=['N55','N63','S63','N20','N47','N57'].map(c=>`<button type="button" data-c="${c}">${c}</button>`).join('');
$('#chs').onclick=e=>{const b=e.target.closest('button');if(b){$('#fq').value=b.dataset.c;pick(b.dataset.c)}};
$('#find').onsubmit=e=>{e.preventDefault();pick($('#fq').value)};
$$('footer [data-e]').forEach(a=>a.onclick=ev=>{ev.preventDefault();pick(a.dataset.e)});

/* короткая заявка на первом экране */
$('#rq').onsubmit=e=>{e.preventDefault();const f=e.target,d=f.p.value.replace(/\D/g,'');
 if(d.length<10){f.p.setCustomValidity('Введите номер полностью');f.p.reportValidity();f.p.oninput=()=>f.p.setCustomValidity('');return}
 f.classList.add('sent');document.dispatchEvent(new CustomEvent('bmw:goal',{detail:{goal:'hero_request'}}))};

/* ориентировочная цена и раскрывающийся прайс: клик по ремонту открывает каталог */
$('#pe').innerHTML=E.map(e=>`<option value="${e[0]}">${e[1]} · ${e[3]}</option>`).join('');$('#pe').value='N55';
function price(){const e=E.find(x=>x[0]===$('#pe').value);$('#pp').innerHTML=e[5]?`<em>от</em> ${e[5].toLocaleString('ru-RU')} ₽`:'По смете';$('#pw').textContent='Типичные работы: '+e[7].toLowerCase()+'.';$('#pask').dataset.ask='Расчёт ремонта '+e[1];$('#pask').dataset.model=e[1]}
$('#pe').onchange=price;price();
const P=[['Компьютерная диагностика, эндоскопия, компрессия','от 5 000 ₽',''],['Дефектовка с разборкой: фото и видео износа','от 15 000 ₽',''],...E.filter(e=>e[5]).map(e=>['Ремонт '+e[0]+' · '+e[7],rub(e[5]),e[0]]),['Мехобработка: гильзовка блока, ремонт ГБЦ, постели','по запросу',''],['Обкатка, адаптации, тест-драйв','входит в ремонт','']];
$('#rows').innerHTML=P.map((r,i)=>`<div class="rw${r[2]?' go':''}" style="--i:${i}"${r[2]?` data-q="${r[2]}" role="link" tabindex="0"`:''}><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')+'<div class="tip">Нажмите на ремонт двигателя - откроется объявление в каталоге. Цены ориентировочные.</div>';
$('#rows').onclick=e=>{const r=e.target.closest('[data-q]');if(r)toCatalog(r.dataset.q)};
$('#rows').onkeydown=e=>{if(e.key==='Enter'){const r=e.target.closest('[data-q]');if(r)toCatalog(r.dataset.q)}};

/* каталог Авито: запчасти и услуги вперемешку */
const Z=[['z','Двигатель N55 B30 в сборе','230 000 ₽','F10 · пробег 84 000 км','p2'],['z','ГБЦ N63 в сборе','65 000 ₽','проверена, опрессована','p4'],['z','Двигатель S63 B44','300 000 ₽','M5 F10 · гарантия 60 дней','p7'],['z','Турбина N57 левая','38 000 ₽','X5 F15 30d','p5'],['z','Блок цилиндров N20','45 000 ₽','без задиров','p6']];
const S=[...E.filter(e=>e[5]).map((e,i)=>['s','Ремонт двигателя '+e[0],rub(e[5]),e[7].toLowerCase(),['p3','p1','p4','p8','p2','p6'][i%6]]),['s','Гильзовка блока цилиндров','по запросу','мехобработка на своём оборудовании','p1'],['s','Выкуп неисправного ДВС','оценка за 15 мин','BMW, Haval, Exeed','p8']];
const O=[];for(let i=0;i<Math.max(Z.length,S.length);i++){if(Z[i])O.push(Z[i]);if(S[i])O.push(S[i])}
const ot=$('#otrack');let OA='all';
function offers(){const q=($('#oq').value||'').trim().toLowerCase();const L=O.filter(o=>(OA==='all'||o[0]===OA)&&(!q||(o[1]+' '+o[3]).toLowerCase().includes(q)));
 ot.innerHTML=L.length?L.map(o=>`<div class="of"><div class="im"><img src="../img/${o[4]}.webp" alt="${esc(o[1])}" width="640" height="480" loading="lazy" decoding="async"><span>${o[0]==='s'?'Услуга':'Запчасть'} · Авито</span></div><h3>${esc(o[1])}</h3><div class="pr">${o[2]}</div><div class="sm">${esc(o[3])}</div><div class="ob"><a class="btn btn-d" href="https://www.avito.ru/${o[0]==='s'?'brands/razborbmw.msk':'user/81631be4df98262c27509e972acbbbc2/profile'}" target="_blank" rel="noopener">Открыть на Авито</a><button class="btn btn-l" data-ask="Вопрос по: ${esc(o[1])}" data-model="${esc(o[1])}">Спросить</button></div></div>`).join(''):'<p class="avn">Ничего не найдено - <a href="#" data-ask="Поиск запчасти">спросите нас</a>, подберём.</p>';
 ot.scrollLeft=0;prog()}
function prog(){const m=ot.scrollWidth-ot.clientWidth,w=ot.scrollWidth?ot.clientWidth/ot.scrollWidth*100:100;$('#oprog').style.width=Math.min(100,w)+'%';$('#oprog').style.left=(m>0?ot.scrollLeft/m*(100-w):0)+'%'}
ot.addEventListener('scroll',prog,{passive:true});addEventListener('resize',prog);offers();
$('#oacc').onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#oacc button').forEach(x=>x.classList.toggle('on',x===b));OA=b.dataset.a;offers()};
let qt;$('#oq').oninput=()=>{clearTimeout(qt);qt=setTimeout(offers,120)};
const ost=()=>(ot.firstElementChild?ot.firstElementChild.offsetWidth+16:300);
$('#onx').onclick=()=>ot.scrollBy({left:ost(),behavior:'smooth'});$('#opv').onclick=()=>ot.scrollBy({left:-ost(),behavior:'smooth'});

/* карточка двигателя: три вкладки (Ремонт, Двигатели, Объявления), у каждой свой адрес */
const ed=$('#edetail'),TABS=[['repair','Ремонт'],['engines','Двигатели'],['ads','Объявления']];let edCode='';
const findE=c=>E.find(e=>e[0]===c);
const adsFor=c=>O.filter(o=>(o[1]+' '+o[3]).toUpperCase().includes(c));
function edBody(e,tab){const full=e[1];
 if(tab==='repair')return `<div class="ed-grid"><div><div class="cap">Ориентировочная цена ремонта</div><div class="edp">${e[5]?rub(e[5]):'По смете'}</div><p>Типичные работы: ${esc(e[7].toLowerCase())}.</p><small>Точная сумма - после дефектовки, смета фиксируется до начала работ.</small></div><div><ol class="ed-st"><li>Диагностика</li><li>Дефектовка</li><li>Смета</li><li>Ремонт</li><li>Обкатка и тест</li><li>Гарантия до 180 дней или 10 000 км</li></ol><div class="ed-act"><button class="btn btn-d" data-ask="Ремонт ${full}" data-model="${full}">Оставить заявку на ремонт</button><a class="btn btn-l" href="#process" data-price="${e[0]}">Прайс на работы</a></div></div></div>`;
 if(tab==='engines')return `<div class="ed-grid"><div><div class="cap">Контрактный двигатель</div><div class="edp">${e[6]?rub(e[6]):'Под заказ'}</div><p>${e[6]?`${full} в сборе, проверен на стенде. Точная цена - по VIN.`:`Сейчас ${full} нет в наличии. Подберём контрактный или предложим восстановленный.`}</p></div><div><p class="ed-p">Восстановленные двигатели собираем у себя и проверяем на стенде. Установку выполняем в нашем сервисе или для вашей СТО.</p><div class="ed-act">${e[6]?`<button class="btn btn-d" data-ask="${full}: купить ДВС" data-model="${full}">Купить ДВС</button>`:`<button class="btn btn-d" data-ask="${full}: запрос на подбор ДВС" data-model="${full}">Запросить подбор</button>`}<button class="btn btn-l" data-ask="${full}: восстановленный ДВС" data-model="${full}">Восстановленный ДВС</button></div></div></div>`;
 const L=adsFor(e[0]);
 return L.length?`<div class="ed-ads">${L.map(o=>`<a class="edad" href="https://www.avito.ru/${o[0]==='s'?'brands/razborbmw.msk':'user/81631be4df98262c27509e972acbbbc2/profile'}" target="_blank" rel="noopener"><span class="t">${o[0]==='s'?'Услуга':'Запчасть'} · Авито</span><b>${esc(o[1])}</b><span class="pr">${o[2]}</span><span class="sm">${esc(o[3])}</span></a>`).join('')}</div><div class="ed-act"><button class="btn btn-l" data-cat="${e[0]}">Все объявления в каталоге</button></div>`:`<div class="ed-grid"><div><div class="edp">Пока нет</div><p>Объявлений по ${esc(e[0])} сейчас нет. Подберём запчасть или услугу под заказ.</p></div><div class="ed-act"><button class="btn btn-d" data-ask="${full}: запчасти" data-model="${full}">Запросить запчасть</button></div></div>`}
function setTabs(tab){$$('.ed-t button',ed).forEach(b=>{const on=b.dataset.t===tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)})}
function openEngine(code,tab,o){o=o||{};const e=findE(code);if(!e)return;tab=TABS.some(t=>t[0]===tab)?tab:'repair';
 if(!ed.hidden&&edCode===code){const b=$('.ed-b',ed);b.innerHTML=edBody(e,tab);b.classList.remove('sw');void b.offsetWidth;b.classList.add('sw');setTabs(tab)}
 else{edCode=code;ed.hidden=false;ed.innerHTML=`<div class="ed-h"><div><b>${e[0]}</b><span>${e[1]} · ${e[3]} · ${esc(e[4])}</span></div><button class="ed-x" type="button" aria-label="Закрыть">×</button></div><div class="tabs ed-t" role="tablist" aria-label="Разделы двигателя">${TABS.map(t=>`<button type="button" role="tab" data-t="${t[0]}">${t[1]}${t[0]==='ads'?' <small>'+adsFor(code).length+'</small>':''}</button>`).join('')}</div><div class="ed-b sw" role="tabpanel">${edBody(e,tab)}</div>`;setTabs(tab)}
 ed.dataset.tab=tab;$$('.eng',et).forEach(c=>c.classList.toggle('hl',c.dataset.code===code));
 const h='#engine/'+code+'/'+tab;if(o.push!==false&&location.hash!==h)history.pushState(null,'',h);
 if(o.scroll!==false)$('#engines').scrollIntoView({behavior:smooth});
 $('#pe').value=code;price()}
function closeEngine(push){ed.hidden=true;ed.innerHTML='';$$('.eng',et).forEach(c=>c.classList.remove('hl'));if(push)history.pushState(null,'','#engines')}
function fromHash(first){const m=/^#engine\/([A-Za-z0-9]+)\/(repair|engines|ads)$/.exec(location.hash);
 if(m&&findE(m[1].toUpperCase())){openEngine(m[1].toUpperCase(),m[2],{push:false,scroll:first});if(first)setTimeout(()=>{ed.scrollIntoView({block:'center'})},60)}else if(!ed.hidden)closeEngine(false)}
ed.addEventListener('click',e=>{
 const t=e.target.closest('.ed-t button');if(t){openEngine(edCode,t.dataset.t,{scroll:false});return}
 if(e.target.closest('.ed-x')){closeEngine(true);return}
 const c=e.target.closest('[data-cat]');if(c){toCatalog(c.dataset.cat);return}
 const p=e.target.closest('[data-price]');if(p){$('#pe').value=p.dataset.price;price()}});
ed.addEventListener('keydown',e=>{const t=e.target.closest('.ed-t button');if(!t)return;const i=TABS.findIndex(x=>x[0]===t.dataset.t);
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const n=TABS[(i+(e.key==='ArrowRight'?1:2))%3][0];openEngine(edCode,n,{scroll:false});$('.ed-t [data-t='+n+']',ed).focus()}});
addEventListener('popstate',()=>fromHash(false));
fromHash(true);

/* этапы ремонта: единое плавное движение вперёд и назад */
const st=$$('.stp'),sw=$('#steps'),LAST=st.length-1;
const tr=document.createElement('i');tr.className='tr';sw.append(tr);
sw.insertAdjacentHTML('afterend','<div class="arr stc"><button type="button" id="spv" aria-label="Предыдущий этап"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" id="snx" aria-label="Следующий этап"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 6l6 6-6 6"/></svg></button></div>');
let pos=0,dir=1,leg=null,holdUntil=0,seen=false,hold=false,lastNow=0,userUntil=0,centers=[];
const ease=t=>-(Math.cos(Math.PI*t)-1)/2;
function measure(){centers=st.map(s=>{const n=$('.nm',s);return s.offsetLeft+n.offsetLeft+n.offsetWidth/2})}
function render(){const i=Math.min(LAST,Math.floor(pos)),f=pos-i,x=centers[i]+(centers[Math.min(LAST,i+1)]-centers[i])*f;
 tr.style.transform='translateX('+(x-6)+'px)';sw.style.setProperty('--p',(pos/LAST).toFixed(4));
 st.forEach((s,k)=>{s.style.setProperty('--a',Math.max(0,1-Math.abs(pos-k)).toFixed(3));s.classList.toggle('passed',k<pos-.02)});
 if(sw.scrollWidth>sw.clientWidth+2&&performance.now()>userUntil){sw.scrollLeft+=(x-sw.clientWidth/2-sw.scrollLeft)*.1}}
function startLeg(to,dur,pause){leg={from:pos,to,t0:performance.now(),dur:Math.max(dur,1),pause}}
function go(k){k=Math.max(0,Math.min(LAST,k));dir=k>=pos?1:-1;startLeg(k,Math.max(500,Math.abs(k-pos)*520),4500)}
function frame(now){requestAnimationFrame(frame);const dt=now-lastNow;lastNow=now;if(!seen||reduced)return;
 if(hold){if(leg)leg.t0+=dt;holdUntil+=dt;return}
 if(leg){const t=Math.min(1,(now-leg.t0)/leg.dur);pos=leg.from+(leg.to-leg.from)*ease(t);render();if(t>=1){holdUntil=now+leg.pause;leg=null}}
 else if(now>=holdUntil){let to=dir>0?LAST:0;if(Math.abs(pos-to)<.01){dir=-dir;to=dir>0?LAST:0}startLeg(to,Math.abs(to-pos)*1050,1300)}}
const watcher=new IntersectionObserver(l=>{seen=l.some(x=>x.isIntersecting);if(seen)holdUntil=0},{threshold:.3});watcher.observe(sw);
new ResizeObserver(()=>{measure();render()}).observe(sw);
sw.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hold=true});sw.addEventListener('pointerleave',()=>{hold=false});
sw.addEventListener('focusin',()=>{hold=true});sw.addEventListener('focusout',()=>{hold=false});
['touchstart','wheel','pointerdown'].forEach(n=>sw.addEventListener(n,()=>{userUntil=performance.now()+3500},{passive:true}));
st.forEach((s,k)=>{s.tabIndex=0;s.setAttribute('role','button');s.setAttribute('aria-label','Этап '+(k+1)+': '+$('h3',s).textContent);s.onclick=()=>go(k);s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go(k)}if(e.key==='ArrowRight')go(base()+1);if(e.key==='ArrowLeft')go(base()-1)}});
const base=()=>leg?leg.to:Math.round(pos);$('#snx').onclick=()=>go(base()+1);$('#spv').onclick=()=>go(base()-1);
measure();if(reduced){pos=LAST;render()}else{render();requestAnimationFrame(frame)}
/* первый экран: параллакс двигателя и надписи, точки-подсказки на деталях */
const eb=$('.hz-eng'),hr=$('.hz'),hw=$('.hz-word');
if(eb&&hr&&!reduced&&matchMedia('(pointer:fine)').matches){let tx=0,ty=0,cx=0,cy=0,sy=0;
 hr.addEventListener('pointermove',e=>{const r=hr.getBoundingClientRect();tx=((e.clientX-r.left)/r.width-.5)*-30;ty=((e.clientY-r.top)/r.height-.5)*-20});
 hr.addEventListener('pointerleave',()=>{tx=0;ty=0});
 addEventListener('scroll',()=>{sy=Math.min(scrollY,700)*.06},{passive:true});
 (function loop(){cx+=(tx-cx)*.07;cy+=(ty+sy-cy)*.07;eb.style.setProperty('--mx',cx.toFixed(2)+'px');eb.style.setProperty('--my',cy.toFixed(2)+'px');if(hw)hw.style.setProperty('--wx',(-cx*1.6).toFixed(2)+'px');requestAnimationFrame(loop)})()}
$$('.hsp').forEach(b=>b.addEventListener('click',()=>toCatalog(b.dataset.cat)));

/* световой блик под курсором на карточках */
document.addEventListener('pointermove',e=>{const c=e.target.closest&&e.target.closest('.eng,.fc,.sc,.of,.wk');if(!c)return;const r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px')},{passive:true});