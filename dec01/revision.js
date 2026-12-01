'use strict';
// Decorative progress follows the viewport in both scroll directions.
const workflowSteps=[...document.querySelectorAll('[data-workflow]')];
let workflowQueued=false;
function updateWorkflow(){workflowQueued=false;const center=innerHeight*.52;let nearest=workflowSteps[0],distance=Infinity;for(const step of workflowSteps){const r=step.getBoundingClientRect();const d=Math.abs(r.top+r.height/2-center);if(d<distance){distance=d;nearest=step;}}if(!nearest)return;for(const step of workflowSteps)step.classList.toggle('active',step===nearest);document.querySelector('#workflow-index').textContent=String(Number(nearest.dataset.workflow)+1).padStart(2,'0')+' / 06';}
if(workflowSteps.length){addEventListener('scroll',()=>{if(!workflowQueued){workflowQueued=true;requestAnimationFrame(updateWorkflow);}},{passive:true});addEventListener('resize',updateWorkflow);updateWorkflow();}
// Keep a direct question short; preserve the selected engine and product URL.
for(const a of document.querySelectorAll('a[href^="https://t.me/"],a[href^="https://wa.me/"]')){a.target='_blank';a.rel='noopener';}
const scoreForm=document.querySelector('[data-review]');
scoreForm?.addEventListener('click',()=>{const f=document.querySelector('#review-body form');if(!f)return;const label=document.createElement('label');label.textContent='Оценка';const select=document.createElement('select');select.name='rating';select.setAttribute('aria-label','Оценка');for(let i=5;i>=1;i--)select.append(new Option(i+' из 5',String(i)));label.append(select);f.insertBefore(label,f.lastElementChild);const handler=f.onsubmit;f.onsubmit=e=>{const rating=select.value;handler(e);if(!f.checkValidity())return;const note=document.createElement('p');note.textContent='Оценка: '+rating+' из 5. Это предпросмотр: отзыв не отправлен и не опубликован.';document.querySelector('#review-body').append(note);};});
