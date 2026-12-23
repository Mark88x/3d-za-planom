// Головна: обертання готовими кадрами й замовлення готовим повідомленням
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,N=40;
/* --- квартира, яку можна крутити --- */
const sc=$('sc'),ob=$('ob'),F=[ob];let hand=false,at=0,on=false,ld=false;
const frame=v=>{at=((v%N)+N)%N;const i=F[Math.round(at)%N];if(i&&i.src&&i!=ob&&ob.src!=i.src)ob.src=i.src;else if(Math.round(at)%N==0&&!ob.src.endsWith('00.webp'))ob.src='i/ob/00.webp'};
async function load(){if(ld)return;ld=true;const O=[...Array(N).keys()].slice(1);let j=0;const go=async()=>{while(j<O.length){const n=O[j++],i=new Image();i.src=`i/ob/${String(n).padStart(2,'0')}.webp`;try{await i.decode();F[n]=i}catch{}}};await Promise.all([go(),go(),go(),go()]);if(!calm){l=performance.now();requestAnimationFrame(loop)}}
let dr=null,l=0;ob.addEventListener('pointerdown',e=>{dr={x:e.clientX,a:at};hand=true;ob.setPointerCapture(e.pointerId);load()});ob.addEventListener('pointermove',e=>{if(!dr)return;if(Math.abs(e.clientX-dr.x)>4)$('tg').hidden=true;frame(dr.a-(e.clientX-dr.x)/ob.clientWidth*N*.75)});for(const t of['pointerup','pointercancel'])ob.addEventListener(t,()=>{dr=null});
new IntersectionObserver(e=>{on=e[0].isIntersecting;if(on)load()},{rootMargin:'200px'}).observe(sc);
function loop(t){if(hand)return;requestAnimationFrame(loop);const d=Math.min(50,t-l);l=t;if(on&&!document.hidden)frame(at+d/14000*N)}
/* --- замовлення --- */
const fz=$('fz'),rr=$('rr'),grn=n=>String(n).replace(/\B(?=(\d{3})+$)/g,'\u00a0')+'\u00a0грн';let pw='';const mem={m:50,k:2};
function calc(){const w=new FormData(fz).get('w'),r=w=='Фото кімнат';if(w!=pw){pw=w;$('rg').hidden=w=='3D-план згори';Object.assign(rr,r?{min:1,max:8,step:1}:{min:20,max:300,step:5});rr.value=r?mem.k:mem.m}
  const v=+rr.value;mem[r?'k':'m']=v;$('rl').textContent=r?'Скільки кімнат':'Площа';$('ro').textContent=r?v:v+' м²';
  const p=w=='3D-план згори'?800:r?900*v:w=='Приватний будинок'?0:v<=50?5000:0;$('su').textContent=p?grn(p):'Ціну скажемо за планом';$('sn').textContent=r?'по два ракурси кожної кімнати':w=='Приватний будинок'?'залежить від площі й поверхів':w=='Уся квартира'?(p?'3D-модель, фото кімнат і кошторис':'для квартир, більших за 50 м²'):'один кадр із меблями';
  const m=`Добрий день! Хочу замовити: ${w}${r?', кімнат: '+v:w!='3D-план згори'?', площа '+v+' м²':''}${p?', '+grn(p).replace(/\u00a0/g,' '):''}. План надсилаю нижче.`;$('tl').href='https://t.me/nemesnuuuy?text='+encodeURIComponent(m)}
fz.oninput=calc;fz.onsubmit=e=>e.preventDefault();calc();
document.querySelectorAll('[data-w]').forEach(a=>a.addEventListener('click',()=>{const i=[...fz.elements.w].find(x=>x.value==a.dataset.w);if(i){i.checked=true;calc()}}));
