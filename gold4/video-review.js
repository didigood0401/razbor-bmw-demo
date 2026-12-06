'use strict';
(() => {
  const steps=[...document.querySelectorAll('.repair-step')];
  const current=document.querySelector('#process-current');
  const progress=document.querySelector('.process-progress');
  if(steps.length){
    let ticking=false;
    const update=()=>{ticking=false;const midpoint=innerHeight*.55;let active=0;steps.forEach((s,i)=>{if(s.getBoundingClientRect().top<midpoint)active=i;});steps.forEach((s,i)=>s.classList.toggle('active',i===active));current.textContent=String(active+1).padStart(2,'0');progress.style.setProperty('--progress',(active+1)/steps.length);};
    addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(update);}},{passive:true});addEventListener('resize',update);update();
  }
  const review=document.querySelector('[data-review]');
  const quick=document.querySelector('.quick-contact');
  if(review&&quick){const b=document.createElement('button');b.type='button';b.className='review-quick';b.setAttribute('aria-label','Оставить отзыв');b.title='Оставить отзыв';b.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#1c69d4"/><path fill="white" d="m24 10 4 9 10 1-7.5 7 2 10L24 32l-8.5 5 2-10L10 20l10-1Z"/></svg><b>Отзыв</b>';b.onclick=()=>review.click();quick.append(b);}
  const help=quick?.querySelector('[data-help]');if(help){const b=help.querySelector('b');if(b)b.textContent='Вопрос';}
  // Internal archive first; external publication remains an explicit source link.
  const list=document.querySelector('#news-list');
  if(list){const sync=()=>[...list.querySelectorAll('.news-card')].forEach((a,i)=>{a.href='news.html#news-'+(i+1);a.removeAttribute('target');});new MutationObserver(sync).observe(list,{childList:true});sync();}
})();
