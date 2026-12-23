// Спільне для всіх сторінок: меню на телефоні, поле адреси, логотип.
import {find,esc} from './find.js';
const m=document.getElementById('mn'),h=document.querySelector('.hd'),set=v=>{h.classList.toggle('op',v);m.setAttribute('aria-expanded',v);m.textContent=v?'Закрити':'Меню'};
m.onclick=()=>set(!h.classList.contains('op'));addEventListener('keydown',e=>{if(e.key=='Escape'&&h.classList.contains('op')){set(false);m.focus()}});h.querySelector('nav').addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
for(const f of document.querySelectorAll('.fnd')){const q=f.querySelector('input'),r=f.querySelector('.res'),b=f.querySelector('button'),go=c=>{const u=`#lat=${(+c.lat).toFixed(6)}&lng=${(+c.lng).toFixed(6)}&n=${encodeURIComponent(c.n)}`;f.dataset.to=='#'?(location.hash=u,r.innerHTML=''):location.href=f.dataset.to+u};let L=[];
  f.onsubmit=async e=>{e.preventDefault();const v=q.value.trim();if(!v)return;b.disabled=true;r.innerHTML='<p>Шукаю…</p>';try{L=await find(v)}catch(x){L=null}b.disabled=false;
    if(!L)r.innerHTML='<p>Пошук не відповів. Спробуйте ще раз за хвилину.</p>';else if(!L.length)r.innerHTML='<p>Такої адреси не знайшлося. Напишіть місто, вулицю й номер.</p>';else if(L[0].exact&&(L.length==1||/\d/.test(v)&&!L[1].exact))go(L[0]);else r.innerHTML=(L.some(c=>c.exact)?'':'<p>Такого номера на карті немає. Може, ви мали на увазі:</p>')+L.map((c,i)=>`<button type="button" data-i="${i}">${esc(c.n)}</button>`).join('')};
  r.onclick=e=>{const k=e.target.closest('button');if(k)go(L[+k.dataset.i])}}
