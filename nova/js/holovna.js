// Головна: обертання готовими кадрами й замовлення готовим повідомленням
import {L} from './lang.js';import {open} from './foto.js';
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,N=120;
/* --- квартира, яку можна крутити: саме крутиться відео, у руках окремі кадри --- */
const sc=$('sc'),ob=$('ob'),ov=$('ov'),F=[ob];let at=0,on=false,ld=null,dr=null,bk=0;
const near=n=>{for(let d=0;d<N/2;d++)for(const q of[n+d,n-d]){const i=F[(q+N)%N];if(i)return i}},frame=v=>{at=((v%N)+N)%N;const s=near(Math.round(at)%N).src;if(ob.src!=s)ob.src=s};
F[0]=Object.assign(new Image(),{src:ob.src});
const load=()=>ld??=(async()=>{const O=[];for(const st of[12,4,1])for(let n=0;n<N;n+=st)if(n&&!O.includes(n))O.push(n);let j=0;const go=async()=>{while(j<O.length){const n=O[j++],i=new Image();i.src=`i/ob/${String(n).padStart(3,'0')}.webp`;try{await i.decode();F[n]=i;if(dr)frame(at)}catch{}}};await Promise.all([1,2,3,4,5,6].map(go))})();
const play=()=>{if(calm||!on||dr||document.hidden)return;ov.play().then(()=>ov.classList.add('on')).catch(()=>{})};
sc.style.cursor='grab';sc.addEventListener('pointerenter',load,{once:true});
ob.addEventListener('pointerdown',e=>{clearTimeout(bk);if(ov.classList.contains('on')&&ov.duration)at=ov.currentTime/ov.duration*N;ov.pause();dr={x:e.clientX,a:at};load();frame(at);ov.classList.remove('on');ob.setPointerCapture(e.pointerId)});
ob.addEventListener('pointermove',e=>{if(!dr)return;if(Math.abs(e.clientX-dr.x)>4)$('tg').hidden=true;frame(dr.a-(e.clientX-dr.x)/ob.clientWidth*N*.75)});
for(const t of['pointerup','pointercancel'])ob.addEventListener(t,()=>{if(!dr)return;dr=null;bk=setTimeout(()=>{if(calm||!ov.duration)return;ov.currentTime=at/N*ov.duration;ov.addEventListener('seeked',play,{once:true})},3500)});
new IntersectionObserver(e=>{on=e[0].isIntersecting;if(on){if(!ov.src&&!calm)ov.src='i/ob/kolo.mp4';if(!dr)play()}else ov.pause()},{rootMargin:'150px'}).observe(sc);
document.addEventListener('visibilitychange',()=>document.hidden?ov.pause():play());
/* --- замовлення --- */
const fz=$('fz'),rr=$('rr'),grn=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'\u00a0')+'\u00a0'+L('грн');let pw='';const mem={m:50,k:2};
function calc(){const q=new FormData(fz),w=q.get('w'),pf=q.get('p'),r=w=='Фото кімнат';if(w!=pw){pw=w;$('rg').hidden=w=='3D-план згори';Object.assign(rr,r?{min:1,max:8,step:1}:{min:20,max:300,step:5});rr.value=r?mem.k:mem.m}
  const v=+rr.value;mem[r?'k':'m']=v;$('rl').textContent=L(r?'Скільки кімнат':'Площа');$('ro').textContent=r?v:v+' '+L('м²');
  const p=w=='3D-план згори'?800:r?900*v:w=='Приватний будинок'?0:v<=50?5000:0;$('su').textContent=p?grn(p):L('Ціну скажемо за планом');$('sn').textContent=L(r?'по два ракурси кожної кімнати':w=='Приватний будинок'?'залежить від площі й поверхів':w=='Уся квартира'?(p?'3D-модель, фото кімнат і кошторис':'для квартир, більших за 50 м²'):'один кадр із меблями');if(pf)$('sn').textContent+=', '+L('файл {p}: узгодимо в чаті',{p:pf});
  const m=L('Добрий день! Хочу замовити: {w}.',{w:L(w)})+(r?' '+L('Кімнат: {n}.',{n:v}):w!='3D-план згори'?' '+L('Площа {n} м².',{n:v}):'')+(p?' '+L('Ціна на сайті: {n}.',{n:grn(p).replace(/\u00a0/g,' ')}):'')+(pf?' '+L('Потрібен файл: {p}.',{p:pf}):'')+' '+L('План надсилаю нижче.');$('tl').href='https://t.me/nemesnuuuy?text='+encodeURIComponent(m)}
fz.oninput=calc;fz.onsubmit=e=>e.preventDefault();calc();
document.querySelectorAll('[data-w]').forEach(a=>a.addEventListener('click',()=>{const i=[...fz.elements.w].find(x=>x.value==a.dataset.w);if(i){i.checked=true;calc()}}));
/* --- кімнати на плані й у 3D --- */
const Z=[...document.querySelectorAll('.z')],rh=$('rh'),hot=r=>{for(const z of Z)z.classList.toggle('on',z.dataset.r==r);rh.textContent=r?Z.find(z=>z.dataset.r==r).getAttribute('aria-label'):rh.dataset[0]};const RM=Z.slice(0,Z.length/2);
for(const z of Z){z.onpointerenter=e=>{if(e.pointerType=='mouse')hot(z.dataset.r)};z.onpointerleave=()=>hot('');z.onfocus=()=>{if(z.matches(':focus-visible'))hot(z.dataset.r)};z.onblur=()=>hot('');z.onclick=()=>open([...RM.map(x=>({f:x.dataset.f,t:x.dataset.c})),{f:'z_top',t:L('Уся квартира згори')}],RM.findIndex(x=>x.dataset.r==z.dataset.r))}
/* --- світло протягом дня --- */
const SI=[...document.querySelectorAll('.ss img')],sr=$('sr'),K=[480,780,1140,1290],lt=()=>{const v=+sr.value;let k=0;while(k<3&&v>=K[k+1])k++;const u=k<3?(v-K[k])/(K[k+1]-K[k]):0,e=u*u*(3-2*u);SI.forEach((m,i)=>m.style.opacity=i<=k?1:i==k+1?e:0);$('sg').textContent=`${Math.floor(v/60)}:${String(v%60).padStart(2,'0')}`;sr.setAttribute('aria-valuetext',$('sg').textContent)};
let au=!calm,sv=0;sr.oninput=()=>{au=false;lt()};sr.onpointerdown=()=>{au=false};lt();
new IntersectionObserver((e,o)=>{if(!e[0].isIntersecting)return;o.disconnect();SI.forEach(m=>m.loading='eager');if(!au)return;const t0=performance.now(),f=t=>{if(!au)return;const u=Math.min(1,Math.max(0,(t-t0-500)/9000));sr.value=480+u*840;lt();if(u<1)requestAnimationFrame(f)};requestAnimationFrame(f)},{threshold:.45}).observe(sr.closest('.ss'));
/* --- до ремонту і після --- */
const cs=document.querySelector('.cs'),cr=$('cr'),cx=()=>cs.style.setProperty('--x',cr.value/10+'%');cr.oninput=()=>{hint=false;cx()};let hint=!calm;cx();
$('cm').querySelector('.ct').onclick=async e=>{const b=e.target.closest('button');if(!b)return;hint=false;for(const x of b.parentNode.children)x.setAttribute('aria-pressed',x==b);const u=`i/${b.dataset.a}.webp`,w=`i/${b.dataset.b}.webp`,I=[u,w].map(s=>{const i=new Image();i.src=s;return i.decode().catch(()=>{})});await Promise.all(I);if(b.getAttribute('aria-pressed')=='true'){$('ca').src=u;$('cb').src=w}};
new IntersectionObserver((e,o)=>{if(!e[0].isIntersecting)return;o.disconnect();if(!hint)return;const t0=performance.now(),f=t=>{if(!hint)return;const u=Math.min(1,(t-t0)/2600);cr.value=500+Math.sin(u*Math.PI*2)*330*(1-u*.3);cx();if(u<1)requestAnimationFrame(f)};requestAnimationFrame(f)},{threshold:.5}).observe(cs);
