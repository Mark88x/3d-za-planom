// Заклади навколо: категорії з іконками, людські назви («Нова пошта №12», «Зупинка Наукова»), списки за часом пішки.
// Урни, шлагбауми, хвіртки й стовпчики з карти сюди не потрапляють. Безіменний заклад дістає назву свого виду, а не порожнє місце.
// Об'єкт закладу створюється один раз і живе разом із G: дописались плитки — додались лише нові, старі ті самі (на них тримається пам'ять про вхід у route.js).
import {Slice} from './geo.js';
export const CAT=[
  {id:'market',n:'Супермаркет',many:'Супермаркети',d:'M3 5h2l2.500 10h10L20 8H6.500M9 19h.01M16 19h.01'},
  {id:'grocery',n:'Продукти',many:'Продуктові крамниці',d:'M6 8h12l1 12H5zM9 8a3 3 0 0 1 6 0'},
  {id:'bazaar',n:'Ринок',many:'Ринки',d:'M4 9l2-5h12l2 5M4 9a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0A2.700 2.700 0 0 0 20 9M6 13v7h12v-7'},
  {id:'mall',n:'Торговий центр',many:'Торгові центри',d:'M3 20V9l9-5 9 5v11zM9 20v-6h6v6M8 10.500h8'},
  {id:'pharm',n:'Аптека',many:'Аптеки',d:'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z'},
  {id:'kinder',n:'Садочок',many:'Садочки',d:'M12 4v3M8 10h8M6.500 14h11M5 18h14'},
  {id:'school',n:'Школа',many:'Школи',d:'M12 7C10 5 7 5 4 5.500v12c3-.5 6-.5 8 1.500 2-2 5-2 8-1.500v-12C17 5 14 5 12 7zM12 7v12'},
  {id:'uni',n:'Університет або коледж',many:'Університети й коледжі',d:'M2 10l10-5 10 5-10 5zM6 12v5c3 3 9 3 12 0v-5'},
  {id:'hosp',n:'Лікарня, поліклініка',many:'Лікарні й медичні центри',d:'M5 4h14v16H5zM9 8v8M15 8v8M9 12h6'},
  {id:'dent',n:'Стоматологія',many:'Стоматології',d:'M8 4c2 0 2.500 1 4 1s2-1 4-1c3 0 4 3 3 6-.5 2-1.500 3-2 6-.4 2-.7 4-2 4s-1.500-5-3-5-1.700 5-3 5-1.600-2-2-4c-.5-3-1.500-4-2-6-1-3 0-6 3-6z'},
  {id:'bus',n:'Зупинка автобуса',many:'Зупинки автобусів і тролейбусів',d:'M5 5h14v11H5zM5 11h14M8 16v3M16 16v3'},
  {id:'tram',n:'Зупинка трамвая',many:'Зупинки трамваїв',d:'M7 6h10v11H7zM7 12h10M12 6V3M9 3h6M9 17l-2 4M15 17l2 4'},
  {id:'metro',n:'Метро',many:'Станції метро',d:'M3 18h5M16 18h5M5 18L8.500 6 12 14l3.500-8L19 18'},
  {id:'rail',n:'Вокзал, станція',many:'Вокзали й станції',d:'M8 3v18M16 3v18M8 7h8M8 12h8M8 17h8'},
  {id:'park',n:'Парк',many:'Парки',d:'M12 21v-7M12 14c-5 0-6-4-4-6 0-4 8-4 8 0 2 2 1 6-4 6z'},
  {id:'play',n:'Майданчик',many:'Дитячі й спортивні майданчики',d:'M4 20L8 4h8l4 16M11 4v9M14 4v9M10 13h5'},
  {id:'sport',n:'Спортзал, басейн',many:'Спортзали, басейни, стадіони',d:'M3 12h18M6 8v8M18 8v8'},
  {id:'post',n:'Пошта',many:'Поштові відділення',d:'M3 6h18v12H3zM3 7l9 7 9-7'},
  {id:'parcel',n:'Поштомат',many:'Поштомати',d:'M4 4h16v16H4zM4 9.300h16M4 14.600h16M12 4v16'},
  {id:'cafe',n:'Кафе, ресторан',many:'Кафе й ресторани',d:'M5 8h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 9h2a2 2 0 0 1 0 5h-2'},
  {id:'bank',n:'Банк, банкомат',many:'Банки й банкомати',d:'M3 9l9-5 9 5zM6 9v8M10 9v8M14 9v8M18 9v8M3 20h18'},
  {id:'hair',n:'Перукарня, салон',many:'Перукарні й салони краси',d:'M6 8a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM6 21a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 7l12 11M8 17L20 6'},
  {id:'fuel',n:'Заправка',many:'Заправки',d:'M5 20V5h9v15M3.500 20h12M7.500 8h4v3h-4zM14 11h3v6a1.500 1.500 0 0 0 3 0V9l-3-3'},
  {id:'charge',n:'Зарядка для авто',many:'Зарядки для електромобілів',d:'M13 3L6 13h5l-1 8 8-11h-5z'},
  {id:'church',n:'Церква',many:'Церкви й храми',d:'M12 2v6M10 4.500h4M6 21v-8l6-5 6 5v8zM10.500 21v-4h3v4'},
  {id:'vet',n:'Ветеринар',many:'Ветеринарні клініки',d:'M12 12c-3 0-5.500 3-5.500 5.300 0 2.200 2.500 2.700 5.500 1.700 3 1 5.500.5 5.500-1.700C17.500 15 15 12 12 12zM5.500 10.500v1M9.500 6.500v1M14.500 6.500v1M18.500 10.500v1'},
  {id:'culture',n:'Культура й гуртки',many:'Бібліотеки, театри, гуртки',d:'M9 17.500V6l10-2v11.500M9 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 15.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z'},
  {id:'service',n:'Послуги поруч',many:'Ремонт, хімчистка, автосервіс',d:'M14.500 6a4 4 0 0 1 5-2.800L17 5.700 18.300 7l2.500-2.500a4 4 0 0 1-5 5.200L8 17.500a2 2 0 1 1-2.900-2.900l7.700-7.700'},
  {id:'shop',n:'Інший магазин',many:'Інші магазини',d:'M3 11.500V4h7.500l10 10-7.500 7.500zM7.500 8.200h.01'}];
const W=s=>s.split(' '),C=new Map(),put=(c,s)=>{for(const k of W(s))C.set(k,c)};
put('market','supermarket');put('grocery','convenience bakery greengrocer butcher deli confectionery chocolate frozen_food seafood dairy pastry farm food health_food cheese pasta');put('bazaar','marketplace');put('mall','mall department_store');
put('pharm','pharmacy');put('kinder','kindergarten childcare');put('school','school');put('uni','university college');put('hosp','hospital clinic doctors');put('dent','dentist');put('bus','bus_stop');put('tram','tram_stop');put('metro','subway subway_entrance');put('rail','station halt bus_station');
put('park','park dog_park');put('play','playground soccer basketball tennis volleyball table_tennis beachvolleyball multi skateboard athletics fitness fitness_station running');put('sport','sports_centre fitness_centre swimming_pool swimming stadium ice_rink gymnastics yoga boxing judo');
put('post','post_office');put('parcel','parcel_locker');put('cafe','cafe restaurant fast_food food_court bar pub ice_cream biergarten');put('bank','bank atm bureau_de_change');put('hair','hairdresser beauty massage tattoo nails');put('fuel','fuel');put('charge','charging_station');
put('church','christian orthodox jewish muslim place_of_worship');put('vet','veterinary');put('culture','library cinema theatre museum community_centre arts_centre');put('service','dry_cleaning laundry tailor shoe_repair copyshop car_repair car_wash locksmith notary travel_agency photo optician_repair coworking');0;
put('shop','alcohol wine beverages coffee tea tobacco kiosk newsagent clothes shoes bag boutique fabric jewelry watches second_hand sports outdoor bicycle car car_parts tyres motorcycle chemist cosmetics perfumery optician hearing_aids florist garden_centre pet hardware doityourself paint electrical electronics mobile_phone computer hifi appliance furniture bed kitchen carpet curtain interior_decoration houseware lighting toys baby_goods stationery books gift antiques art musical_instrument photo_studio music general variety_store wholesale medical_supply e-cigarette weapons fishing trade frame craft party ticket charity');
const N={convenience:'Продукти',bakery:'Пекарня',greengrocer:'Овочі та фрукти',butcher:'М’ясна крамниця',deli:'Делікатеси',confectionery:'Кондитерська',chocolate:'Шоколад',frozen_food:'Морозиво й заморожені продукти',seafood:'Риба',dairy:'Молочна крамниця',pastry:'Випічка',farm:'Фермерські продукти',supermarket:'Супермаркет',marketplace:'Ринок',mall:'Торговий центр',department_store:'Універмаг',
  pharmacy:'Аптека',kindergarten:'Дитячий садок',childcare:'Дитячий садок',school:'Школа',university:'Університет',college:'Коледж',hospital:'Лікарня',clinic:'Поліклініка',doctors:'Лікар',dentist:'Стоматологія',bus_stop:'Зупинка',tram_stop:'Зупинка трамвая',station:'Станція',halt:'Зупинка електрички',bus_station:'Автостанція',park:'Парк',dog_park:'Майданчик для собак',
  playground:'Дитячий майданчик',soccer:'Футбольне поле',basketball:'Баскетбольний майданчик',tennis:'Тенісний корт',volleyball:'Волейбольний майданчик',beachvolleyball:'Волейбольний майданчик',table_tennis:'Тенісний стіл',multi:'Спортивний майданчик',skateboard:'Скейтпарк',athletics:'Спортивний майданчик',fitness:'Вуличні тренажери',fitness_station:'Вуличні тренажери',running:'Бігова доріжка',
  sports_centre:'Спортивний центр',fitness_centre:'Спортзал',swimming_pool:'Басейн',swimming:'Басейн',stadium:'Стадіон',ice_rink:'Ковзанка',post_office:'Поштове відділення',parcel_locker:'Поштомат',cafe:'Кафе',restaurant:'Ресторан',fast_food:'Швидка їжа',food_court:'Фудкорт',bar:'Бар',pub:'Паб',ice_cream:'Морозиво',biergarten:'Пивний двір',bank:'Банк',atm:'Банкомат',bureau_de_change:'Обмін валют',
  hairdresser:'Перукарня',beauty:'Салон краси',massage:'Масаж',tattoo:'Тату-салон',nails:'Манікюр',fuel:'Заправка',charging_station:'Зарядка для авто',christian:'Церква',orthodox:'Церква',jewish:'Синагога',muslim:'Мечеть',place_of_worship:'Храм',veterinary:'Ветеринарна клініка',library:'Бібліотека',cinema:'Кінотеатр',theatre:'Театр',museum:'Музей',community_centre:'Будинок культури',arts_centre:'Мистецький центр',
  dry_cleaning:'Хімчистка',laundry:'Пральня',tailor:'Ательє',shoe_repair:'Ремонт взуття',copyshop:'Копіцентр',car_repair:'Автосервіс',car_wash:'Автомийка',locksmith:'Виготовлення ключів',notary:'Нотаріус',travel_agency:'Туристична агенція',photo:'Фотопослуги',coworking:'Коворкінг',police:'Поліція',fire_station:'Пожежна частина',townhall:'Адміністрація',courthouse:'Суд',
  alcohol:'Алкогольні напої',wine:'Вино',beverages:'Напої',coffee:'Кава й чай',tea:'Чай',tobacco:'Тютюн',kiosk:'Кіоск',newsagent:'Преса',clothes:'Одяг',shoes:'Взуття',bag:'Сумки',boutique:'Бутик',fabric:'Тканини',jewelry:'Ювелірна крамниця',watches:'Годинники',second_hand:'Секонд-хенд',sports:'Спорттовари',outdoor:'Туристичне спорядження',bicycle:'Велосипеди',car:'Автосалон',car_parts:'Автозапчастини',tyres:'Шини',motorcycle:'Мотоцикли',
  chemist:'Побутова хімія',cosmetics:'Косметика',perfumery:'Парфумерія',optician:'Оптика',hearing_aids:'Слухові апарати',florist:'Квіти',garden_centre:'Садовий центр',pet:'Зоотовари',hardware:'Господарські товари',doityourself:'Будівельні матеріали',paint:'Фарби',electrical:'Електротовари',electronics:'Електроніка',mobile_phone:'Мобільні телефони',computer:'Комп’ютери',hifi:'Аудіотехніка',appliance:'Побутова техніка',
  furniture:'Меблі',bed:'Матраци й ліжка',kitchen:'Кухні',carpet:'Килими',curtain:'Штори',interior_decoration:'Товари для дому',houseware:'Посуд',lighting:'Світильники',toys:'Іграшки',baby_goods:'Дитячі товари',stationery:'Канцтовари',books:'Книгарня',gift:'Подарунки',antiques:'Антикваріат',art:'Художній салон',musical_instrument:'Музичні інструменти',music:'Музична крамниця',wholesale:'Гуртовий магазин',medical_supply:'Медичні товари','e-cigarette':'Вейп-шоп',weapons:'Зброя',fishing:'Рибальські товари',ticket:'Квитки',charity:'Благодійна крамниця',general:'Магазин',variety_store:'Магазин'};
/* алкоголь, тютюн, вейпи, зброю й подібне ні мітками, ні в списках не показуємо */
const BADS=/^(alcohol|wine|tobacco|e-cigarette|weapons|bar|pub|biergarten)$/,BADN=/алкогол|тютюн|горілк|лікеро|вино та|вина світу|винн|наливай|чарк|пив[оа]\b|пивн|пивбар|вейп|кальян|самогон|сигар|vape|hookah|wine|beer|tobacco|цигар|зброя|збройов|секс|казино|лото|ломбард/i;
const OUT=/lift_gate|gate|waste|bollard|bicycle_parking|recycling|parking|toll|barrier/,CLUB=/хореограф|катехит|недільн|автошкол|танц|музичн|мистецт|спортивн|мовн|мов\b|гурт|студі|курс|гірськ|воскресн|dance|school of rock/i;
const num=t=>/№?\s*(\d{1,6})\b/.exec(t)?.[1],clean=t=>t.replace(/[“”„"]([^“”„"]+)[“”„"]/g,'«$1»').replace(/[“”„"]/g,'').replace(/#\s*(?=\d)/g,'№').replace(/№\s+/g,'№').replace(/\s+([,.])/g,'$1').replace(/'/g,'’').replace(/\s{2,}/g,' ').trim();
/* назва так, як її кажуть люди */
export function nameOf(p,cat){
  const raw=clean(p.n||''),n=num(raw),S=N[p.s]||'';
  if(cat=='post'||cat=='parcel'){const np=/нов[аи]\s*[пн]о(шт|ч)|nova\s*po/i.test(raw)||/^поштомат/i.test(raw)&&n>1000,me=/meest|міст/i.test(raw),up=/укрпошт|поштового зв|ukrposhta/i.test(raw);
    if(cat=='parcel')return np?`Поштомат Нової пошти${n?' №'+n:''}`:me?'Поштомат Meest':up?'Поштомат Укрпошти':raw&&!/^поштомат$/i.test(raw)?'Поштомат '+raw.replace(/^поштомат\s*/i,''):'Поштомат';
    return np?`Нова пошта${n?' №'+n:''}`:up?(n?(n.length==5?`Укрпошта ${n}`:`Укрпошта №${n}`):'Укрпошта'):me?`Meest Пошта${n&&n.length<5&&!/кг/.test(raw)?' №'+n:''}`:raw||S}
  if(cat=='bus'||cat=='tram'){if(!raw)return S;const t=raw.replace(/^зупинка\s*/i,'').replace(/^вул\.\s*/i,'вулиця ').replace(/^пл\.\s*/i,'площа ').replace(/^пр(осп)?\.\s*/i,'проспект ').replace(/^ст\.\s*м\.\s*/i,'метро ').replace(/^«(.+)»$/,'$1').replace(/^(Вулиця|Площа|Проспект)\s/,v=>v.toLowerCase());return'Зупинка '+t}
  if(cat=='metro')return raw?'Метро «'+raw.replace(/^(станція\s*)?метро\s*/i,'').replace(/[«»]/g,'')+'»':'Метро';
  if(cat=='rail'&&p.s!='bus_station')return!raw?S:/вокзал|станц|зупин/i.test(raw)?raw:(p.s=='halt'?'Зупинка електрички ':'Станція ')+raw;
  if(cat=='kinder'){if(!raw)return S;const t=raw.replace(/^(ЗДО|ДНЗ|НВК|(дитячий|дошкільний)?\s*(дошкільний|навчальний|підрозділ)?\s*(навчальний|дошкільний)?\s*заклад( дошкільної освіти)?)\s*(?=№|«)/i,'Дитячий садок ').replace(/^ясла-садок\s*(?=№)/i,'Дитячий садок ');return/^№?\d/.test(t)?'Дитячий садок '+t:t}
  if(cat=='school'){if(!raw)return S;const t=raw.replace(/^(середня\s*)?(загальноосвітня|спеціалізована|середня)\s*(середня\s*)?школа/i,'Школа').replace(/^(СЗШ|ЗОШ|СШ)\s*/,'Школа ').replace(/\s*(ЛМР|м\.\s*Львова|м\.\s*Києва)$/,'').replace(/\s*ім\.\s*/,' ім. ');return/^№?\s*\d+$/.test(t)?'Школа '+(t[0]=='№'?t:'№'+t):t}
  if(p.s=='atm'){if(!raw)return S;return/банкомат/i.test(raw)?raw:'Банкомат '+raw.replace(/^privat.*/i,'ПриватБанк').replace(/приват\s*банк/i,'ПриватБанк').replace(/^oschadbank.*/i,'Ощадбанк').replace(/^euronet.*/i,'Euronet').replace(/^(райфайзен).*/i,'Райффайзен').replace(/^(cr[eé]dit agricole)$/i,'Креді Агріколь').replace(/,.*$/,'')}
  if(p.s=='bank'&&raw)return raw.replace(/^privat\s*bank$/i,'ПриватБанк').replace(/приват\s*банк/i,'ПриватБанк').replace(/,\s*відділення.*$/i,'');
  if(cat=='market'||cat=='grocery'){if(/^атб([- ]?маркет)?$/i.test(raw))return'АТБ';if(/^сільпо$/i.test(raw))return'Сільпо'}
  if(cat=='fuel'&&/^(wog|okko|окко|socar|сокар|upg|amic|клo|кло|укрнафта)$/i.test(raw))return'Заправка '+({'сокар':'SOCAR'}[raw.toLowerCase()]||raw);
  if(cat=='bazaar'&&raw&&!/ринок|базар|market/i.test(raw))return`Ринок «${raw.replace(/[«»]/g,'')}»`;
  if(p.s=='park'&&raw&&!/парк|сквер|сад|гай|вали|ліс|зона|замок/i.test(raw))return'Парк «'+raw.replace(/[«»]/g,'')+'»';
  if(cat=='play'&&raw&&!/майдан|стаді|поле|корт|трек|доріж|тренаж|гойдал|пісочн|ground|парк/i.test(raw))return S+' «'+raw.replace(/[«»]/g,'')+'»';
  return raw||S}

/* ---------- усі значущі заклади; список лише росте ---------- */
const MERGE={bus:170,tram:200,metro:450,rail:250,play:45,park:120,post:25,parcel:12,bank:30,kinder:60,school:120,uni:200,hosp:60,market:60,mall:90,bazaar:120,church:50,sport:50,fuel:60,charge:40};
export function places(G,part=1e9){                                      // part — скільки точок карти розібрати за раз
  const P=G._pl??={n:0,list:[],at:new Map()},L=G.pois;if(P.n==L.length)return P.list;const till=Math.min(L.length,P.n+part);
  const near=(cat,x,y,f)=>{const r=MERGE[cat]||25;for(let i=Math.floor((x-r)/500);i<=Math.floor((x+r)/500);i++)for(let j=Math.floor((y-r)/500);j<=Math.floor((y+r)/500);j++)for(const q of P.at.get(cat+i+','+j)||[])if(f(q))return q;return null};
  for(;P.n<till;P.n++){const p=L[P.n];if(!p.s||OUT.test(p.s)||BADS.test(p.s)||BADN.test(p.n||''))continue;let cat=C.get(p.s);if(!cat)cat=p.c=='shop'&&p.n?'shop':p.c=='place_of_worship'?'church':p.c=='pitch'?'play':null;if(!cat)continue;
    if(p.s=='bus_station'&&!/вокзал|станц/i.test(p.n)||p.s=='mall'&&!p.n)continue;
    if(cat=='post'&&/поштомат/i.test(p.n))cat='parcel';if(cat=='school'&&CLUB.test(p.n))cat='culture';if(cat=='hosp'&&/стомат|dent/i.test(p.n))cat='dent';if(cat=='hosp'&&/косметолог/i.test(p.n))cat='hair';if(p.s=='mall'&&/сільпо|атб\b|ашан/i.test(p.n)&&p.n.length<12)cat='market';if(p.s=='doctors'&&!p.n)continue;if(cat=='market'&&/покрів|буд|telephone|аврора|гривня|копійочка/i.test(p.n))cat='shop';
    const name=nameOf(p,cat);if(!name)continue;const k=name.toLowerCase().replace(/зупинка (вулиця |площа |проспект )?/,'').replace(/[«»\s.-]/g,''),r=MERGE[cat]||25,own=!!p.n;
    const o={x:p.x,y:p.y,b:G.inside(p.x,p.y)},tw=near(cat,p.x,p.y,q=>{const d=Math.hypot(q.x-p.x,q.y-p.y);return d<r&&(q.k==k||cat=='bus'&&(!q.own||!own)&&d<90||cat=='play'&&!own&&!q.own&&q.s==p.s)});
    if(tw){(tw.alts??=[{x:tw.x,y:tw.y,b:tw.b}]).push(o);if(own&&!tw.own){tw.name=name;tw.k=k;tw.own=true}continue}
    const q={id:p.id??P.n,cat,x:p.x,y:p.y,name,rank:Math.min(59,p.rk||30)+(own?0:40),b:o.b,s:p.s,kind:N[p.s]||'',own,k};if(p.lv)q.lv=p.lv;P.list.push(q);const c=cat+Math.floor(p.x/500)+','+Math.floor(p.y/500);(P.at.get(c)||P.at.set(c,[]).get(c)).push(q)}
  // банкомат у відділенні того самого банку — один заклад
  const same=(a,b)=>{const f=t=>t.toLowerCase().replace(/банкомат|банк|[\s«»-]/g,'').slice(0,5);return f(a)==f(b)};
  const drop=new Set();for(const q of P.list)if(q.s=='atm'&&!q.ck){q.ck=1;if(near('bank',q.x,q.y,b=>b!=q&&b.s=='bank'&&Math.hypot(b.x-q.x,b.y-q.y)<45&&(same(b.name,q.name)||!q.own)))drop.add(q)}
  if(drop.size){P.list=P.list.filter(q=>!drop.has(q));for(const[k,l]of P.at)if(k.startsWith('bank'))P.at.set(k,l.filter(q=>!drop.has(q)))}
  return P.list}

/* ---------- категорії зі списками за часом пішки ---------- */
export function around(G,walk,max=2700){
  const M=new Map(CAT.map(c=>[c.id,[]])),s=walk.src;if(!s)return[];
  for(const p of places(G)){let r=null,at=p;for(const a of p.alts||[p]){if(Math.hypot(a.x-s[0],a.y-s[1])>max)continue;const q=walk.to(a.x,a.y,a.b,a);if(!r||q.ok&&!r.ok||q.ok==r.ok&&q.m<r.m){r=q;at=a}}if(!r||r.m>2700)continue;
    M.get(p.cat).push(new Item(G,p,at,r))}
  const o=[];for(const c of CAT){const l=M.get(c.id);if(l.length)o.push({...c,list:l.sort((a,b)=>a.m-b.m)})}
  return o.sort((a,b)=>a.list[0].m-b.list[0].m)}
class Item{                                                             // рядок списку; адреса рахується, коли її вперше питають
  #G;#a;#r;constructor(G,p,a,r){this.id=p.id;this.cat=p.cat;this.name=p.name;this.kind=p.kind;this.rank=p.rank;this.own=p.own;this.s=p.s;this.x=a.x;this.y=a.y;this.b=a.b;this.m=Math.round(r.m);this.min=r.min;this.ok=r.ok;this.path=()=>r.path;this.#G=G;this.#a=a;this.#r=r}
  get addr(){const a=this.#a;return a.b?this.#G.addr(a.b):this.#G.addr(a.x,a.y)}}
// те саме, але входи закладів заздалегідь знайдено порціями: для щойно завантаженого місця. Далі around() відповідає одразу.
// near(список) викликається раз, щойно готове все до 700 м, тож сторінка показує перші рядки не чекаючи решти.
export async function aroundSoon(G,walk,near){
  await walk.ready;const sl=new Slice(6);while((G._pl?.n??-1)<G.pois.length){places(G,250);if(sl.due)await sl.go()}const s=walk.src||[0,0],L=[];for(const p of places(G))for(const a of p.alts||[p]){const d=Math.hypot(a.x-s[0],a.y-s[1]);if(d<2700)L.push([d,a])}L.sort((a,b)=>a[0]-b[0]);const k=L.findIndex(q=>q[0]>700),A=L.map(q=>q[1]);
  if(near&&k>0){await walk.prep(A.slice(0,k));near(around(G,walk,700))}await walk.prep(A);return around(G,walk)}
