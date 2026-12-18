'use strict';
const currentPage = document.body.dataset.page;
const params = new URLSearchParams(location.search);
const requestedEngine = (params.get('engine') || '').toUpperCase().replace(/^S63B44$/, 'S63');
const engine = Object.hasOwn(E, requestedEngine) ? requestedEngine : '';
const routes = {
  maintenance: ['Плановое ТО BMW', 'maintenance.html', 'Укажите пробег и какие работы планируете: цепи ГРМ, VANOS, МСК или замена масла.'],
  repair: ['Ремонт двигателя', 'repair.html', 'Как проявляется неисправность? Например, стук на холодную или расход масла.'],
  chains: ['Замена цепей ГРМ', 'chains.html', 'Укажите пробег и когда слышен шум.'],
  contract: ['Подбор двигателя', 'contract.html', 'Какой мотор ищете и нужна ли установка?'],
  rebuilt: ['Восстановленный ДВС', 'rebuilt.html', 'Какой мотор нужен и планируется ли обмен старого ДВС?'],
  parts: ['Поиск запчасти', 'parts.html', 'Какая деталь нужна? Если знаете, добавьте маркировку.'],
  buyout: ['Оценка на выкуп', 'buyout.html', 'Что продаёте, в каком состоянии и в каком городе?'],
  partner: ['Заявка от СТО', 'partner.html', 'Снятый ДВС или автомобиль? Что уже проверено?'],
  machining: ['Мехобработка', 'machining.html', 'Какую деталь нужно обработать?'],
  install: ['Установка ДВС', 'install.html', 'Двигатель уже куплен? Уточните модель автомобиля.'],
  gearbox: ['Ремонт и подбор АКПП', 'gearbox.html', 'Укажите маркировку коробки или модель и год автомобиля.'],
  chinese: ['Китайский двигатель', 'chinese.html', 'Марка, модель, год и задача: ремонт, покупка или выкуп.']
};
const assistant = $('#assistant');
const conversation = $('#conversation');
const title = $('#assistant-title');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
function dismissWelcome() {}
let intent = 'repair', topic = '', draft = '', preferred = '', details = '', model = '', sourceFocus;
let itemUrl = '';
function make(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}
function button(text, action, style = 'secondary') {
  const b = make('button', text, style); b.type = 'button'; b.onclick = action; return b;
}
function link(text, href, className) {
  const a = make('a', text, className); a.href = href; return a;
}
function display(heading) {
  title.textContent = heading; conversation.replaceChildren(); title.focus({preventScroll:true});
}
function track(goal, info = {}) {
  const data = {page:currentPage, ...info};
  document.dispatchEvent(new CustomEvent('bmw:goal', {detail:{goal,...data}}));
  const id = document.documentElement.dataset.metrikaId;
  if (id && typeof window.ym === 'function') window.ym(Number(id), 'reachGoal', goal, data);
}
function openAssistant() {
  if (assistant.open) return;
  sourceFocus = document.activeElement;
  
  if (sourceFocus?.closest('.master-contact')) sourceFocus = $('.master-contact summary');
  dismissWelcome();
  assistant.showModal(); document.body.classList.add('modal-open');
  track('assistant_open');
}
assistant.addEventListener('close',()=>{document.body.classList.remove('modal-open');sourceFocus?.focus({preventScroll:true});});
$('.close-dialog').onclick=()=>assistant.close();
assistant.addEventListener('click',e=>{if(e.target===assistant)assistant.close();});
function reset() {
  intent=routes[currentPage]?currentPage:'repair';
  topic=''; preferred=''; details=''; draft=''; itemUrl='';
  model=engineLabel(engine || $('#ecode')?.textContent.trim() || $('#codes')?.dataset.selected || '');
}
function start() {
  display('Что вас интересует?');
  const choices=make('div','','choices');
  for(const [label,key] of [['Ремонт','repair'],['Выкуп запчастей, выкуп машин','buyout'],['Мехобработка','machining']]) choices.append(button(label,()=>selectIntent(key)));
  conversation.append(choices);
}
function choosePart() {
  display('Что ищем?');
  conversation.append(button('Запчасть двигателя',()=>selectIntent('parts')),button('Коробку передач',()=>selectIntent('gearbox')),button('Назад',start));
}
function compare() {
  display('Для чего нужен мотор?');
  conversation.append(make('p','Учитываем состояние вашего двигателя, сроки и планы на автомобиль.'));
  const choices = make('div','','choices');
  for(const [label,key,note] of [
    ['Оставляю машину себе','repair','Начнём с дефектовки и сметы. Так можно сравнить стоимость ремонта именно вашего двигателя с заменой.'],
    ['Хочу быстрее вернуть авто в строй','contract','Проверим наличие совместимого контрактного мотора, его состояние и время на установку.'],
    ['Нужен восстановленный с перечнем работ','rebuilt','Уточним, какие операции выполнили при сборке, чем это подтверждено и какая гарантия действует.'],
    ['Готовлю машину к продаже','contract','Сравним доступный двигатель с ремонтом по смете, с учётом сроков и задач автомобиля.']
  ]) choices.append(button(label,()=>{intent=key;topic=label;display(routes[key][0]);conversation.append(make('p',note),link('Открыть направление',routes[key][1]),button('Обсудить с мастером',questions,'btn'),button('К целям',compare));}));
  conversation.append(choices,button('Назад',start));
}
function selectIntent(key) {intent=key;topic=routes[key][0];questions();}
function field(labelText, name, value, hint, multiline = false) {
  const label = make('label',labelText);
  const input = make(multiline?'textarea':'input');input.name=name;input.value=value;input.maxLength=multiline?500:90;input.placeholder=hint;
  label.append(input);return label;
}
const AVITO_SVG='<svg class="msg-ico msg-avito" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="4.6" fill="#04e061"/><circle cx="16" cy="8" r="4.6" fill="#0af"/><circle cx="8" cy="16" r="4.6" fill="#ff4053"/><circle cx="16" cy="16" r="4.6" fill="#965eeb"/></svg>';
function consentField() {
  const label=make('label','','consent');const box=make('input');box.type='checkbox';box.name='consent';box.required=true;
  const text=make('span');text.innerHTML='Согласен на <a href="privacy.html" target="_blank" rel="noopener">обработку персональных данных</a>';
  label.append(box,text);return label;
}
function messengerRow() {
  const wrap=make('div','','msg-send');wrap.append(make('span','Отправить через:','msg-send-title'));
  const row=make('div','','msg-icons');
  for(const ch of ['Telegram','WhatsApp','MAX','Авито']){
    const b=make('button','','msg-btn');b.type='button';b.dataset.ch=ch;b.title=ch;b.setAttribute('aria-label','Отправить в '+ch);
    if(ch==='Авито')b.insertAdjacentHTML('afterbegin',AVITO_SVG);
    b.append(make('span',ch,'msg-name'));row.append(b);
  }
  wrap.append(row);return wrap;
}
function sendMessage(ch, text, status) {
  const phone='79167016393',enc=encodeURIComponent(text);
  const urls={Telegram:'https://t.me/+'+phone+'?text='+enc,WhatsApp:'https://wa.me/'+phone+'?text='+enc,MAX:'https://web.max.ru/','Авито':'https://www.avito.ru/user/81631be4df98262c27509e972acbbbc2/profile'};
  window.open(urls[ch],'_blank','noopener');
  if(ch==='MAX'||ch==='Авито'){
    copyText(text,status).then(()=>{if(status.textContent==='Текст скопирован.')status.textContent=ch==='MAX'?'Текст скопирован. В MAX найдите сервис по номеру +7 916 701-63-93 и вставьте сообщение.':'Текст скопирован. Вставьте его в чат профиля Авито.';});
  } else status.textContent='Открываем '+ch+'. Сообщение подготовлено – останется нажать «Отправить».';
}
function wireMessengers(form, collect, status) {
  form.addEventListener('submit',e=>e.preventDefault());
  form.addEventListener('click',e=>{
    const b=e.target.closest('[data-ch]');if(!b)return;
    if(!form.reportValidity())return;
    makeDraft(collect());track('messenger_click',{channel:b.dataset.ch,direction:intent});
    sendMessage(b.dataset.ch,draft,status);
  });
}
function questions() {
  display(topic || routes[intent][0]);
  const form=make('form','','ask-form');
  const modelLabel=field('Марка, модель или кузов (по желанию)','model',model,'Например, BMW X5 F15, N57');
  const vinLabel=field('Последние 7 знаков VIN (по желанию)','vin','','Например, A123456');
  vinLabel.lastChild.maxLength=7;vinLabel.lastChild.minLength=7;vinLabel.lastChild.pattern='[A-HJ-NPR-Za-hj-npr-z0-9]{7}';vinLabel.lastChild.autocapitalize='characters';
  const buyoutHints={
    'Автомобиль BMW':'Год, пробег, состояние кузова и двигателя, город осмотра.',
    'Неисправный ДВС':'Код мотора, причина снятия, повреждения и комплектность.',
    'Запчасти':'Название, маркировка, количество, состояние и город.',
    'Остатки разборки':'Какие агрегаты остались, примерное количество и где их можно осмотреть.'
  };
  const item=topic.split(' – ')[1];
  const hint=topic.includes('гарантии')?'По какому мотору, детали или виду ремонта уточнить срок и условия?':buyoutHints[item]||routes[intent][2];
  const detailLabel=field('Что нужно мастеру знать?','details',details,hint,true);
  detailLabel.lastChild.required=true;
  const status=make('p','','msg-status');status.setAttribute('role','status');
  form.append(modelLabel,vinLabel,detailLabel,consentField(),messengerRow(),status);
  conversation.append(form,button('К выбору задачи',start));
  if(preferred)form.querySelector('[data-ch="'+preferred+'"]')?.classList.add('preferred-channel');
  wireMessengers(form,()=>{
    model=form.elements.model.value.trim();details=form.elements.details.value.trim();
    const vin=form.elements.vin.value.trim().toUpperCase();
    return [topic||routes[intent][0],model,vin?'VIN: '+vin:'',details];
  },status);
}
function sourceUrl() {return location.protocol==='file:'?'https://didigood0401.github.io/razbor-bmw-demo/gold4/'+(location.pathname.split('/').pop()||'index.html')+location.search:location.origin+location.pathname+location.search;}
function makeDraft(lines) {
  draft=['Здравствуйте!',...lines.filter(Boolean),'Страница: '+(itemUrl || sourceUrl())].join('\n');
  track('request_prepared',{direction:intent});
}
async function copyText(text, status) {
  try {await navigator.clipboard.writeText(text);status.textContent='Текст скопирован.';}
  catch {
    let area=status.parentElement.querySelector('.copy-fallback');
    if(!area){area=make('textarea','','copy-fallback');area.readOnly=true;area.setAttribute('aria-label','Сообщение для копирования');status.after(area);}
    area.value=text;area.focus();area.select();
    status.textContent='Скопируйте подготовленное сообщение и вставьте его в выбранный чат.';
  }
}
function result() {
  display('Ваш вопрос готов');
  const intro=make('p',preferred==='Звонок'?'Передайте запрос в удобном чате, чтобы мастер получил номер и мог перезвонить.':'Проверьте текст и выберите, как передать его мастеру.');
  const label=field('Черновик сообщения','message',draft,'',true);const area=label.lastChild;area.maxLength=1800;area.rows=5;
  const status=make('p');status.setAttribute('role','status');
  const channels=make('div','','channel-actions');
  const tag=(a,ch)=>a.addEventListener('click',()=>track('messenger_click',{channel:ch,direction:intent}));
  const wa=link('WhatsApp','https://wa.me/79167016393?text='+encodeURIComponent(area.value));tag(wa,'WhatsApp');
  const tg=link('Telegram','https://t.me/+79167016393?text='+encodeURIComponent(area.value));tag(tg,'Telegram');
  for (const a of [wa,tg]){a.target='_blank';a.rel='noopener';}
  area.oninput=()=>{draft=area.value;wa.href='https://wa.me/79167016393?text='+encodeURIComponent(draft);tg.href='https://t.me/+79167016393?text='+encodeURIComponent(draft);};
  const max=button('MAX',async()=>{
    await copyText(area.value,status);
    status.append(' В MAX найдите сервис по номеру +7 916 701-63-93 и вставьте сообщение. ');
    const open=link('Открыть MAX','https://web.max.ru/');
    open.target='_blank';open.rel='noopener';
    open.onclick=()=>track('messenger_click',{channel:'MAX',direction:intent});
    status.append(open);
  });
  const avitoBtn=button('Авито',async()=>{
    await copyText(area.value,status);
    status.append(' Вставьте сообщение в чат профиля Авито. ');
    const open=link('Открыть профиль Авито','https://www.avito.ru/user/81631be4df98262c27509e972acbbbc2/profile');
    open.target='_blank';open.rel='noopener';
    open.onclick=()=>track('messenger_click',{channel:'Авито',direction:intent});
    status.append(open);
  });
  const options = {Telegram:tg, WhatsApp:wa, MAX:max, Авито:avitoBtn};
  const first = options[preferred];
  if (first) {first.classList.add('preferred-channel'); channels.append(first);}
  for (const option of Object.values(options)) if (option!==first) channels.append(option);
  channels.append(button('Скопировать',()=>copyText(area.value,status)));
  if(preferred==='MAX')status.textContent='Для MAX скопируйте текст и откройте чат сервиса по номеру +7 916 701-63-93.';
  const modelCode = model.trim().toUpperCase().replace(/^S63B44$/, 'S63');
  const serviceUrl = routes[intent][1]+(Object.hasOwn(E,modelCode)?'?engine='+modelCode:'');
  conversation.append(intro,label,channels,status,link('Перейти в раздел «'+routes[intent][0]+'»',serviceUrl),button('Начать заново',()=>{reset();start();}));
}
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-help],[data-intent],[data-topic],[data-channel],a[href^="tel:"]');if(!a)return;
  if(a.matches('a[href^="tel:"]')){track('phone_click');return;}
  a.focus({preventScroll:true});reset();openAssistant();
  if(a.dataset.channel){preferred=a.dataset.channel;topic=routes[intent][0];questions();}
  else if(a.dataset.topic){topic=a.dataset.topic;intent=a.dataset.direction||'buyout';questions();}
  else if(a.dataset.intent)selectIntent(a.dataset.intent);else start();
});
const requestForm = $('.request-form');
if(requestForm)wireMessengers(requestForm,()=>{
  reset();preferred='';
  const value=requestForm.elements.engine.value.trim();
  const task=requestForm.elements.task.value.trim();
  const subject=currentPage==='home'?'Обращение в моторный цех':$('h1').textContent.trim();
  return [subject,currentPage==='vin'&&value?'VIN: '+value.toUpperCase():value,task];
},requestForm.querySelector('.msg-status'));
$('.menu-toggle').onclick=e=>{const o=$('.mast').classList.toggle('is-open');e.currentTarget.setAttribute('aria-expanded',String(o));};
$('.mast nav').onclick=()=>{$('.mast').classList.remove('is-open');$('.menu-toggle').setAttribute('aria-expanded','false');};
if(engine && $('#chosen')) {
  $('#chosen').textContent=' '+engineLabel(engine);$('.request-form [name=engine]').value=engineLabel(engine);
  const amount=currentPage==='repair'?E[engine].rep:currentPage==='contract'?E[engine].buy:'';
  if(amount)$('#rate').textContent=engine+' · '+amount;
  for(const a of $$('.related a'))a.href=a.getAttribute('href')+'?engine='+engine;
}
if(currentPage!=='home') track('service_view',{direction:currentPage});
for(const b of $$('[data-step]')) b.onclick=()=>{$$('[data-step]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('#step-note').textContent=b.dataset.step;};
if($('#products')){
const initialItem = params.get('item');
let group = 'all';
A.all=[...A.parts.slice(0,6),...A.serv.slice(0,6),...A.parts.slice(6),...A.serv.slice(6)];
const pageSize = 12;
let visibleProducts = initialItem ? Infinity : pageSize;
const filter=$('#filter-engine');
for(const code of [...new Set([...A.parts,...A.serv].map(x=>x[2]))].sort())filter.append(new Option(engineLabel(code),code));
if(engine && currentPage==='parts'){
  if(!Array.from(filter.options).some(option=>option.value===engine))filter.append(new Option(engine,engine));
  filter.value=engine;
}
function renderProducts() {
  const target=$('#products');target.replaceChildren();
  const search=$('#filter-text').value.trim().toLowerCase();
  const rows=A[group].filter(([n,p,code])=>(!filter.value||code===filter.value)&&(!search||(n+' '+engineLabel(code)).toLowerCase().includes(search)));
  const shown = rows.slice(0,visibleProducts);
  $('#catalog-count').textContent=rows.length?'Показано '+shown.length+' из '+rows.length:'Ничего не найдено';
  const toggle=$('.catalog-more');
  toggle.hidden=rows.length<=pageSize;
  toggle.textContent=visibleProducts>pageSize?'Свернуть':'Развернуть';
  toggle.setAttribute('aria-expanded',String(visibleProducts>pageSize));
  toggle.setAttribute('aria-controls','products');
  // Keep the two Avito accounts visually distinct, including in 'all' mode.
  const groupedShown=group==='all'?[...shown.filter(x=>x[5]==='parts'),...shown.filter(x=>x[5]!=='parts')]:shown;
  let lastGroup='',row=null;
  for(const [name,price,code,image,id,route] of groupedShown){
    const itemGroup=route==='parts'?'parts':'serv';
    if(itemGroup!==lastGroup){
      lastGroup=itemGroup;
      const heading=make('div','','catalog-group-heading');
      const label=itemGroup==='parts'?'Запчасти':'Услуги';
      const account=link('Все объявления на Авито ↗',itemGroup==='parts'?'https://www.avito.ru/user/81631be4df98262c27509e972acbbbc2/profile':'https://www.avito.ru/brands/razborbmw.msk');
      account.target='_blank';account.rel='noopener';account.setAttribute('aria-label',label+': все объявления на Авито');
      heading.append(make('h3',label),account);target.append(heading);row=make('div','','product-row');row.tabIndex=0;row.setAttribute('role','region');row.setAttribute('aria-label',label+': лента объявлений, листайте вправо');target.append(row);
    }
    const card=make('article','','product');const img=make('img');img.src=({'diesel-timing':'r1.webp','n63-liners':'r2.webp','n55-head-repair':'r3.webp','engine-install':'r4.webp'})[id]||'img/'+image+'.webp';img.alt='';img.loading='lazy';
    card.id='offer-'+id;
    const inner=make('div');const ask=button('Задать вопрос',()=>{
      reset();openAssistant();intent=route;topic=name;model=engineLabel(code);
      const url=new URL(sourceUrl());url.search='';url.searchParams.set('item',id);url.hash=card.id;
      itemUrl=url.href;questions();
    },'');
    const avito=link('Перейти в магазин',route==='parts'?'https://www.avito.ru/user/81631be4df98262c27509e972acbbbc2/profile':'https://www.avito.ru/brands/razborbmw.msk');avito.target='_blank';avito.rel='noopener';
    avito.onclick=()=>track('avito_click',{item:id});
    inner.append(make('small',(route==='parts'?'Разбор BMW · запчасти':'RazborBMW.msk · услуги')+' · '+engineLabel(code)),make('h3',name),make('b',price),ask);inner.append(avito);card.append(img,inner);(row||target).append(card);
  }
  if(!rows.length)target.append(make('p','Сообщите мастеру код двигателя и задачу – он уточнит варианты.','empty'),button('Уточнить у мастера',()=>{reset();openAssistant();intent=group==='parts'?'parts':'repair';topic=search?'Поиск: '+search:routes[intent][0];model=engineLabel(filter.value);questions();}));
}
function filterProducts() {visibleProducts=pageSize;renderProducts();}
for(const b of $$('[data-group]')) {
  b.setAttribute('aria-pressed',String(b.dataset.group===group));
  b.onclick=()=>{group=b.dataset.group;$$('[data-group]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));filterProducts();};
}
for(const a of $$('[data-catalog-group]')) a.addEventListener('click',()=>{
  group=a.dataset.catalogGroup;
  $$('[data-group]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.group===group)));
  filter.value='';$('#filter-text').value='';filterProducts();
});
$('.catalog-more').onclick=()=>{const collapse=visibleProducts>pageSize;visibleProducts=collapse?pageSize:Infinity;renderProducts();if(collapse)$('#catalog').scrollIntoView({block:'start',behavior:motionPreference.matches?'instant':'smooth'});};
filter.onchange=filterProducts;$('#filter-text').oninput=filterProducts;renderProducts();
if(initialItem && location.hash === '#offer-'+initialItem) document.getElementById('offer-'+initialItem)?.scrollIntoView();
}
if($('#review-body')&&$('[data-review]')){
  const out=$('#review-body');
  const dlg=make('dialog','','pop-dialog');dlg.id='review-dialog';dlg.setAttribute('aria-labelledby','review-title');
  const today=new Date().toISOString().slice(0,10);
  dlg.innerHTML='<div class="dialog-body"><button class="close-dialog" type="button" aria-label="Закрыть">×</button><div class="pop-content"><span class="overline">Отзыв</span><h2 id="review-title">Оставить отзыв</h2>'
  +'<form class="review-form"><label>Ваше имя<input name="name" maxlength="60" required placeholder="Имя" autocomplete="name"></label>'
  +'<fieldset class="rate"><legend>Ваша оценка</legend><div class="stars">'+[5,4,3,2,1].map(n=>'<input type="radio" name="rating" id="rs'+n+'" value="'+n+'" required><label for="rs'+n+'" title="'+n+' из 5" aria-label="'+n+' из 5">★</label>').join('')+'</div></fieldset>'
  +'<label>Какая работа выполнялась и что вам понравилось?<textarea name="text" maxlength="500" rows="4" required placeholder="Напишите, что вам понравилось в работе, сроках или общении"></textarea></label>'
  +'<label>Когда примерно выполнялась работа?<input type="date" name="date" max="'+today+'" required></label>'
  +'<label class="file-pick">Прикрепить фотографию<input type="file" name="photo" accept="image/*"></label><img class="photo-preview" alt="Выбранное фото" hidden>'
  +'<label class="consent"><input type="checkbox" name="consent" required><span>Согласен на <a href="privacy.html" target="_blank" rel="noopener">обработку персональных данных</a></span></label>'
  +'<p class="demo-review-note">В демо доступен предпросмотр отзыва. Отправка на модерацию подключается на рабочем сайте.</p><button class="btn" type="submit">Предпросмотр отзыва</button></form></div></div>';
  document.body.append(dlg);
  const f=$('form',dlg),prev=$('.photo-preview',dlg);let photoUrl='';
  f.elements.photo.onchange=()=>{const file=f.elements.photo.files[0];if(photoUrl)URL.revokeObjectURL(photoUrl);if(file&&file.type.startsWith('image/')){photoUrl=URL.createObjectURL(file);prev.src=photoUrl;prev.hidden=false;}else{photoUrl='';prev.hidden=true;}};
  $('.close-dialog',dlg).onclick=()=>dlg.close();
  dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
  let reviewFocus;
  dlg.addEventListener('close',()=>{document.body.classList.remove('modal-open');reviewFocus?.focus({preventScroll:true});});
  $('[data-review]').onclick=()=>{reviewFocus=document.activeElement;dlg.showModal();document.body.classList.add('modal-open');};
  f.onsubmit=e=>{e.preventDefault();
    const rating=Number(f.elements.rating.value);
    const nodes=[make('b',f.elements.name.value.trim()),make('span','★'.repeat(rating)+'☆'.repeat(5-rating),'rv-stars')];
    nodes[1].setAttribute('aria-label','Оценка: '+rating+' из 5');
    if(f.elements.date.value)nodes.push(make('small','Работа выполнена: '+new Date(f.elements.date.value+'T00:00:00').toLocaleDateString('ru-RU')));
    nodes.push(make('p',f.elements.text.value.trim()));
    if(photoUrl){const img=make('img','','review-photo');img.src=photoUrl;img.alt='Фото к отзыву';nodes.push(img);}
    nodes.push(make('small','Предпросмотр: отзыв не отправлен. Публикация на рабочем сайте – после модерации.'));
    out.replaceChildren(...nodes);dlg.close();out.scrollIntoView({block:'nearest',behavior:'smooth'});
    f.reset();prev.hidden=true;photoUrl='';
  };
}
const maxContact = $('[data-max-contact]');
maxContact.onclick = () => {
  reset(); preferred='MAX'; openAssistant(); questions();
};
for(const a of $$('a[href^="https://t.me/+"],a[href^="https://wa.me/"]')){
  a.addEventListener('click',()=>track('messenger_click',{channel:a.hostname==='wa.me'?'WhatsApp':'Telegram'}));
  a.href += (a.search?'&':'?')+'text='+encodeURIComponent('Здравствуйте! У меня вопрос по странице '+sourceUrl());
}
const prices = $('#engine-prices');
if(prices){
  const key=currentPage==='repair'?'rep':currentPage==='contract'?'buy':'';
  const codes=engine?[engine]:Object.keys(E);
  for(const k of codes){
    const row=make('div');row.append(make('b',engineLabel(k)),make('span',E[k][key]||'По запросу'));
    prices.append(row);
  }
}

