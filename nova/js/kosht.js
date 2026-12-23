/* kosht.js: рахунок ремонту й панель-відомість. Від three не залежить; без el працює лише як рахівник (так його перевіряє тест у Node).
   Рахунок: кількість з objects.json × витрата + запас → цілі пачки → ціна. Фарбу, суміші, клей купують на всю квартиру одразу,
   тому їхні мішки округлюються один раз (спільний «котел»), а предмет платить свою частку: інакше кожна стіна платила б за зайве відро.
   Дані в i/kosht.json: goods товари, works розцінки робіт, pools котли, items рядки предметів (o товар на кожен рівень, p котел, j робота). */
const LV=['econom','mid','prem'],LN=['Економ','Середній','Дорожчий'],RM={living:'Вітальня',kitchen:'Кухня',hall:'Хол',bed:'Спальня',bath:'Санвузол'};
const GN={floor:'Підлога',wall:'Стіни',ceil:'Стеля',doors:'Двері й вікна',kitchen:'Кухня',plumb:'Сантехніка',tech:'Техніка',light:'Світло',furn:'Меблі',textile:'Текстиль',decor:'Декор'},GO=Object.keys(GN);
const SG=[['Роботи'],['Оздоблення','floor','wall','ceil','doors'],['Меблі та кухня','furn','kitchen'],['Техніка та сантехніка','tech','plumb'],['Світло, текстиль, декор','light','textile','decor']];
/* назви кольорів із панелі «Обстановка» (app.js), щоб у відомості стояло те саме слово */
const CN={r:{ids:[1],'#8a9a80':'шавлія','#b4714f':'глина','#4d6380':'синій','#5a5a5c':'графіт'},g:{ids:[41,56,77],'#c3cdb9':'шавлія','#dcb9a6':'рожева глина','#bccbd6':'блакитні','#b9b9b6':'сірі'},
  l:{ids:[20,23],'#eeece6':'білі','#5f7566':'зелені','#4a5f78':'сині','#3d3c3b':'чорні'},b:{ids:[78],'#a4694d':'глина','#48607a':'синя','#cfc6b6':'світла','#4f5052':'графіт'}};
const PL={пачок:['пачка','пачки'],рулонів:['рулон','рулони'],відер:['відро','відра'],листів:['лист','листи'],штук:['штука','штуки'],мішків:['мішок','мішки'],каністр:['каністра','каністри'],панелей:['панель','панелі'],метрів:['метр','метри'],позицій:['позиція','позиції'],комплектів:['комплект','комплекти'],котушок:['котушка','котушки'],штор:['штора','штори'],полотен:['полотно','полотна']};
const E='\u00a0',R2=v=>Math.round(v*100)/100;
export const grn=v=>{const s=String(Math.round(v));return s.length>3?s.replace(/\B(?=(\d{3})+$)/g,E):s};
const mln=v=>v>=999500?(v/1e6).toFixed(2).replace('.',',')+E+'млн':grn(v/1000)+E+'тис.';
const num=(v,d=2)=>v>=1000?grn(v):String(+v.toFixed(v>=100?0:d)).replace('.',','),pr=v=>v%1&&v<999.995?v.toFixed(2).replace('.',','):grn(v);
const pl=(n,w)=>{const k=w.split(' ')[0],f=PL[k];if(!f)return w;const a=n%10,b=n%100;return (a===1&&b!==11?f[0]:a>1&&a<5&&(b<12||b>14)?f[1]:k)+w.slice(k.length).replace(/(\d) /g,'$1'+E)};
const h=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* число не відривається від одиниці, а «8–10» не рветься на тире */
const nb=s=>h(s).replace(/(^|[^\d.,\u00a0])(\d{1,3})(\d{3})(?=[ \u00a0]?(?:грн|₴))/g,'$1$2'+E+'$3').replace(/(\d) (?=\d{3}(?!\d)|[×–%]|(?:см|мм|мм²|м|м²|кг|л|г|К|А|мА|кВт|лм|°C|грн|шт)(?![а-яіїє]))/g,'$1'+E).replace(/× (?=\d)/g,'×'+E).replace(/(\d)–(?=\d)/g,'$1\u2060–\u2060');
const cap=s=>s[0].toUpperCase()+s.slice(1),dot=s=>/[.!?]$/.test(s)?s:s+'.',ob_u=u=>u.replace('м.п.','м');

export class Kosht{
  constructor(el,{objects=[],on={}}={}){
    this.el=el;this.on=on;this.ob=new Map(objects.filter(o=>!o.base).map(o=>[o.id,o]));this.lv=1;this.own={};this.fl={};this.hid=new Set();this.col={};this.rm=null;this.cur=null;this.open=new Set();
    const rk=Object.keys(RM);this.ids=[...this.ob.values()].sort((a,b)=>rk.indexOf(a.room)-rk.indexOf(b.room)||GO.indexOf(a.g)-GO.indexOf(b.g)||a.id-b.id).map(o=>o.id);
    this.no=new Map(this.ids.map((id,i)=>[id,i+1]));
    if(el){el.classList.add('ks');this._css();try{const s=JSON.parse(localStorage.getItem('ks2')||'{}'),q=(a,ok)=>Object.fromEntries(Object.entries(a||{}).filter(([i,v])=>+i&&ok.includes(v)));if([0,1,2].includes(s.l))this.lv=s.l;this.own=q(s.o,[0,1,2]);this.fl=q(s.f,[0,1])}catch{}}
  }
  async load(data){
    try{this.D=data||await fetch(new URL('../i/kosht.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('kosht.json '+r.status);return r.json()})}
    catch(e){if(this.el){this.el.innerHTML='<p>Ціни не завантажились. <button type="button" class="ks-again">Спробувати ще раз</button></p>';this.$('button').onclick=()=>this.load().catch(()=>{})}throw e}
    if(this.el){this._build();if(!this.bound){this.bound=1;this._bind()}this.draw()}if(this.pend){const p=this.pend;this.pend=null;this.pick(...p)}return this}

  /* ——— рахунок ——— */
  lvl(id){return this.own[id]??this.lv}
  /* hid — чого в теперішній розстановці нема (ставить конструктор); fl — лише те, що людина перемкнула сама. У пам'ять браузера йде тільки друге */
  isOn(id){const d=this.D.items[id];return !!d&&!d.no&&!this.hid.has(+id)&&(this.fl[id]??(d.off?0:1))==1}
  _lines(id){const d=this.D.items[id],L=d?d.L:[];return this.col.g&&CN.g.ids.includes(id)?[...L,{n:'Колірування',o:[{g:'ko1'}],q:1}]:L}
  _at(o,lv){return o.length===1?o[0]:o[lv]}
  /* скільки спільного матеріалу треба всім увімкненим предметам; sub — предмет, який рахуємо на іншому рівні або вимкненим */
  _pools(sub){const m={};for(const id of this.ids){const me=sub&&sub.id===id;if(!me&&!this.isOn(id))continue;const lv=me?sub.lv:this.lvl(id),ob=this.ob.get(id);
      for(const l of this._lines(id))if(l.p){const [g,pk,k]=this._at(this.D.pools[l.p].o,lv),use=(l.q??ob.q)*(l.f||1)*k,c=m[l.p+'|'+g]??={use:0,by:[],pk,p:this.D.goods[g].price};c.by.push([id,use]);c.use+=use}}
    for(const k in m){const c=m[k];c.n=Math.ceil(c.use/c.pk-1e-6);c.cost=c.n*c.p;let a=0,z=0;c.of={};for(const [id,u] of c.by){a+=u;const t=Math.round(c.cost*a/c.use);c.of[id]=(c.of[id]||0)+t-z;z=t}}return m}
  /* рядки одного предмета: {t:'m' матеріал|'w' робота, i номер рядка в даних, n назва, g|w ключ, f формула словами, f2 частка спільного мішка, s сума} */
  calc(id,lv=this.lvl(id),pools){const d=this.D.items[id],ob=this.ob.get(id),out=[];if(!d||d.no)return {rows:out,mat:0,work:0,sum:0};
    pools??=this._pools({id,lv});let mat=0,work=0;const G=this.D.goods;
    this._lines(id).forEach((l,i)=>{const q=l.q??ob.q,t=l.t?(/\d/.test(l.t)?l.t+' = ':l.t+' '):'';
      if(l.j){const k=Array.isArray(l.j)?l.j[lv]:l.j;if(!k)return;const w=this.D.works[k],s=Math.round(q*(l.f||1)*w.price);
        out.push({t:'w',i,n:w.name,w:k,f:`${t}${num(q)}${E}${w.unit}${l.f?` × ${l.f}${E}рази`:''} ×${E}${pr(w.price)}${E}грн`,s});work+=s;return}
      if(l.p){const P=this.D.pools[l.p],[g,pk,k]=this._at(P.o,lv),c=pools[l.p+'|'+g],use=q*(l.f||1)*k,s=c.of[id],sh=use/c.use*100;
        out.push({t:'m',i,n:P.n,g,s,f:`${num(q)}${E}${ob.u}${P.z?` + ${num((l.f-1)*100)}${E}% запасу`:l.f?` × ${num(l.f)}${E}${P.per?'мм':'шари'}`:''}${k!==1?` × ${num(k,3)}${E}${P.u}`:''} = ${num(use,1)}${E}${P.u}`,
          f2:`на всю квартиру ${num(c.use,1)}${E}${P.u} → ${c.n}${E}${pl(c.n,P.pu)}${pk===1?'':` по ${num(pk)}${E}${P.u}`} ×${E}${pr(c.p)}${E}грн, сюди${E}${sh<1?'менше 1':Math.round(sh)}${E}%`});mat+=s;return}
      const o=this._at(l.o,lv);if(!o)return;const g=G[o.g],u=l.u||(l.q!=null?'шт':ob_u(ob.u));let s,f=o.b?'':t;
      if(o.b){s=Math.round(o.b*g.price);f=`${num(o.b)}${E}${o.bu||'шт'} ×${E}${pr(g.price)}${E}грн`}
      else if(o.k||o.w){const k=o.k||1,use=q*(o.c||1),need=use*(1+(o.w||0)),n=Math.ceil(need/k-1e-6),p=o.m?k*g.price:g.price,uu=o.cu||!o.c?u:(o.pu||'').startsWith('відер')?'кг':'м';s=Math.round(n*p);
        f+=`${num(q)}${E}${u}${o.c?` × ${num(o.c)}${E}${o.cu||uu} = ${num(use,1)}${E}${uu}`:''}${o.w?` + ${num(o.w*100)}${E}% запасу = ${num(need,1)}${E}${uu}`:''} → ${n}${E}${pl(n,o.pu||'штук')} ×${E}${pr(R2(p))}${E}грн`}
      else{s=Math.round(q*g.price);f+=`${num(q)}${E}${u} ×${E}${pr(g.price)}${E}грн`}
      out.push({t:'m',i,n:l.n,g:o.g,f,s});mat+=s});
    return {rows:out,mat,work,sum:mat+work}}
  /* без аргументу — те, що вибрано зараз; з рівнем — скільки вийшло б на ньому (свої варіанти окремих позицій лишаються) */
  total(lv){const keep=this.lv;if(lv!=null)this.lv=typeof lv==='string'?LV.indexOf(lv):lv;
    const P=this._pools(),rows=[];let mat=0,work=0;for(const id of this.ids){const on=this.isOn(id),c=this.calc(id,this.lvl(id),on?P:undefined),o=this.ob.get(id);if(on){mat+=c.mat;work+=c.work}
      rows.push({id,pos:this.pos(id),name:this.name(id),room:o.room,group:o.g,on,level:LV[this.lvl(id)],mat:c.mat,work:c.work,sum:c.sum,approx:c.rows.some(l=>(l.g?this.D.goods[l.g]:this.D.works[l.w]).approx),lines:c.rows})}
    this.lv=keep;return {mat,work,sum:mat+work,rows}}

  /* ——— стик ——— */
  pos(id){return this.no.get(+id)}
  name(id){const c=this._cn(id);return this.ob.get(id).n+(c?', '+c:'')}
  _cn(id){for(const k in CN)if(CN[k].ids.includes(id)&&this.col[k])return CN[k][String(this.col[k]).toLowerCase()]||'';return ''}
  level(v){if(v==null)return LV[this.lv];const i=LV.indexOf(v);if(i<0||i===this.lv)return;this.lv=i;this._ch()}
  variant(id,v){const i=typeof v==='string'?LV.indexOf(v):v;if(![0,1,2].includes(i))return;if(i===this.lv)delete this.own[id];else this.own[id]=i;this._ch()}
  toggle(id,v){const d=this.D?.items[id];if(!d||d.no||this.hid.has(+id))return;const n=v==null?+!this.isOn(id):+!!v;if(n===(d.off?0:1))delete this.fl[id];else this.fl[id]=n;this._ch()}
  room(n){this.rm=n&&RM[n]?n:null;this.cur=null;this.draw()}
  pick(id,k){if(!this.D){this.pend=[id,k];return}id=id==null?null:+id;this.cur=id&&this.D.items[id]&&this.ob.has(id)&&!this.hid.has(id)?{id,k:k||null}:null;this.draw();if(this.cur&&this.el)this.$('.ks-b').scrollTop=0}
  color(c){this.col={...c};this._ch()}
  mark(id){this.mk=id??null;if(this.el)for(const e of this.el.querySelectorAll('.ks-r'))e.classList.toggle('on',+e.dataset.id===this.mk)}
  /* рівень, вимкнене й свої рівні окремих позицій коротким рядком для посилання: c.1~x.12-34~y.5~o.20_2 */
  pack(){const j=(k,a)=>a.length?'~'+k+'.'+a.join('-'):'',f=Object.keys(this.fl).filter(i=>this.fl[i]!==(this.D?.items[i]?.off?0:1));return 'c.'+this.lv+j('x',f.filter(i=>!this.fl[i]))+j('y',f.filter(i=>this.fl[i]))+j('o',Object.keys(this.own).map(i=>i+'_'+this.own[i]))}
  unpack(m){const L=k=>(m[k]||'').split('-').filter(Boolean),fl={},own={};for(const i of L('x'))if(+i)fl[+i]=0;for(const i of L('y'))if(+i)fl[+i]=1;for(const t of L('o')){const[i,v]=t.split('_').map(Number);if(i&&[0,1,2].includes(v))own[i]=v}this.lv=[0,1,2].includes(+m.c)?+m.c:1;this.fl=fl;this.own=own}
  reset(){this.lv=1;this.own={};this.fl={};this._ch()}
  text(){const T=this.total(),L=[`Кошторис квартири, рівень «${LN[this.lv].toLowerCase()}», ціни на ${this._d()}`,''];
    for(const r in RM){const a=T.rows.filter(x=>x.room===r&&x.on&&x.sum);if(!a.length)continue;L.push(`${RM[r]}: ${grn(a.reduce((s,x)=>s+x.sum,0))} грн`);
      for(const x of a){L.push(`${x.pos}. ${x.name}, ${this._q(x.id)}: ${x.approx?'≈ ':''}${grn(x.sum)} грн`);const g=this._thing(x);if(g)L.push(`   ${g.name}, ${g.shop}${g.match==='ні'?'':', '+g.url}`)}L.push('')}
    L.push(`Матеріали й речі: ${grn(T.mat)} грн`,`Роботи: ${grn(T.work)} грн`,`Разом: ${grn(T.sum)} грн`,'',this._note());return L.join('\n').replace(/\u00a0/g,' ')}
  _d(){return this.D.date.split('-').reverse().join('.')}
  _q(id){const o=this.ob.get(id);return num(o.q)+E+ob_u(o.u)}
  _note(){return `Орієнтовно, ціни магазинів на ${this._d()}. Товари схожі на намальовані, а не ті самі. Знак ≈ стоїть там, де ціну уточнить замір. Не враховано проводку, труби, опалення, дрібне кріплення, доставку й вивіз сміття.`}
  _ch(){if(!this.D)return;if(this.el){try{localStorage.setItem('ks2',JSON.stringify({l:this.lv,o:this.own,f:this.fl}))}catch{}this.draw()}this.on.change?.(this.el?this.T:this.total());this.also?.()}

  /* ——— панель ——— */
  $(s){return this.el.querySelector(s)}
  _css(){const u=new URL('../css/kosht.css',import.meta.url).href;if(![...document.querySelectorAll('link[rel=stylesheet]')].some(l=>l.href.split('?')[0]===u))document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:u}))}
  _build(){this.el.innerHTML=`<div class="ks-h"><div class="ks-lv" role="radiogroup" aria-label="Рівень цін">${LN.map((n,i)=>`<button type="button" role="radio" data-lv="${i}"><b>${n}</b><span></span></button>`).join('')}</div>
<div class="ks-t"><p><span class="ks-s" aria-hidden="true">0</span>${E}грн</p><p class="ks-mw"></p></div><p class="ks-live" aria-live="polite"></p><div class="ks-bar" aria-hidden="true">${SG.map((_,i)=>`<i data-s="${i}"></i>`).join('')}</div><ul class="ks-lg">${SG.map((s,i)=>`<li data-s="${i}"><i></i>${s[0]} <b></b></li>`).join('')}</ul></div>
<div class="ks-b"></div><div class="ks-f"><div class="ks-x"><button type="button" data-a="copy" title="Скопіювати список із цінами й посиланнями">Скопіювати</button><button type="button" data-a="print">Друк</button><button type="button" data-a="reset" title="Повернути середній рівень і всі позиції">Скинути</button></div></div>`}
  draw(){if(!this.el||!this.D)return;const T=this.T=this.total(),A=document.activeElement,k=A&&this.el.contains(A)?A.dataset.f:null;
    this.el.querySelectorAll('.ks-lv button').forEach((b,i)=>{const on=i===this.lv;b.setAttribute('aria-checked',on);b.tabIndex=on?0:-1;b.lastElementChild.textContent=mln((on?T:this.total(i)).sum)+E+'грн'});
    const n=this.ids.filter(id=>!this.hid.has(id)&&this.lvl(id)!==this.lv).length;this.$('.ks-mw').innerHTML=`<span>Матеріали й речі ${grn(T.mat)}</span><span>Роботи ${grn(T.work)}</span>${n?`<button type="button" data-a="own">${n}${E}${pl(n,'позицій')} свого рівня, скинути</button>`:''}`;
    const v=SG.map((s,i)=>i?T.rows.reduce((a,r)=>a+(r.on&&s.includes(r.group)?r.mat:0),0):T.work),li=this.el.querySelectorAll('.ks-lg b');this.el.querySelectorAll('.ks-bar i').forEach((e,i)=>{e.style.flexGrow=T.sum?v[i]/T.sum:0;li[i].textContent=T.sum?Math.round(v[i]/T.sum*100)+E+'%':''});
    this._sum(T.sum);const b=this.$('.ks-b'),y=b.scrollTop;b.innerHTML=this.cur?this._card(this.cur.id,this.cur.k):this._list(T);b.scrollTop=y;if(k)this.el.querySelector(`[data-f="${CSS.escape(k)}"]`)?.focus({preventScroll:true})}
  _sum(v){const e=this.$('.ks-s'),a=this.sv??v,t0=performance.now();cancelAnimationFrame(this.af);clearTimeout(this.lt);this.lt=setTimeout(()=>{this.$('.ks-live').textContent=`Разом ${grn(v)} гривень`},700);
    if(a===v||matchMedia('(prefers-reduced-motion:reduce)').matches){this.sv=v;e.textContent=grn(v);return}
    const f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/450));this.sv=k<1?Math.round(a+(v-a)*(1-(1-k)**3)):v;e.textContent=grn(this.sv);if(k<1)this.af=requestAnimationFrame(f)};this.af=requestAnimationFrame(f)}
  _row(r){const d=this.D.items[r.id]||{},o=this.ob.get(r.id),lv=this.own[r.id],sub=[o.u==='м²'||o.u==='м.п.'?'':h(o.size),lv!=null&&lv!==this.lv?'рівень: '+LN[lv].toLowerCase():''].filter(Boolean).join(', ');
    return `<div class="ks-r${r.on||d.no?'':' off'}${r.id===this.mk?' on':''}" data-id="${r.id}"><button type="button" class="ks-n" data-pick="${r.id}" data-f="p${r.id}"><i>${r.pos}</i><span>${h(r.name)}${sub?`<small>${sub}</small>`:''}</span></button><span class="ks-q">${this._q(r.id)}</span><span class="ks-p">${d.no?h(d.nl||'з дому'):(r.approx?'≈'+E:'')+grn(r.sum)}</span>${d.no?'<span></span>':`<label class="ks-c"><input type="checkbox" data-on="${r.id}" data-f="c${r.id}"${r.on?' checked':''} aria-label="Рахувати: ${h(r.name)}"></label>`}</div>`}
  _list(T){let s='<div class="ks-th"><span>Поз.</span><span>Назва</span><span>К-сть</span><span>Ціна, грн</span><span></span></div>';const sum=a=>grn(a.reduce((q,x)=>q+(x.on?x.sum:0),0));
    for(const r in RM){if(this.rm&&this.rm!==r)continue;const a=T.rows.filter(x=>x.room===r&&!this.hid.has(x.id));if(!a.length)continue;const op=this.rm===r||this.open.has(r);
      s+=`<section><h4><button type="button" data-room="${r}" data-f="r${r}" aria-expanded="${op}"${this.rm?' disabled':''}><span>${RM[r]}</span><b>${sum(a)}</b></button></h4>`;
      if(op)for(const g of GO){const c=a.filter(x=>x.group===g);if(c.length)s+=`<div class="ks-g"><span>${GN[g]}</span><b>${sum(c)}</b><label class="ks-c"><input type="checkbox" data-grp="${r}|${g}" data-f="g${r}${g}"${c.some(x=>x.on)?' checked':''} aria-label="Рахувати все: ${GN[g]}, ${RM[r]}"></label></div>`+c.map(x=>this._row(x)).join('')}
      s+='</section>'}
    return s+`<p class="ks-nt">${h(this._note())}</p>`}
  /* посилання лише на товар, який справді схожий на намальований; чорнові матеріали (rough) людина бачить одним рядком без посилань */
  _lnk(k){const g=this.D.goods[k];return g.match==='ні'?`<span>${nb(g.name)}</span>`:`<a href="${h(g.url)}" target="_blank" rel="noopener">${nb(g.name)}</a>`}
  _thing(x){const l=x.lines.find(l=>l.g&&!this.D.goods[l.g].rough);return l&&this.D.goods[l.g]}
  _rough(id){const g=this.ob.get(id).g;return 'Матеріали для '+({floor:'підлоги',wall:'стін',ceil:'стелі'}[g]||'монтажу')}
  _good(k){const g=this.D.goods[k];if(g.match==='ні')return `<p>${this._lnk(k)}<small>≈${E}${pr(g.price)}${E}грн${g.per?' за'+E+g.per:''}. ${nb(g.why)}</small></p>`;return `<p>${this._lnk(k)}<small>${nb([g.specs,g.shop].filter(Boolean).join('. '))}, ${pr(g.price)}${E}грн${g.per?' за'+E+g.per:''}</small></p>`}
  /* три варіанти: показуємо лише ті рядки, де рівні справді різняться, найвагоміші три */
  _vars(id,lv){const z=LN.map((_,i)=>this.calc(id,i)),L=this._lines(id),a=L.map((l,i)=>{const r=z.map(c=>c.rows.find(x=>x.i===i&&x.g)),s=r.map(x=>x?.s||0);return {i,g:r.map(x=>x?.g),d:Math.max(...s)-Math.min(...s)}}).filter(x=>x.g.some(g=>g&&!this.D.goods[g].rough));if(!a.length)return '';
    const df=a.filter(x=>x.g[0]!==x.g[1]||x.g[1]!==x.g[2]);if(!df.length)return `<h5>Схожі товари</h5><div class="ks-v ks-v1">${[...new Set(a.map(x=>x.g[0]))].map(k=>this._good(k)).join('')}<p>Для всіх рівнів тут один варіант.</p></div>`;
    const top=df.sort((x,y)=>y.d-x.d).slice(0,3).sort((x,y)=>x.i-y.i),odd=z[0].sum>=z[1].sum&&L.some(l=>l.p);
    return `<h5>Схожі товари</h5><div role="radiogroup" aria-label="Варіант" class="ks-v">${LN.map((n,i)=>`<div class="${i===lv?'on':''}"><label><input type="radio" name="ks${id}" data-var="${i}" data-f="v${i}"${i===lv?' checked':''}><span>${n}</span><b>${grn(z[i].sum)}</b></label>${top.map(x=>x.g[i]).filter(Boolean).map(k=>this._good(k)).join('')}</div>`).join('')}</div>${odd?'<p class="ks-m">Фарбу, суміші й клей купують на всю квартиру. Якщо змінити рівень лише тут, доведеться відкрити ще одне відро для однієї кімнати, тому вигоди майже немає.</p>':''}`}
  _card(id,k){const o=this.ob.get(id),d=this.D.items[id],lv=this.lvl(id),c=this.calc(id),P=o.parts||[],cn=this._cn(id),on=this.isOn(id),p=k&&!this.cur.list&&P.find(x=>x.k===k);
    const fact=[o.u!=='м²'&&['Розмір',o.size],['Матеріал',cn?`${o.mat}. Ви вибрали колір: ${cn}`:o.mat],(o.q!==1||o.u!=='шт')&&['Кількість',this._q(id)],['Звідки площа',o.calc],['Примітка',o.note]].filter(x=>x&&x[1]);
    let s=`<div class="ks-cd"><div class="ks-hd"><button type="button" class="ks-back" data-a="back" data-f="back">До всієї відомості</button><div class="ks-ti"><i>${this.pos(id)}</i><h4>${h(o.n)}</h4><p>${d.no?'':grn(c.sum)+E+'грн'}</p></div>${d.no?'':`<label class="ks-inc"><input type="checkbox" data-on="${id}" data-f="c${id}"${on?' checked':''}>${on?'Враховано в сумі':h(d.off||'Не враховано в сумі')}</label>`}</div>`;
    s+=`<div class="ks-c1">${p?`<p class="ks-pk"><b>${h(p.n)}</b>${nb(', '+[p.u==='м²'?'':(p.q||1)+' шт',p.size,p.mat].filter(Boolean).join(', '))}</p>`:''}<dl>${fact.map(([a,b])=>`<dt>${a}</dt><dd>${nb(b)}</dd>`).join('')}</dl>`;
    if(o.layers?.length)s+=`<h5>Шари, мм</h5><ol class="ks-la">${o.layers.map((l,i)=>`<li${l.base?' class="b"':''}><i style="height:${Math.min(30,Math.max(3,l.t*.45))}px" data-i="${i%3}"></i><span>${h(l.n)}</span><b>${num(l.t,1)}</b></li>`).join('')}</ol>`;
    s+=this._tip(id,d,lv)+'</div><div class="ks-c2">';
    if(d.no)s+=`<p>${h(d.no)}</p>`;else{s+=this._vars(id,lv);
      const ln=(t,name)=>{let a=c.rows.filter(x=>x.t===t);const ro=a.filter(x=>x.g&&this.D.goods[x.g].rough);a=a.filter(x=>!ro.includes(x));return a.length+ro.length?`<h5>${name}<b>${grn(t==='m'?c.mat:c.work)}${E}грн</b></h5><ul class="ks-k">${a.map(l=>{const g=l.g?this.D.goods[l.g]:this.D.works[l.w];return `<li><div><span>${h(l.n)}</span><b>${grn(l.s)}</b></div><p>${l.f}${l.f2?`;<br>${l.f2}`:''}</p><small>${l.g?this._lnk(l.g)+', '+h(g.shop):`<a href="${h(g.url)}" target="_blank" rel="noopener">${h(g.shop)}</a>, зазвичай ${h(g.range)}${E}грн за${E}${g.unit}`}${g.approx?`. ${nb(g.why)}`:''}</small></li>`}).join('')}${ro.length?`<li><div><span>${this._rough(id)}</span><b>${grn(ro.reduce((s,x)=>s+x.s,0))}</b></div><p>${h(cap(ro.map(x=>x.n.toLowerCase()).join(', ')))}</p></li>`:''}</ul>`:''};
      const f=c.rows[0];if(c.rows.length>1||f&&(!f.f.startsWith('1'+E+'шт ×')||this.D.goods[f.g]?.approx))s+=ln('m','Матеріали й речі')+ln('w','Роботи');if(d.use)s+=`<p class="ks-m">${nb(dot(cap(d.use)))}</p>`}
    s+='</div>';if(P.length>1)s+=`<div class="ks-c3"><h5>Деталі</h5><ul class="ks-pt">${P.map(x=>`<li><button type="button" data-part="${h(x.k)}" data-f="k${h(x.k)}"${x.k===k?' aria-current="true"':''}><span>${h(x.n)}</span><small>${nb([x.size,x.mat].filter(Boolean).join(', '))}</small><b>${x.u==='м²'?'':(x.q||1)+E+'шт'}</b></button></li>`).join('')}</ul></div>`;
    return s+'</div>'}
  _tip(id,d,lv){const df=this.calc(id,1).sum-this.calc(id,0).sum,x=lv===0&&d.te&&(!d.te.includes('{d}')||df>0)?d.te.replace('{d}',grn(df)+E+'грн').replace('{s}',num(df/this.total('mid').sum*100,1)+E+'%'):lv===2?d.tp:'';return d.tip||x?`<div class="ks-tp"><h5>Порада</h5>${x?`<p><b>${nb(x)}</b></p>`:''}${d.tip?`<p>${nb(d.tip)}</p>`:''}</div>`:''}
  _bind(){const e=this.el,back=()=>{this.pick(null);this.on.hover?.(null);this.on.back?.();const b=this.$('.ks-b');b.scrollTop=this.bt||0;const r=e.querySelector(`[data-pick="${this.back}"]`);if(r){r.focus({preventScroll:true});if(b.scrollHeight<=b.clientHeight+2)r.scrollIntoView({block:'center'})}};
    e.addEventListener('click',v=>{const t=v.target.closest('button');if(!t||!e.contains(t))return;const D=t.dataset;
      if(D.lv)this.level(LV[D.lv]);else if(D.room){this.open.has(D.room)?this.open.delete(D.room):this.open.add(D.room);this.draw()}
      else if(D.pick){this.back=+D.pick;this.bt=this.$('.ks-b').scrollTop;this.pick(+D.pick);this.$('.ks-back')?.focus({preventScroll:true});this._see();this.on.focus?.(+D.pick)}
      else if(D.part){const k=this.cur.k===D.part?null:D.part;this.cur={id:this.cur.id,k,list:1};this.draw();this.on.focus?.(this.cur.id,k||undefined)}
      else if(D.a==='back')back();else if(D.a==='own'){this.own={};this._ch()}else if(D.a==='reset')this.reset();else if(D.a==='print')this.print();else if(D.a==='copy')this._copy(t)});
    e.addEventListener('change',v=>{const D=v.target.dataset;if(D.on)this.toggle(+D.on,v.target.checked);else if(D.var)this.variant(this.cur.id,+D.var);
      else if(D.grp){const [r,g]=D.grp.split('|'),a=this.ids.filter(id=>{const o=this.ob.get(id);return o.room===r&&o.g===g&&!this.D.items[id].no&&!this.hid.has(id)}),only=a.every(id=>this.D.items[id].off);for(const id of a){if(!v.target.checked)this.fl[id]=0;else if(only)this.fl[id]=1;else delete this.fl[id]}this._ch()}});
    e.addEventListener('keydown',v=>{if(v.key==='Escape'&&this.cur){v.stopPropagation();back();return}
      const s=v.target.dataset?.lv!=null&&{ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[v.key];if(!s)return;v.preventDefault();this.level(LV[(this.lv+s+3)%3]);e.querySelectorAll('.ks-lv button')[this.lv].focus()});
    const hv=id=>{if(id!==(this.hv??null)){this.hv=id;this.on.hover?.(id)}},at=t=>{const r=t.closest?.('.ks-r');return r?+r.dataset.id:null};
    e.addEventListener('pointerover',v=>{if(v.pointerType!=='touch')hv(at(v.target))});e.addEventListener('pointerleave',()=>hv(null));e.addEventListener('focusin',v=>{if(v.target.matches(':focus-visible'))hv(at(v.target))});e.addEventListener('focusout',v=>{if(!e.contains(v.relatedTarget))hv(null)});
    const dim=s=>e.querySelectorAll('.ks-bar i').forEach(i=>i.classList.toggle('dim',s!=null&&i.dataset.s!==s));e.addEventListener('pointerover',v=>dim(v.target.closest?.('[data-s]')?.dataset.s));e.addEventListener('pointerleave',()=>dim())}
  /* на телефоні картка коротша за список: якщо верх панелі лишився поза екраном, показати початок картки */
  _see(){const b=this.$('.ks-b'),t=b.getBoundingClientRect().top;if(t<0||t>innerHeight*.8)b.scrollIntoView({block:'start'})}
  async _copy(b){const t=this.text(),was='Скопіювати';let ok=true;try{await navigator.clipboard.writeText(t)}catch{const a=document.createElement('textarea');a.value=t;a.style.cssText='position:fixed;opacity:0';document.body.append(a);a.select();ok=document.execCommand('copy');a.remove()}b.textContent=ok?'Скопійовано':'Не вдалося';clearTimeout(this.ct);this.ct=setTimeout(()=>{b.textContent=was},1800)}
  /* чистий аркуш для друку: окрема таблиця в кінці body, решту сторінки ховає правило друку в kosht.css */
  sheet(){const T=this.total(),own=this.ids.some(id=>this.lvl(id)!==this.lv);let s=`<h1>Кошторис квартири</h1><p>Рівень «${LN[this.lv].toLowerCase()}»${own?', частину позицій вибрано окремо':''}. Ціни на ${this._d()}, гривні.</p><table><thead><tr><th>Поз.</th><th>Назва</th><th>К-сть</th><th>Схожий товар і магазин</th><th>Матеріали</th><th>Роботи</th><th>Разом</th></tr></thead>`;
    for(const r in RM){const a=T.rows.filter(x=>x.room===r&&x.on&&x.sum);if(!a.length)continue;const z=f=>grn(a.reduce((q,x)=>q+x[f],0));
      s+=`<tbody><tr class="r"><th colspan="4">${RM[r]}</th><td>${z('mat')}</td><td>${z('work')}</td><td>${z('sum')}</td></tr>${a.map(x=>{const g=this._thing(x);return `<tr><td>${x.pos}</td><td>${h(x.name)}</td><td>${this._q(x.id)}</td><td>${g?nb(g.name+', '+g.shop):''}</td><td>${grn(x.mat)}</td><td>${x.work?grn(x.work):''}</td><td>${x.approx?'≈'+E:''}${grn(x.sum)}</td></tr>`}).join('')}</tbody>`}
    return s+`<tbody><tr class="r"><th colspan="4">Уся квартира</th><td>${grn(T.mat)}</td><td>${grn(T.work)}</td><td>${grn(T.sum)}</td></tr></tbody></table><p>${h(this._note())}</p>`}
  print(){document.querySelector('.ks-pr')?.remove();const d=document.createElement('div'),R=document.documentElement.classList;d.className='ks-pr';d.innerHTML=this.sheet();document.body.append(d);R.add('ks-prn');addEventListener('afterprint',()=>setTimeout(()=>{d.remove();R.remove('ks-prn')},1500),{once:true});window.print()}
}
