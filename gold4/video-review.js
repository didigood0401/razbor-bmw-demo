'use strict';
(() => {
  const steps=[...document.querySelectorAll('.repair-step')];
  const current=document.querySelector('#process-current');
  const progress=document.querySelector('.process-progress');
  if(steps.length&&!document.querySelector('.repair-steps[data-accordion]')){
    let ticking=false;
    const update=()=>{ticking=false;const midpoint=innerHeight*.55;let active=0;steps.forEach((s,i)=>{if(s.getBoundingClientRect().top<midpoint)active=i;});steps.forEach((s,i)=>s.classList.toggle('active',i===active));current.textContent=String(active+1).padStart(2,'0');progress.style.setProperty('--progress',(active+1)/steps.length);};
    addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(update);}},{passive:true});addEventListener('resize',update);update();
  }
  const review=document.querySelector('[data-review]');
  const quick=document.querySelector('.quick-contact');
  if(review&&quick){const b=document.createElement('button');b.type='button';b.className='review-quick';b.setAttribute('aria-label','Оставить отзыв');b.title='Оставить отзыв';b.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#1c69d4"/><path fill="white" d="m24 10 4 9 10 1-7.5 7 2 10L24 32l-8.5 5 2-10L10 20l10-1Z"/></svg><b>Отзыв</b>';b.onclick=()=>review.click();quick.append(b);}
  const help=quick?.querySelector('[data-help]');if(help){const b=help.querySelector('b');if(b)b.textContent='Вопрос';}
  // Thumb-accessible site navigation, with a close action at the bottom.
  const nav=document.querySelector('#main-nav');
  if(quick&&nav){
    const menu=document.createElement('button');menu.type='button';menu.className='mobile-menu-quick';menu.setAttribute('aria-label','Открыть разделы сайта');menu.setAttribute('aria-haspopup','dialog');menu.setAttribute('aria-controls','mobile-navigation');menu.setAttribute('aria-expanded','false');
    menu.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 9h18M7 16h18M7 23h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><b>Меню</b>';
    quick.insertBefore(menu,quick.children[3]);
    quick.style.setProperty('--quick-count',quick.children.length);
    const dlg=document.createElement('dialog');dlg.id='mobile-navigation';dlg.setAttribute('aria-labelledby','mobile-navigation-title');
    const heading=document.createElement('h2');heading.id='mobile-navigation-title';heading.textContent='Разделы сайта';
    const links=document.createElement('nav');links.setAttribute('aria-label','Разделы сайта');
    for(const a of nav.querySelectorAll('a')){const copy=a.cloneNode(true);copy.removeAttribute('class');copy.removeAttribute('aria-current');copy.onclick=()=>dlg.close();links.append(copy);}
    const all=document.createElement('a');all.href='info.html';all.textContent='Все разделы и информация';all.className='mobile-navigation-all';all.onclick=()=>dlg.close();links.append(all);
    const close=document.createElement('button');close.type='button';close.className='mobile-navigation-close';close.textContent='Закрыть меню';close.onclick=()=>dlg.close();
    dlg.append(heading,links,close);document.body.append(dlg);let trigger;
    const open=()=>{trigger=document.activeElement;dlg.showModal();document.body.classList.add('modal-open');menu.setAttribute('aria-expanded','true');};
    menu.onclick=open;dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
    dlg.addEventListener('close',()=>{document.body.classList.remove('modal-open');menu.setAttribute('aria-expanded','false');trigger?.focus({preventScroll:true});});
    const top=document.querySelector('.menu-toggle');const original=top?.onclick;if(top)top.onclick=e=>{if(matchMedia('(max-width:900px)').matches)open();else original?.(e);};
    addEventListener('resize',()=>{if(innerWidth>900&&dlg.open)dlg.close();});
  }
})();
