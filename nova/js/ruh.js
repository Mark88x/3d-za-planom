// Поява блоків зліва й справа під час гортання
if(!document.documentElement.classList.contains('calm')&&'IntersectionObserver'in window){
  const W=Math.min(260,innerWidth*.18),Q=s=>[...document.querySelectorAll(s)],T=[],add=(e,x,y,d)=>{if(e)T.push([e,x,y,d||0])};
  Q('.gd li').forEach((e,i)=>add(e,i%2?W:-W,0,(i%2)*.06));
  Q('.rw').forEach((r,i)=>{const s=i%2?1:-1;add(r.querySelector('.tx'),-s*W,0,.08);add(r.querySelector('.im'),s*W,0)});
  Q('.vs').forEach(v=>[...v.children].forEach((e,i)=>add(e,i?W:-W,0,i*.07)));
  Q('.cm,.gl').forEach(e=>add(e,-W,0));Q('.pi').forEach(e=>add(e,W,0,.08));Q('.gt').forEach(e=>add(e,0,30));
  Q('.eg article,.rk a').forEach((e,i)=>add(e,i%2?W:-W,0,(i%2)*.06));
  Q('.kr9 li').forEach((e,i)=>add(e,-W*.7,0,i*.09));Q('.gr dl>div').forEach((e,i)=>add(e,i%2?W:-W,0));
  Q('.pg>div,.pt>h2,.zm>div').forEach(e=>add(e,-W,0));Q('.pg li').forEach((e,i)=>add(e,W,0,i*.05));Q('.pt>div,.zm form').forEach(e=>add(e,W,0,.06));
  Q('.ex>h2,.ex>.pd,.rz,.kr9>h2,.gr>h2').forEach(e=>add(e,-W*.7,0));Q('.sv>h2,.sv>p').forEach(e=>add(e,0,34));
  const io=new IntersectionObserver(L=>{for(const x of L)if(x.isIntersecting||x.boundingClientRect.bottom<0){const e=x.target;io.unobserve(e);e.classList.add('in');const d=ev=>{if(ev.target!=e||ev.propertyName!='transform')return;e.removeEventListener('transitionend',d);e.classList.remove('rv')};e.addEventListener('transitionend',d);const n=e.querySelector?.('.ko .s b')||(e.matches('.ko')?e.querySelector('.s b'):null);if(n)count(n)}},{rootMargin:'0px 400px -11% 400px'});
  const count=n=>{const t=n.textContent,m=t.match(/[\d\s]+/);if(!m)return;const N=+m[0].replace(/\s/g,''),u=t.slice(m[0].length),t0=performance.now(),f=q=>{const k=Math.min(1,(q-t0)/1300),v=Math.round(N*(1-Math.pow(1-k,4)));n.textContent=k<1?String(v).replace(/\B(?=(\d{3})+$)/g,' ')+' '+u:t;if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)};
  const H=innerHeight*.92,R=T.map(([e])=>e.getBoundingClientRect());
  T.forEach(([e,x,y,d],i)=>{const r=R[i];if(r.top<H)return;/* хоч 60 px лишається в екрані, інакше блок обрізаний і спостерігач його не побачить */x=x<0?Math.min(0,Math.max(x,60-r.right)):Math.max(0,Math.min(x,innerWidth-60-r.left));e.style.setProperty('--rx',x+'px');e.style.setProperty('--ry',y+'px');e.style.setProperty('--rd',d+'s');e.classList.add('rv');io.observe(e)});
}
