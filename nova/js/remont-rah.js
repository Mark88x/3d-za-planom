/* remont-rah.js: рахунок ремонту за розмірами людини. Сторінки не торкається, тому перевіряється в Node (S/remont/test.mjs).
   Ціни, котли, витрати й запас беруться з i/kosht.json, формули ті самі, що в js/kosht.js. Різниця одна: однакові товари з різних
   кімнат складаються разом і лише тоді округлюються до цілих пачок, бо в магазин ідуть один раз. count(…, {okremo:true}) рахує точно як kosht.js. */
const E='\u00a0';
export const LV=['Економ','Середній','Дорожчий'];
export const KIND={living:'Вітальня',kitchen:'Кухня',bed:'Спальня',kid:'Дитяча',hall:'Хол',bath:'Санвузол',balcony:'Балкон'};
const r2=v=>Math.round(v*100)/100,at=(o,lv)=>o.length===1?o[0]:o[lv],up=v=>Math.ceil(v-1e-6);

/* ——— джерела: усе, на що спираються строки, паузи й заборони. Прочитано 23.12.2026 ——— */
const HK=n=>`https://datasheets.tdx.henkel.com/CERESIT-${n}-uk_UA.pdf`;
export const SRC={
  n11:{n:'ДСТУ Б Д.2.2-11:2012, норми праці на підлоги',u:'https://dnaop.com/html/60640/doc-%D0%94%D0%A1%D0%A2%D0%A3_%D0%91_%D0%94.2.2-11_2012'},
  n15:{n:'ДСТУ Б Д.2.2-15:2012, норми праці на оздоблення',u:'https://dnaop.com/html/60207_1.html'},
  n10:{n:'ДСТУ Б Д.2.2-10:2012, норми праці на двері',u:'https://dnaop.com/html/61030_12.html'},
  cn68:{n:'Ceresit CN 68, технічний опис',u:HK('CN-68')},cr65:{n:'Ceresit CR 65, технічний опис',u:HK('CR-65')},cl51:{n:'Ceresit CL 51, технічний опис',u:HK('CL-51')},
  ce40:{n:'Ceresit CE 40, технічний опис',u:HK('CE-40')},cm11:{n:'Ceresit CM 11, технічний опис',u:HK('CM-11')},ct29:{n:'Ceresit CT 29, технічний опис',u:HK('CT-29')},
  kast:{n:'Kastamonu, інструкція з укладання ламінату',u:'https://www.kastamonuentegre.com/uploads/2023/02/9-instruktsiya-z-ukladannya-ta-ekspluatatsii-ua-1.pdf'},
  p76:{n:'Правила утримання жилих будинків, № 76',u:'https://zakon.rada.gov.ua/laws/show/z0927-05'},
  gaz:{n:'Правила безпеки систем газопостачання',u:'https://zakon.rada.gov.ua/laws/show/z0674-15'},
  voda:{n:'Правила надання послуг з водопостачання, № 690',u:'https://zakon.rada.gov.ua/laws/show/690-2019-%D0%BF'},
  el:{n:'Правила роздрібного ринку електроенергії',u:'https://zakon.rada.gov.ua/laws/show/v0312874-18'},
  or:{n:'OrendaShop, Львів, ціни оренди',u:'https://orendashop.lviv.ua/katalog-tovariv'}
};
/* сторінки товарів, на яких написано строки: ключ товару в kosht.json */
export const good=(D,k)=>({n:D.goods[k].name,u:D.goods[k].url});

/* ——— види робіт ——— s складність: 0 легко, 1 треба навчитись, 2 краще не братись (це наша оцінка, тому завжди з причиною) */
export const WORK={
  sht:{n:'Штукатурка стін',a:'Стіни вирівнюють по маяках',s:2,w:'Криву стіну видно під плиткою й за кухнею, а переробити можна лише зубилом.',t:['mix','laz','pravylo','shpat'],src:['n15']},
  scr:{n:'Стяжка підлоги',a:'Шумоізоляція й 5 см стяжки',s:2,w:'',t:['mix','laz','pravylo'],src:['n11']},
  gkl:{n:'Стеля з гіпсокартону',a:'Каркас, листи, короб у санвузлі',s:1,w:'Лист важить 22 кг, і тримати його треба над головою. Удвох або з підйомником.',t:['laz','perf','shur','lift'],src:['n15']},
  hyd:{n:'Гідроізоляція санвузла',a:'Підлога й стіни біля ванни, у два шари',s:1,w:'Наносити просто, але пропущений кут стане плямою на стелі сусідів.',t:['mix','valyk'],src:['n11']},
  til:{n:'Плитка',a:'Підлога й стіни санвузла, фартух, шви',s:2,w:'Рівні шви й підрізка на кутах приходять із досвідом, а зіпсовану плитку не повернеш.',t:['plr','mix','laz','greb'],src:['n11','n15','cm11']},
  shp:{n:'Шпаклювання',a:'Ґрунтовка, шпаклівка, шліфування',s:1,w:'Перша стіна вийде гіршою за третю, тому починайте з тієї, де стоятиме шафа. Під час шліфування дуже багато пилу.',t:['mix','shlif','pyl','shpat'],src:['n15']},
  niv:{n:'Рівна підлога під покриття',a:'Самовирівнювальна суміш, 5 мм',s:1,w:'Замішану суміш треба вилити за 20 хвилин, тому один мішає, другий розливає.',t:['mix','rak'],src:['n11','cn68']},
  far:{n:'Фарбування',a:'Стіни й стеля, по два шари',s:0,w:'Помилку перекриває ще один шар. Найдовше клеїти стрічку.',t:['valyk'],src:['n15']},
  mic:{n:'Мікроцемент',a:'Стіни санвузла, де немає плитки',s:2,w:'Рисунок видно весь і одразу, посеред стіни зупинитись не можна.',t:['mix','terka'],src:[]},
  pid:{n:'Покриття підлоги',a:'Ламінат або паркет',s:0,w:'Дошки складаються на замок, клей не потрібен.',t:['tor','lob'],src:['n11','kast']},
  pli:{n:'Плінтуси',a:'',s:0,w:'Важкі лише кути: їх ріжуть під 45°.',t:['tor','perf','shur'],src:['n11']},
  dvr:{n:'Двері',a:'Полотно, коробка, лиштва, ручка',s:1,w:'Якщо коробка стоїть криво хоч на кілька міліметрів, двері самі відчинятимуться.',t:['perf','shur','tor','pina'],src:['n10']},
  san:{n:'Прилади в санвузлі',a:'Ванна, унітаз, умивальник, змішувачі',s:1,w:'Під’єднати до готових виводів можна самому. Після цього добу дивіться, чи сухо в кожному з’єднанні.',t:['perf','shur','kliuch'],src:['voda']},
  kit:{n:'Кухня',a:'Шафи, стільниця, мийка',s:1,w:'Готові шафи збирають за інструкцією. Кухню на замовлення ставить майстерня, спитайте, чи це вже в ціні.',t:['laz','perf','shur','lob'],src:[]},
  sve:{n:'Світильники',a:'До готових виводів у стелі',s:1,w:'Вимкніть автомат і перевірте індикатором, що струму немає. Не впевнені, кличте електрика.',t:['shur','indyk'],src:['el']},
  meb:{n:'Меблі',a:'Диван, ліжко, шафи, стіл',s:0,w:'Шафу-купе збирають удвох і одразу кріплять до стіни.',t:['shur'],src:[]},
  teh:{n:'Техніка',a:'Холодильник, плита, пральна, телевізор',s:0,w:'Електроплиті потрібна окрема лінія від щитка, її робить електрик. Газову під’єднує лише служба з дозволом.',t:[],src:['gaz']}
};
export const WK=Object.keys(WORK);

/* інструмент: r оренда за добу (OrendaShop, Львів), b ціна купівлі й u сторінка товару (Епіцентр), усе на 23.12.2026.
   Порівнюємо самі: якщо оренда на ваші дні дорожча за купівлю, радимо купити. Без цін — ручний дріб'язок, ми його не рахуємо */
const EP=x=>'https://epicentrk.ua/ua/shop/'+x+'.html';
export const TOOL={
  mix:{n:'Міксер для сумішей',r:350,b:2640,u:EP('mplc-mikser-procraft-pmm2000-020009-1eff2c3d-9f01-6f50-b073-ad0e4218b6f6')},
  laz:{n:'Лазерний рівень',r:250,b:2371.6,u:EP('uroven-lazernyy-protester-5-liniy-1h-4v-krasnyy-luch-ll605r')},
  perf:{n:'Перфоратор',r:350,b:2499,u:EP('mplc-perforator-elektricnij-daewoo-dah-920-1edad3ef-2dc4-6326-930e-9f2639d313d6')},
  shur:{n:'Шуруповерт',r:350,b:1599,u:EP('shurupovert-udarnyi-akumuliatornyi-expert-in-lxf12')},
  tor:{n:'Торцювальна пила',r:500,b:5745,u:EP('mplc-torcuval-na-pila-procraft-pgs215-disk-210-mm-1f1bdc64-ad99-6006-8835-8991314877bd')},
  lob:{n:'Лобзик',r:300,b:1038.4,u:EP('mplc-lobzik-elektricnij-eltos-le-65-1f0d9191-e276-61ba-b07d-4b6401e361fc')},
  plr:{n:'Плиткоріз',r:400,b:2193.8,u:EP('plitkorez-elektricheskiy-baumaster-tc-9816l')},
  lift:{n:'Підйомник для гіпсокартону',r:350,k:.45/*лише поки кріплять листи: 15-66-1 від усієї норми*/},
  shlif:{n:'Шліфмашина для стін',r:350,b:2990,u:EP('mplc-slifuval-na-masina-dla-stin-machtz-mds-1895-180-mm-1ef8d645-69d2-6e6e-b4fc-230a534fa8e8')},
  pyl:{n:'Будівельний пилосос',r:400,b:2050,u:EP('mplc-pilosos-promislovij-boxer-bx-8021-1500-vt-20-l-14-kpa-dla-zoli-budivel-nogo-pilu-z-funkcieu-viduvanna-36611538-1f1a8c2d-d52e-648c-927a-d7c45d0c0d6f')},
  pravylo:{n:'Правило 2 м',b:601,u:EP('pravilo-trapetsievidnoe-brovarskoy-alyuminievyy-zavod-pb-2-m-pb-200-9')},
  valyk:{n:'Валики, пензель, ванночка, малярна стрічка'},greb:{n:'Гребінка, хрестики, гумовий шпатель'},shpat:{n:'Два шпателі, сітка для шліфування, респіратор'},
  rak:{n:'Ракля, голчастий валик, відро'},terka:{n:'Гладка металева терка'},pina:{n:'Монтажна піна, клини, рівень'},kliuch:{n:'Розвідні ключі, фум-стрічка, силікон'},indyk:{n:'Індикатор напруги, клеми'}
};

/* ——— норми праці, люд.-год на одиницю ——— з таблиць ДСТУ Б Д.2.2; у коментарі номер норми. Шпаклювання = поліпшене фарбування мінус просте */
export const NORM={scr:1.0674/*11-11-3, 50 мм*/,scr6:1.0674,niv:.637/*11-11-13*/,lam:.7636/*11-38-2*/,pli:.1224/*11-42-2*/,tif:1.556/*11-29-1*/,tis:2.3457/*15-25-1*/,kab:2.8127/*15-25-3*/,moz:2.8127,zat:0/*у нормі плитки*/,
  hyd:.4201/*11-4-5 + 11-4-6*/,sht:1.1242/*15-46-6*/,far:.2277/*15-179-1*/,fac:.2541/*15-179-2*/,shp:.4158/*15-179-3 мінус 15-179-1*/,shc:.5544/*15-179-4 мінус 15-179-2*/,gru:0/*у нормі шпаклювання*/,gkl:3.0069/*15-64-1 + 15-66-1*/,dvm:5.22/*10-28-5*/,dvv:5.22};

/* ——— кімнати ——— a довжина, b ширина, h висота; win [[ш,в,до підлоги]], dv [[ш,в,вид]] вид 1 нові, 2 вхідні, 0 лише отвір; pr [[ш,в]] прохід без дверей
   fl/wl/ce вибір матеріалу ('' за рівнем, 'no' не роблю), kt довжина кухонного ряду, sv світильників (null — порахувати) */
export const room=(t,a,b,o={})=>({t,n:o.n||KIND[t],a,b,h:o.h||2.7,win:o.win||[],dv:o.dv||[],pr:o.pr||[],fl:o.fl||'',wl:o.wl||'',ce:o.ce||'',kt:o.kt??0,sv:o.sv??null,ap:o.ap?1:0});
/* квартира-зразок із сторінки «Квартира»: розміри й отвори ті самі, тому площі стін сходяться з i/objects.json до сотих */
export const zrazok=()=>[
  room('living',5,4,{n:'Кухня-вітальня',win:[[2.7,2.33,1]],dv:[[.8,2.08,1]],pr:[[2.5,2.7]],kt:2.08,sv:7}),
  room('bed',4.2,3.28,{win:[[1.8,1.58,0]],dv:[[.8,2.08,0]],sv:2}),
  room('bath',3.28,2.08,{dv:[[.75,2.08,1]],sv:8}),
  room('hall',4,1.28,{dv:[[.75,2.08,0],[.95,2.08,2]],pr:[[2.5,2.7]],sv:2})];
/* швидкий старт: частки площі — наш поділ, а не план; тому кімнати позначено як приблизні */
const PART={1:[['bed',.42,'Кімната'],['kitchen',.25],['bath',.11],['hall',.16],['balcony',.06]],2:[['living',.31],['bed',.24],['kitchen',.18],['bath',.08],['hall',.14],['balcony',.05]],
  3:[['living',.26],['bed',.19],['kid',.16],['kitchen',.14],['bath',.07],['hall',.14],['balcony',.04]],4:[['living',.23],['bed',.16],['kid',.13],['kid',.12,'Дитяча 2'],['kitchen',.12],['bath',.06],['hall',.14],['balcony',.04]]};
const ASP={living:1.3,kitchen:1.25,bed:1.3,kid:1.25,hall:2.6,bath:1.35,balcony:2.8};
export function shvydko(A,k,h=2.7){return PART[k].map(([t,p,n])=>{const F=A*p,b=Math.max(.5,r2(Math.sqrt(F/ASP[t]))),a=r2(F/b),o={n,h,ap:1};
  if(t==='balcony'){o.fl='til';o.wl=o.ce='no'}
  if(['living','kitchen','bed','kid'].includes(t)){o.win=[[1.5,1.5,0]];o.dv=[[.8,2.05,1]]}
  if(t==='bath')o.dv=[[.75,2.05,1]];
  if(t==='kitchen')o.kt=r2(Math.min(a,3));
  if(t==='hall'){const d=PART[k].filter(x=>x[0]!=='hall'&&x[0]!=='balcony').map(x=>[x[0]==='bath'?.75:.8,2.05,0]);o.dv=[...d,[.95,2.05,2]]}
  return room(t,a,b,o)})}

export function geo(r){const F=r.a*r.b,P=2*(r.a+r.b),s=L=>L.reduce((q,[w,h])=>q+w*h,0),op=s(r.win)+s(r.dv)+s(r.pr),W=Math.max(0,P*r.h-op);
  const gap=[...r.dv,...r.pr].reduce((q,x)=>q+x[0],0)+r.win.reduce((q,x)=>q+(x[2]?x[0]:0),0);
  return {F,P,W,op,full:P*r.h,pli:Math.max(0,P-gap),tz:r.t==='bath'?Math.min(W,(Math.min(r.a,r.b)+1.54)*r.h):0}}

/* що можна покласти: назва береться з товару; fits — де це доречно */
export const FLOOR={la1:0,la2:1,la3:2,til1:0,til2:1,til3:2};export const WALL={pa1:0,pa2:1,pa3:2};
export const wet=r=>r.t==='bath';

/* до якого виду робіт належить рядок із kosht.json */
const JW={scr:'scr',scr6:'scr',niv:'niv',lam:'pid',yal:'pid',par:'pid',pli:'pli',sht:'sht',gru:'shp',shp:'shp',shc:'shp',far:'far',fac:'far',gkl:'gkl',ins:'gkl',tif:'til',tis:'til',kab:'til',moz:'til',zat:'til',hyd:'hyd',mic:'mic',dvm:'dvr',dvv:'dvr',rei:'mic'};
const PW={scr:'scr',zvu:'scr',niv:'niv',pla:'sht',plc:'sht',shp:'shp',gru:'shp',fst:'far',fak:'far',fce:'far',gid:'hyd',gkp:'til',fug:'til'};
const NW=n=>/^Гіпсокартон|^Вологостійкий|^Профіль/.test(n)?'gkl':/^Керамограніт|^Мозаїка|^Плита/.test(n)?'til':/^Мікроцемент/.test(n)?'mic':n==='Плінтус'?'pli':'pid';
const wk=(l,d)=>d||(l.p?PW[l.p]:l.j?JW[Array.isArray(l.j)?l.j.find(Boolean):l.j]:NW(l.n));

const BATH=[90,92,93,94,98,99,100,101,104];      // прилади санвузла з kosht.json
export const MEB={living:[1,3,4,7,10],kitchen:[32,33],bed:[60,63,66,67],kid:[66,67],hall:[50,51,52],bath:[],balcony:[]};
export const TEH={living:[11],kitchen:[30,26,27,24],bed:[],kid:[],hall:[],bath:[97],balcony:[]};

/* список рядків для рахунку: {l рядок із kosht.json, q кількість, lv рівень, w вид робіт, r номер кімнати, n предмет} */
export function items(S,D){const out=[],I=D.items,lv=S.lv,on=S.on;
  const put=(id,q,r,o={})=>{for(const l of I[id].L){let L=l,w=wk(l,o.w),v=lv;if(o.skip&&o.skip(l))continue;if(o.w2&&(l.p==='gru'||l.j==='gru'))w=o.w2;if(on[w]===0)continue;
    if(o.mlv!=null&&(w==='pid'||w==='til'||l.p==='fst'))v=o.mlv;if(o.fix&&!l.p&&!l.j)L={...l,...o.fix(l)};out.push({l:L,q:L.q??q,lv:v,w,r,id})}};
  S.rooms.forEach((r,i)=>{const g=geo(r),tile=/^til/.test(r.fl)||(!r.fl&&wet(r));
    if(r.fl!=='no'&&g.F){
      if(tile)put(108,g.F,i,{mlv:FLOOR[r.fl]??lv,skip:l=>!wet(r)&&(l.p==='gid'||l.j==='hyd')||r.t==='balcony'&&(l.p==='scr'||l.p==='zvu'||l.j==='scr6')});
      else put(40,g.F,i,{mlv:FLOOR[r.fl]??lv});
      if(!tile&&g.pli)put(43,g.pli,i)}
    if(r.wl!=='no'&&g.W){
      if(wet(r)||r.wl==='til'){const t=wet(r)&&r.wl!=='til'?g.tz:g.W;put(110,t,i,{skip:l=>!wet(r)&&(l.p==='gid'||l.j==='hyd')});if(g.W-t>.005)put(109,g.W-t,i,{w2:'mic'})}
      else put(41,g.W,i,{mlv:WALL[r.wl]})}
    if(r.ce!=='no'&&g.F)put(wet(r)?111:42,g.F,i,{fix:l=>l.q!=null&&{q:g.P}});
    for(const d of r.dv)if(d[2])put(d[2]===2?47:45,1,i,{w:'dvr',skip:()=>d[2]===2&&!on.vh});
    if(wet(r)){for(const id of BATH)if(S.san[id]!==0)put(id,1,i,{w:'san'});
      if(S.san[104]!==0)put(103,.92,i);if(S.san[90]!==0)put(91,1.46,i)}
    if(r.kt>0){const k=r.kt;for(const id of [20,21,23])put(id,1,i,{w:'kit',fix:l=>({q:id===21?r2(k+.9):k})});
      for(const o of out)if(o.r===i&&o.w==='kit'&&o.l.j&&o.q===4)o.q=Math.max(1,Math.round(k/.52));
      put(28,1,i,{w:'kit'});put(29,1,i,{w:'kit'});
      put(22,1,i,{w:'til',fix:l=>({q:r2(k*.565),o:l.o.map(x=>x&&x.b?{...x,b:r2(k+.01)}:x)})});
      for(const o of out)if(o.r===i&&o.w==='til'&&o.l.j==='tis'&&o.q===1)o.q=r2(k*.565)}
    const n=svit(r);if(n)put(wet(r)?107:17,n,i,{w:'sve'});
    for(const id of MEB[r.t].concat(r.t==='living'&&r.kt>0?MEB.kitchen:[]))put(id,{33:4,63:2}[id]||1,i,{w:'meb'});
    for(const id of TEH[r.t].concat(r.t==='living'&&r.kt>0?TEH.kitchen:[]))put(id,1,i,{w:'teh'})});
  return out}
export const svit=r=>r.t==='balcony'||r.ce==='no'?0:r.sv??Math.max(1,Math.round(r.a*r.b/2.9));

/* ——— рахунок ——— вертає покупки (одна на товар), роботи й розклад по видах робіт */
export function count(L,D,{okremo=false}={}){const B={},J={};
  L.forEach((x,i)=>{const {l,q,lv,w,r}=x;
    if(l.j){const k=Array.isArray(l.j)?l.j[lv]:l.j;if(!k)return;const z=J[w+'|'+k+(okremo?'|'+i:'')]??={k,w,q:0,s:0};z.q+=q*(l.f||1);z.r=r;return}
    let key,b;
    if(l.p){const P=D.pools[l.p],[g,pk,k]=at(P.o,lv);key='p|'+l.p+'|'+g;b=B[key]??={g,pk,n0:P.n,u:P.u,pu:P.pu,p:D.goods[g].price,need:0,by:[],pool:1};const u=q*(l.f||1)*k;b.need+=u;b.by.push([w,r,u]);return}
    const o=at(l.o,lv);if(!o)return;const g=o.g,G=D.goods[g],k=o.k||(o.w?1:0);
    if(o.b){key='b|'+g+'|'+o.b;b=B[key+(okremo?'|'+i:'')]??={g,pk:0,n0:l.n,u:o.bu||'шт',p:G.price,need:0,by:[]};b.need+=o.b;b.by.push([w,r,o.b]);return}
    key=(k?'k|'+g+'|'+k+(o.m?'m':''):'q|'+g)+(okremo?'|'+i:'');
    b=B[key]??={g,pk:k,n0:l.n,u:l.u||(l.q!=null&&!o.k?'шт':''),pu:o.pu,p:o.m?k*G.price:G.price,need:0,by:[]};const u=q*(o.c||1)*(1+(o.w||0));b.need+=u;b.by.push([w,r,u]);if(!b.u&&o.w)b.u='м²'});
  const buy=[],W=Object.fromEntries(WK.map(k=>[k,{mat:0,work:0,jobs:[]}])),R={};
  for(const k in B){const b=B[k];if(b.need<=0)continue;b.key=k;b.n=b.pk?up(b.need/b.pk):r2(b.need);b.s=Math.round(b.n*b.p);const G=D.goods[b.g];b.shop=G.shop;b.name=G.name;b.url=G.url;b.approx=G.approx;b.w=b.by[0][0];
    let a=0,z=0;for(const [w,r,u] of b.by){a+=u;const t=Math.round(b.s*a/b.need);W[w].mat+=t-z;(R[r]??={mat:0,work:0}).mat+=t-z;z=t}buy.push(b)}
  for(const k in J){const j=J[k],w=D.works[j.k];j.s=Math.round(j.q*w.price);j.n=w.name;j.u=w.unit;j.p=w.price;j.url=w.url;j.range=w.range;W[j.w].work+=j.s;W[j.w].jobs.push(j)}
  for(const x of L)if(x.l.j){const k=Array.isArray(x.l.j)?x.l.j[x.lv]:x.l.j;if(k)(R[x.r]??={mat:0,work:0}).work+=x.q*(x.l.f||1)*D.works[k].price}
  const sum=f=>WK.reduce((q,k)=>q+W[k][f],0);return {buy,W,R,mat:sum('mat'),work:sum('work')}}

/* ——— години ——— норма × кількість. Де норми немає, ділимо розцінку на середню ціну години з тих робіт цього рахунку, де норма є */
export function hours(C,D){let s=0,t=0;for(const w of WK)for(const j of C.W[w].jobs)if(NORM[j.k]>0){s+=j.s;t+=NORM[j.k]*j.q}const rate=t?s/t:450,H={};
  for(const w of WK){let h=0,x=0;for(const j of C.W[w].jobs){const n=NORM[j.k];if(n===undefined){h+=j.s/rate;x+=j.s/rate}else h+=n*j.q}H[w]={h,est:x>h/2}}
  return {H,rate}}

/* ——— порядок ——— d від кого залежить, p пауза після роботи (дні), s коротко чому, src звідки */
export function etapy(S,D){const L=S.lv,g=k=>good(D,k);return [
  {w:'sht',d:[],p:7,why:'Цементній штукатурці перед плиткою дають 7 діб. Для гіпсової виробник строку на сторінці товару не пише, тому беремо стільки ж.',src:[g('gk3')]},
  {w:'scr',d:['sht!'],p:28,why:L===1?'Ґрунт під рівну підлогу має бути не молодшим за 28 діб. Для цієї стяжки виробник дозволяє плитку через 7 діб, а ламінат через 14, тож з ним можна й раніше.':'Повну міцність стяжка набирає через 28 діб, стільки ж вимагають виробники рівної підлоги й гідроізоляції.',src:[SRC.cn68,g(L===1?'sc2':'sc3')]},
  {w:'gkl',d:['sht!','scr+7'],p:0,why:'',src:[]},
  {w:'hyd',d:['sht','scr','gkl'],p:L===2?1:7,why:L===2?'Мастика CL 51: плитку можна через 16 годин після другого шару.':'Суміш CR 65: плитку можна через 7 діб.',src:[L===2?SRC.cl51:SRC.cr65]},
  {w:'til',d:['hyd','sht','scr','gkl'],p:1,why:'Шви затирають через добу після укладання, ходити по плитці можна ще через добу.',src:[SRC.cm11,SRC.ce40]},
  {w:'shp',d:['sht','gkl'],p:1,why:'Фарбувати по шпаклівці можна через 24 години.',src:[SRC.ct29]},
  {w:'niv',d:['scr','shp!'],p:7,why:'Ламінат і паркет на цю суміш кладуть через 7 діб, плитку через 3.',src:[g('le25')]},
  {w:'far',d:['shp','til!','gkl'],p:3,why:L===1?'Фарба висихає повністю за 72 години. Між шарами 4 години.':'Беремо 72 години на повне висихання, як у фарби Dufa.',src:[g('pa2')]},
  {w:'mic',d:['til','gkl','sht'],p:1,why:'Повне висихання 24 години.',src:[g('mc1')]},
  {w:'pid',d:['niv','far','scr'],p:0,why:'Закриті пачки ламінату занесіть у кімнату за 48 годин до початку.',src:[SRC.kast]},
  {w:'pli',d:['pid','far'],p:0,why:'',src:[]},{w:'dvr',d:['pid','far','shp'],p:0,why:'',src:[]},
  {w:'san',d:['til','mic','far'],p:0,why:'',src:[]},{w:'kit',d:['far','pid','til'],p:0,why:'',src:[]},{w:'sve',d:['far','gkl'],p:0,why:'',src:[]},
  {w:'teh',d:['kit','san'],p:0,why:'',src:[]},{w:'meb',d:['pid','pli','dvr','far'],p:0,why:'',src:[]}]}

/* розклад: дві пари рук — бригада й ви. Кожна робить одну роботу за раз; висихання може йти паралельно з іншою роботою.
   Календар: дні від понеділка першого тижня. Бригада пн–пт, ви — у вихідні або щодня, як вибрали */
export function rozklad(S,D,C,H,who){const E0=etapy(S,D).filter(e=>C.W[e.w].mat||C.W[e.w].work),done={},free={0:0,1:0},hasD=new Set(E0.map(e=>e.w)),out=[],me=S.me||{},ok=[d=>d%7<5,d=>me.day||d%7>=5];
  const left=[...E0];
  while(left.length){let best=null;
    for(const e of left){if(!e.d.every(x=>{const k=x.slice(0,3);return !hasD.has(k)||done[k]}))continue;const c=who?who[e.w]?1:0:0;let s=free[c];
      for(const x of e.d){const k=x.slice(0,3),z=done[k];if(!z)continue;s=Math.max(s,x[3]==='!'?z.e:x[3]==='+'?z.e+ +x.slice(4):z.e+z.p)}
      while(!ok[c](s))s++;if(!best||s<best.s)best={e,s,c}}
    const {e,s,c}=best,h=H[e.w].h*(c?me.sp||2:1),n=Math.max(1,up(h/(8*(c?me.ppl||1:2))));let d=s,k=0,days=[];while(k<n){if(ok[c](d)){days.push(d);k++}d++}
    const z={...e,s,e:d,c,h,n,days};done[e.w]=z;free[c]=d;out.push(z);left.splice(left.indexOf(e),1)}
  const end=out.reduce((q,x)=>Math.max(q,x.e),0);return {list:out,end,weeks:Math.ceil(end/7)}}

/* інструмент для робіт, які людина бере на себе: скільки діб оренди */
export function tools(H,who,me={}){const T={};for(const w of WK)if(who[w]&&H[w].h)for(const t of WORK[w].t){if(t==='lift'&&me.ppl>1)continue;const z=T[t]??={k:t,d:0,w:[]};z.w.push(w);z.d+=Math.max(1,up(H[w].h*(TOOL[t].k||1)*(me.sp||2)/(8*(me.ppl||1))))}
  return Object.values(T).map(z=>{const t=TOOL[z.k],o=t.r?t.r*z.d:Infinity,b=t.b||Infinity,m=Math.min(o,b);return {...z,...t,rent:o<b,s:m<Infinity?Math.round(m):0}}).sort((a,b)=>b.s-a.s)}
/* складність залежить від матеріалу: дошка на замку й паркет на клею — різні речі */
export function skl(w,C){if(w==='pid'){const k=C.W.pid.jobs.map(j=>j.k);if(k.includes('par'))return [2,'Паркет клеять на підлогу назавжди: дошку, покладену криво, вже не знімеш.'];if(k.includes('yal'))return [1,'Ялинка починається з середини кімнати. Якщо перший ряд піде криво, далі розійдеться все.']}
  if(w==='scr'){const m=C.buy.filter(b=>b.pool&&/^sc/.test(b.g)).reduce((q,b)=>q+b.n*b.pk,0);return [2,`Це ${fmt(m/1000,1)} т суміші, яку треба підняти в квартиру, замішати й розрівняти за раз у кожній кімнаті.`]}return [WORK[w].s,WORK[w].w]}

/* ——— перевірка чисел людськими словами ——— */
export function check(r){const e=[],x=(k,v,lo,hi,t)=>{if(!(v>0))e.push([k,`${t}: впишіть число більше за нуль.`]);else if(v>hi){const s=v>=100&&v/100>=lo&&v/100<=hi?v/100:v/10>=lo&&v/10<=hi?v/10:0;e.push([k,`${t} ${fmt(v)} м, це забагато для квартири.${s?` Мабуть, ${fmt(s)} м?`:''}`,s])}else if(v<lo)e.push([k,`${t} ${fmt(v)} м, це замало. Перевірте кому.`])};
  x('a',r.a,.5,20,'Довжина');x('b',r.b,.5,20,'Ширина');x('h',r.h,2,5,'Висота');if(!e.length){const g=geo(r),O=[...r.win,...r.dv,...r.pr];if(O.some(o=>!(o[0]>0&&o[1]>0)))e.push(['win','Розмір вікна чи дверей має бути більший за нуль.']);else if(O.some(o=>o[0]>Math.max(r.a,r.b)+.001))e.push(['win','Вікно чи двері ширші за стіну. Перевірте розмір.']);else if(g.op>=g.full)e.push(['win','Вікна й двері більші за самі стіни. Перевірте їхні розміри.']);else if(O.some(o=>o[1]>r.h+.001))e.push(['win','Отвір вищий за стелю. Перевірте висоту.'])}return e}
export const fmt=(v,d=2)=>String(+(+v).toFixed(d)).replace('.',',').replace(/^\d{4,}/,x=>x.replace(/\B(?=(\d{3})+$)/g,E));
export const LIST=[90,92,93,94,98,99,100,101,104];
