// Нижня половина сторінки: «як робиться», «від шуму до фото», відео, ціни й штамп. Від 3D не залежить.
import {$,A,calm,now,go,cl} from './state.js';
import {wipe,scale} from '../brand/brand.js';
export function initMore(){if($('wp'))proc();if($('ord'))cart();if($('mst'))stamp()}
function proc(){
  // план або кімната: шторка між двома картинками
  const Y={plan:['i/top.jpg','План у 3D','i/plan_crop.png','Креслення з розмірами','Ліворуч креслення, праворуч той самий план у 3D. Підійде й фото від руки з розмірами.'],clay:['i/start.jpg','Готовий кадр вітальні','i/living_clay.jpg','Біла модель вітальні','У білій моделі видно, чи стає диван. Переставити меблі ще нічого не коштує. Потім додаються матеріали й світло будь-якої години.']};
  wipe($('wp'));const yk=k=>{const[a,at,b,bt,t]=Y[k],I=A('#wp img');I[0].src=a;I[0].alt=at;I[1].src=b;I[1].alt=bt;$('wp').classList.toggle('r7',k!='plan');$('ykd').textContent=t;A('#ykt button').forEach(q=>q.setAttribute('aria-pressed',q.dataset.w==k))};A('#ykt button').forEach(b=>b.onclick=()=>yk(b.dataset.w));yk('plan');
  // шум → фото: шість кадрів один над одним
  const P=['s1','s2','s3','s4','s5','clean'],N=[1,4,16,64,512];$('ptw').innerHTML=P.map((s,i)=>`<img src="i/pt_${s}.webp" alt="${i<5?'Кадр із зерном, крок '+(i+1):'Чистий кадр'}" loading="lazy" decoding="async">`).join('');
  const r=$('ptr'),pt=()=>{const v=+r.value;A('#ptw img').forEach((q,i)=>q.classList.toggle('on',i<=v));r.setAttribute('aria-valuetext',v<5?`${N[v]} променів на точку`:'після прибирання зерна');$('ptd').textContent=v==0?'Програма пускає промені світла в кожну точку кадру. Спершу їх обмаль, і видно саме зерно.':v<5?'Променів більше, тіні й відблиски стають на місце, зерно дрібнішає.':'Залишки зерна прибирає нейромережа. Меблів і світла вона не вигадує, лише чистить кадр.'};let g=calm;r.oninput=()=>{g=1;pt()};r.value=5;pt();
  new IntersectionObserver(([e],io)=>{if(!e.isIntersecting||g)return;const L=A('#ptw img');if(!L.every(i=>i.complete&&i.naturalWidth))return setTimeout(()=>{io.unobserve($('ptw'));io.observe($('ptw'))},400);g=1;io.disconnect();r.value=0;pt();const t=setInterval(()=>{const v=+r.value;if(v>=5||r.matches(':active'))return clearInterval(t);r.value=v+1;pt()},750)},{threshold:.6}).observe($('ptw'));
  const v=$('vid').firstElementChild;v.onplay=v.onpause=()=>$('vid').classList.toggle('pl2',!v.paused);$('vid').onclick=()=>{$('vid').dataset.u=1;v.paused?v.play():v.pause()};if(!calm)new IntersectionObserver(([e])=>{if(!e.isIntersecting)v.pause();else if(!$('vid').dataset.u)v.play().catch(()=>{})}).observe(v);
}
function cart(){
  // ціни: сума й текст замовлення
  const nf=v=>String(v).replace(/\B(?=(\d{3})+$)/g,'\u00a0');
  function order(){const L=A('#ord input:checked'),s=L.reduce((a,i)=>a+ +i.dataset.p,0),h=k=>L.some(i=>i.name==k),from=L.some(i=>'from'in i.dataset);$('sum').textContent=(from?'від ':'')+nf(s)+' грн';$('sumn').textContent=!L.length?'Ще нічого не вибрано.':h('flat')&&h('plan')?'План уже входить у ціну квартири, окремо його можна не брати.':h('page')&&!h('flat')&&!h('room')?'Для сторінки потрібні готові кадри: додайте кімнату або квартиру.':'';$('cpy').disabled=!L.length;return`Замовлення:\n${L.map(i=>`- ${i.dataset.n}: ${'from'in i.dataset?'від ':''}${nf(i.dataset.p)} грн`).join('\n')}\nРазом: ${$('sum').textContent}`}
  $('ord').onchange=order;A('#ord input').forEach(i=>i.checked=i.name=='flat');order();
  $('cpy').onclick=async()=>{const b=$('cpy');try{await navigator.clipboard.writeText(order());b.textContent='Скопійовано'}catch(x){prompt('Скопіюйте замовлення',order())}setTimeout(()=>b.textContent='Скопіювати замовлення',2200)};
}
function stamp(){
  // штамп
  const st=()=>{$('mst').textContent=scale(740,$('dial').getBoundingClientRect().width*740*.913/1320)};st();addEventListener('resize',st);$('dat').textContent=`${String(now.d).padStart(2,'0')}.${String(now.m).padStart(2,'0')}.${now.y}`}
